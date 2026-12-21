#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, parse, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { SSR_CLIENT_BROTLI_ALLOWANCE } from './ssr-policy.mjs';
import { RUNTIME_CHUNK } from './component-chunk-names.mjs';
import { readComponentMetadataByTag } from './component-metadata.mjs';

// The Stencil client runtime, the chunk every per-component module imports
// by relative path (component-chunk-names.mjs).
const RUNTIME = Object.freeze([`./${RUNTIME_CHUNK}`]);

const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);
const toDistPath = (tag, projectRoot) =>
  projectRoot ? resolve(projectRoot, 'dist/components', `${tag}.js`) : `dist/components/${tag}.js`;

const loadInventoryContract = (workspaceRoot) => {
  const result = spawnSync(
    process.execPath,
    ['scripts/gates/check-component-inventory.mjs', '--json'],
    { cwd: workspaceRoot, encoding: 'utf8', env: process.env },
  );
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`Component inventory gate failed: ${result.stderr.trim()}`);
  }
  return JSON.parse(result.stdout);
};

export function renderCompositeEntry(group, projectRoot) {
  if (!group || !Array.isArray(group.members) || group.members.length < 2) {
    throw new Error('Composite entry requires at least two component members');
  }
  const imports = group.members.map(
    (tag, index) =>
      `import { defineCustomElement as define${index} } from '${resolve(projectRoot, 'dist/components', `${tag}.js`)}';`,
  );
  const calls = group.members.map((_tag, index) => `  define${index}();`);
  return [...imports, '', 'export function defineComposite(): void {', ...calls, '}', ''].join(
    '\n',
  );
}

// The uniform per-component ceilings, in brotli bytes: what a component adds
// beside the shared Stencil runtime, and what a page that registers it alone
// downloads. Each is the largest measured on 2026-11-25, with the runtime
// compiled for Kimen, plus about 3 %. The worst case was lowered on
// 2026-11-26, once the build shortened Stencil's vDOM keys, to the largest
// without an exception (ki-prompt-input, 12,078 B) plus 1 %. Lowering one
// needs no approval; raising one needs the founder's.
export const MARGINAL_CEILING = 8_700;
export const WORST_CASE_CEILING = 12_199;

// Number Input uses reviewed entry budgets. The standalone check adds
// the same shared SSR runtime allowance as all other components. The design
// review train (#899) measured the standalone entry at 15,870 B Brotli, and
// keeping pre-definition properties at 6,478 B marginal and 15,974 B worst.
// The shared numeric fallback for Intl without formatToParts (native review,
// #913) adds 190 B marginal and 176 B worst; each keeps 64 B above it.
export const NUMBER_INPUT_ENTRY_CEILINGS = { marginal: 6_796, worstCase: 13_203 };
const entryCeilings = { 'ki-number-input': NUMBER_INPUT_ENTRY_CEILINGS };
const SUBDIVISION_MODULE = 'ki-date-picker.subdivisions';
const weekDataConsumers = new Set(['ki-calendar', 'ki-date-picker', 'ki-form', 'ki-wizard']);

/**
 * A composite uses the largest reviewed ceiling declared by its members.
 */
function componentLimit(members, metadataByTag, metric, ceiling) {
  const runtimeAllowance = metric === 'worstCase' ? SSR_CLIENT_BROTLI_ALLOWANCE : 0;
  const entryCeiling = members.length === 1 ? entryCeilings[members[0]]?.[metric] : undefined;
  if (entryCeiling !== undefined) return `${String(entryCeiling + runtimeAllowance)} B`;
  const exceptions = members
    .map((tag) => metadataByTag.get(tag)?.sizeBudget?.[metric]?.brotli)
    .filter((bytes) => Number.isSafeInteger(bytes) && bytes > ceiling);
  return `${String(Math.max(ceiling, ...exceptions) + runtimeAllowance)} B`;
}

