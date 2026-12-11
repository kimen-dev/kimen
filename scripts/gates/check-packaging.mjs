#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { discoverComponentInventory } from '../lib/component-inventory.mjs';
import { checkComponentInventory } from './check-component-inventory.mjs';

const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

export function createAttwPlan(components) {
  if (!Array.isArray(components) || components.length === 0) {
    throw new TypeError('ATTW plan requires a non-empty component inventory');
  }
  const componentEntrypoints = components
    .map((component) => {
      if (
        !component ||
        typeof component.tag !== 'string' ||
        component.publicSubpath !== `./${component.tag}`
      ) {
        throw new Error('ATTW plan received an invalid direct component subpath');
      }
      return component.publicSubpath;
    })
    .sort(compareText);
  if (new Set(componentEntrypoints).size !== componentEntrypoints.length) {
    throw new Error('ATTW plan received duplicate component entrypoints');
  }
  return {
    rootEntrypoints: ['.'],
    loaderEntrypoints: ['./loader', './register'],
    componentEntrypoints,
  };
}

const run = (command, args, cwd) => {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} exited ${result.status}`);
  }
};

async function animationEntrypoints() {
  const { animationInventory } = await import('../../packages/animation/scripts/inventory.mjs');
  return (await animationInventory()).map(({ publicSubpath }) => publicSubpath);
}

export async function checkAnimationPackaging({
  workspaceRoot,
  execute = run,
  discoverAnimationEntrypoints = animationEntrypoints,
}) {
  const root = resolve(workspaceRoot);
  execute('pnpm', ['exec', 'publint', 'packages/animation'], root);
  execute('node', ['scripts/gates/check-packed-manifest.mjs', '--animation'], root);
  const componentEntrypoints = await discoverAnimationEntrypoints(root);
  execute(
    'pnpm',
    [
      'exec',
      'attw',
      '--pack',
      'packages/animation',
      '--profile',
      'esm-only',
      '--entrypoints',
      '.',
      './loader',
      ...componentEntrypoints,
    ],
    root,
  );
  return { componentEntrypoints };
}

export function checkNativePackaging({ workspaceRoot, execute = run }) {
  const root = resolve(workspaceRoot);
  const directory = 'packages/react-native';
  const { exports } = JSON.parse(readFileSync(resolve(root, directory, 'package.json'), 'utf8'));
  // Every glyph shares one declaration: one icon stands for the pattern.
  const entrypoints = Object.keys(exports).map((entry) =>
    entry === './icons/*' ? './icons/circle-check' : entry,
  );
  execute('node', ['scripts/gates/check-native-package-size.mjs'], root);
  execute('pnpm', ['exec', 'publint', directory], root);
  execute(
    'pnpm',
    ['exec', 'attw', '--pack', directory, '--profile', 'esm-only', '--entrypoints', ...entrypoints],
    root,
  );
  return { entrypoints };
}

export async function checkPackaging({
  workspaceRoot,
  execute: executeCommand = run,
  checkInventory = checkComponentInventory,
  discoverInventory = discoverComponentInventory,
  discoverAnimationEntrypoints = animationEntrypoints,
}) {
  const root = resolve(workspaceRoot);
  const failures = [];
  function execute(command, args, cwd) {
    try {
      executeCommand(command, args, cwd);
    } catch (error) {
      failures.push(error);
    }
  }
  try {
    await checkInventory({ workspaceRoot: root });
  } catch (error) {
    failures.push(error);
  }
  let plan;
  try {
    plan = createAttwPlan(await discoverInventory({ workspaceRoot: root }));
  } catch (error) {
    failures.push(error);
  }

  execute(
    'node',
    [
      '--test',
      'packages/elements/scripts/ssr-packed.test.mjs',
      'scripts/tests/react-packed.test.mjs',
    ],
    root,
  );

  try {
    checkNativePackaging({ workspaceRoot: root, execute });
  } catch (error) {
    failures.push(error);
  }

  // Every publishable workspace package (the release workflow claims full
  // coverage — review finding: emitter and the two adapters were unlinted).
  for (const packageDirectory of [
    'packages/tokens',
    'packages/elements',
    'packages/catalog',
    'packages/kimen',
    'packages/emitter',
    'packages/adapter-a2ui',
    'packages/adapter-mcp-apps',
    'packages/mcp-server',
  ]) {
    execute('pnpm', ['exec', 'publint', packageDirectory], root);
  }
  try {
    await checkAnimationPackaging({ workspaceRoot: root, execute, discoverAnimationEntrypoints });
  } catch (error) {
    failures.push(error);
  }
  execute('pnpm', ['exec', 'attw', '--pack', 'packages/catalog', '--profile', 'esm-only'], root);
  // Single-entrypoint ESM packages: type-resolution correctness for the
  // emitter kit and both protocol adapters (review finding).
  for (const packageDirectory of [
    'packages/emitter',
    'packages/adapter-a2ui',
    'packages/adapter-mcp-apps',
  ]) {
    execute('pnpm', ['exec', 'attw', '--pack', packageDirectory, '--profile', 'esm-only'], root);
  }
  // The framework wrappers as they pack: React and Vue from their
  // directories, checked at the root and one generated per-component
  // subpath; Angular from the Angular Package Format directory ng-packagr
  // writes, which only npm can pack (it is not a workspace package).
  for (const packageDirectory of ['packages/react', 'packages/vue']) {
    execute('pnpm', ['exec', 'publint', packageDirectory], root);
    execute(
      'pnpm',
      [
        'exec',
        'attw',
        '--pack',
        packageDirectory,
        '--profile',
        'esm-only',
        '--entrypoints',
        '.',
        './ki-button',
        ...(packageDirectory === 'packages/react' ? ['./next'] : []),
      ],
      root,
    );
  }
  execute('pnpm', ['exec', 'publint', 'packages/angular/dist', '--pack', 'npm'], root);
  execute(
    'pnpm',
    ['exec', 'attw', '--pack', 'packages/angular/dist', '--profile', 'esm-only'],
    root,
  );
  if (plan) {
    execute(
      'pnpm',
      [
        'exec',
        'attw',
        '--pack',
        'packages/elements',
        '--profile',
        'esm-only',
        '--entrypoints',
        ...plan.rootEntrypoints,
        ...plan.loaderEntrypoints,
        ...plan.componentEntrypoints,
        // Every glyph uses this generated ESM/declaration shape. Cover a
        // canonical spelling and an alias without probing 2,193 entrypoints.
        './icons/circle-check',
        './icons/alert-triangle',
        // The locale API and one pack stand for every pack (they share a declaration).
        './locale',
        './locales/es',
      ],
      root,
    );
  }
  if (failures.length > 0) {
    throw new AggregateError(failures, failures.map(({ message }) => message).join('\n'));
  }
  return plan;
}

export async function runPackagingCli({
  workspaceRoot = process.cwd(),
  stdout = process.stdout,
  dependencies = {},
  animationOnly = false,
  nativeOnly = false,
} = {}) {
  if (nativeOnly) {
    const plan = checkNativePackaging({ workspaceRoot, ...dependencies });
    stdout.write(`GATE packaging: PASS (${plan.entrypoints.length} native entrypoints)\n`);
    return plan;
  }
  const check = animationOnly ? checkAnimationPackaging : checkPackaging;
  const plan = await check({ workspaceRoot, ...dependencies });
  stdout.write(
    `GATE packaging: PASS (${plan.componentEntrypoints.length} source-derived component entrypoints)\n`,
  );
  return plan;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runPackagingCli({
    animationOnly: process.argv[2] === '--animation',
    nativeOnly: process.argv[2] === '--native',
  }).catch((error) => {
    process.stderr.write(`GATE packaging: FAIL — ${error.message}\n`);
    process.exitCode = 1;
  });
}
