import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SSR_WORKSPACE_ROOT = fileURLToPath(new URL('../../../', import.meta.url));

const fixtureBuildScripts = [
  'boolean-attributes.mjs',
  'compact-button-palette.ts',
  'component-chunk-names.mjs',
  'component-metadata.mjs',
  'generate-icons.mjs',
  'glyph-chunks.ts',
  'optional-component-imports.ts',
  'page-weight.mjs',
  'select-value-writes.mjs',
  'share-shadow-styles.ts',
  'short-vdom-keys.mjs',
  'ssr-fixture-inputs.ts',
  'ssr-fixtures.ts',
  'ssr-probe.mjs',
  'ssr-markup.mjs',
  'ssr-shadow-css.mjs',
  'hydrate-entry.mjs.txt',
  'guard-stencil-hydrate.mjs',
  'hydrate-entry.d.mts.txt',
  'patch-hydrate-dom.mjs',
  'ssr-dom.mjs',
  'write-hydrate-entry.mjs',
  'stencil-client-runtime.mjs',
].map((file) => `packages/elements/scripts/${file}`);

export function badgeInputHash(workspace = SSR_WORKSPACE_ROOT): string {
  // pnpm can rewrite the lockfile when entering a task. Fingerprint the
  // authored inputs, including the sources behind the served token sheets.
  const inputs = globSync(
    [
      'package.json',
      'pnpm-workspace.yaml',
      'tsconfig.base.json',
      'packages/elements/package.json',
      'packages/elements/{stencil*,tsconfig*}.{ts,json}',
      'packages/elements/src/**/*.{ts,tsx,mts,js,mjs,css,json,svg,wav}',
      'packages/elements/vendor/**/*',
      ...fixtureBuildScripts,
      'packages/tokens/package.json',
      'packages/tokens/{build,style-dictionary.config}.mjs',
      'packages/tokens/{css,tokens,scripts}/**/*.{css,json,mjs,ts}',
    ],
    { cwd: workspace, withFileTypes: true },
  )
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(workspace, resolve(workspace, entry.parentPath, entry.name))
        .split(sep)
        .join('/'),
    )
    .filter((file) => file !== 'packages/elements/src/components.d.ts')
    .sort();
  const hash = createHash('sha256');
  for (const file of inputs) {
    const bytes = readFileSync(resolve(workspace, file));
    hash.update(`${file}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest('hex');
}

export function readBadgeArtifact(serialized: string, inputHash: string) {
  const artifact = JSON.parse(serialized) as {
    html?: unknown;
    script?: unknown;
    inputHash?: unknown;
  } | null;
  if (typeof artifact?.html !== 'string' || typeof artifact.script !== 'string') {
    throw new Error('Invalid SSR badge fixture. Run ssr-probe.mjs --prepare-browser again.');
  }
  if (artifact.inputHash !== inputHash) {
    throw new Error('Stale SSR badge fixture. Run ssr-probe.mjs --prepare-browser again.');
  }
  return { html: artifact.html, script: artifact.script };
}