export function createSizeLimitConfig({
  components,
  groups,
  onlyTag,
  projectRoot = '',
  compositeEntries = {},
  metadataByTag = new Map(),
}) {
  if (!Array.isArray(components) || components.length === 0 || !Array.isArray(groups)) {
    throw new TypeError('Size budget derivation requires component inventory and groups');
  }
  const byTag = new Map(components.map((component) => [component.tag, component]));
  if (byTag.size !== components.length) {
    throw new Error('Size budget inventory contains duplicate components');
  }
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  if (groupsById.size !== groups.length) {
    throw new Error('Size budget configuration contains duplicate groups');
  }

  for (const group of groups) {
    if (!Array.isArray(group.members) || group.members.length < 2) {
      throw new Error(`Composite budget group ${group.id} must contain at least two members`);
    }
    for (const tag of group.members) {
      const component = byTag.get(tag);
      if (!component) {
        throw new Error(`Composite budget group ${group.id} references unknown component ${tag}`);
      }
      if (component.budgetGroup !== group.id) {
        throw new Error(`Component budget membership drifted for ${tag}`);
      }
    }
    const inventoryMembers = components
      .filter(({ budgetGroup }) => budgetGroup === group.id)
      .map(({ tag }) => tag)
      .sort(compareText);
    const declaredMembers = [...group.members].sort(compareText);
    if (JSON.stringify(inventoryMembers) !== JSON.stringify(declaredMembers)) {
      throw new Error(`Composite budget group membership is partial for ${group.id}`);
    }
  }
  for (const component of components) {
    if (component.budgetGroup !== 'default' && !groupsById.has(component.budgetGroup)) {
      throw new Error(`Unknown budget group ${component.budgetGroup} for ${component.tag}`);
    }
  }

  const selectedGroup = onlyTag ? byTag.get(onlyTag)?.budgetGroup : undefined;
  if (onlyTag && !byTag.has(onlyTag)) {
    throw new Error(`Unknown component requested for size budget: ${onlyTag}`);
  }
  const selectedGroups = groups
    .filter((group) => !onlyTag || group.id === selectedGroup)
    .sort((left, right) => compareText(left.id, right.id));
  const defaultComponents = components
    .filter(
      (component) => component.budgetGroup === 'default' && (!onlyTag || component.tag === onlyTag),
    )
    .sort((left, right) => compareText(left.tag, right.tag));
  const subjects = [
    ...selectedGroups.map((group) => ({
      id: group.id,
      members: group.members,
      composite: true,
    })),
    ...defaultComponents.map((component) => ({
      id: component.tag,
      members: [component.tag],
      composite: false,
    })),
  ];

  const checks = subjects.flatMap((subject) => {
    const paths = subject.members.map((tag) => toDistPath(tag, projectRoot));
    const path = subject.composite ? (compositeEntries[subject.id] ?? paths) : paths[0];
    // Select's managed positioner loads only on browsers without CSS anchors.
    // Measure the initial composite entry and all of its static imports.
    const selectEntry = subject.id === 'ki-select' && typeof path === 'string';
    const budget = selectEntry ? metadataByTag.get(subject.id)?.sizeBudget : undefined;
    const fallbackGzip = budget?.marginal?.managedPositionFallbackGzip;
    if (selectEntry && !fallbackGzip) {
      throw new Error('The Select composite requires a managed position fallback gzip ceiling');
    }
    const entry =
      selectEntry || weekDataConsumers.has(subject.id)
        ? { entry: [path].flat().map((entryPath) => parse(entryPath).name) }
        : {};
    const gzipCeiling = Math.min(
      selectEntry ? 10_288 : Infinity,
      ...subject.members.map(
        (tag) => metadataByTag.get(tag)?.sizeBudget?.marginal?.gzip ?? Infinity,
      ),
    );
    const marginal = {
      name: `${subject.id} marginal cost (runtime excluded)`,
      path,
      ...entry,
      ignore: [...RUNTIME],
      limit: budget?.marginal?.brotli
        ? `${String(budget.marginal.brotli)} B`
        : componentLimit(subject.members, metadataByTag, 'marginal', MARGINAL_CEILING),
    };
    return [
      marginal,
      {
        name: `${subject.id} worst case (full Stencil runtime)`,
        path,
        ...entry,
        limit: budget?.worstCase?.brotli
          ? `${String(budget.worstCase.brotli + SSR_CLIENT_BROTLI_ALLOWANCE)} B`
          : componentLimit(subject.members, metadataByTag, 'worstCase', WORST_CASE_CEILING),
      },
      ...(Number.isFinite(gzipCeiling)
        ? [
            {
              ...marginal,
              name: `${subject.id} marginal gzip (runtime excluded)`,
              gzip: true,
              limit: `${String(gzipCeiling)} B`,
            },
          ]
        : []),
      ...(fallbackGzip
        ? [
            {
              ...marginal,
              name: 'ki-select managed-position fallback gzip (runtime excluded)',
              entry: ['ki-select-managed-position'],
              gzip: true,
              limit: `${String(fallbackGzip)} B`,
            },
          ]
        : []),
    ];
  });
  if (!onlyTag && subjects.some(({ id }) => weekDataConsumers.has(id))) {
    for (const suffix of ['', '-retry']) {
      checks.push({
        name: suffix
          ? 'Calendar subdivision retry data (deferred)'
          : 'Calendar subdivision data (deferred)',
        path: toDistPath(SUBDIVISION_MODULE + suffix, projectRoot),
        rolldown: false,
        // The published deferred chunks are 4,550 and 4,551 B Brotli with bundled zlib.
        limit: '4614 B',
      });
    }
  }
  return checks;
}

/** Give the excluded runtime one import spelling regardless of the bundle entry location. */
export function stabilizeCompositeRuntime(checks) {
  return checks.map((check) => {
    if (!check.ignore || typeof check.path !== 'string' || !check.path.endsWith('-composite.ts')) {
      return check;
    }
    return {
      ...check,
      modifyRolldownConfig: (config) => ({
        ...config,
        output: {
          ...config.output,
          paths: (id) => (id.endsWith(`/${RUNTIME_CHUNK}`) ? RUNTIME[0] : id),
        },
      }),
    };
  });
}

export function renderSizeLimitConfig(config) {
  return `import { stabilizeCompositeRuntime } from ${JSON.stringify(import.meta.url)};
export default stabilizeCompositeRuntime(${JSON.stringify(config, null, 2)});
`;
}

export async function runSizeLimit({ workspaceRoot, onlyTag, reportSizes = false }) {
  const root = resolve(workspaceRoot);
  const projectRoot = resolve(root, 'packages/elements');
  const { inventory: components, groups } = loadInventoryContract(root);
  const temporary = await mkdtemp(join(tmpdir(), 'kimen-size-limit-'));
  const configPath = join(temporary, 'size-limit.mjs');
  try {
    const compositeEntries = {};
    for (const group of groups) {
      const entryPath = join(temporary, `${group.id}-composite.ts`);
      await writeFile(entryPath, renderCompositeEntry(group, projectRoot), 'utf8');
      compositeEntries[group.id] = entryPath;
    }
    const config = createSizeLimitConfig({
      components,
      groups,
      onlyTag,
      projectRoot,
      compositeEntries,
      metadataByTag: readComponentMetadataByTag(join(projectRoot, 'src/components')),
    });
    await writeFile(configPath, renderSizeLimitConfig(config), 'utf8');
    // Keep overruns visible in CI even when Nx truncates a long task log.
    const reporterArgs = reportSizes ? ['--json'] : process.env.CI ? ['--hide-passed'] : [];
    const result = spawnSync(
      'pnpm',
      ['exec', 'size-limit', '--config', configPath, ...reporterArgs],
      {
        cwd: projectRoot,
        stdio: reportSizes ? ['ignore', 'pipe', 'inherit'] : 'inherit',
        encoding: 'utf8',
        env: process.env,
      },
    );
    if (result.error) {
      throw result.error;
    }
    // The JSON reporter emits byte measurements even when a cap is exceeded.
    if (reportSizes && (result.status === 0 || result.status === 1) && result.stdout) {
      return JSON.parse(result.stdout);
    }
    if (result.status !== 0) {
      throw new Error(`size-limit exited ${result.status}`);
    }
    return config;
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

async function main() {
  const tagIndex = process.argv.indexOf('--tag');
  const onlyTag = tagIndex === -1 ? undefined : process.argv[tagIndex + 1];
  if (tagIndex !== -1 && !onlyTag) {
    throw new Error('--tag requires a ki-* value');
  }
  const workspaceRoot = fileURLToPath(new URL('../../..', import.meta.url));
  const config = await runSizeLimit({ workspaceRoot, onlyTag });
  process.stdout.write(`GATE size-limit: PASS (${config.length} derived checks)\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write(`GATE size-limit: FAIL — ${error.message}\n`);
    process.exitCode = 1;
  });
}
