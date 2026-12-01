#!/usr/bin/env node
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  discoverComponentInventory,
  resolveBudgetGroups,
  resolveComponentSubpaths,
  validateLegacyRootContract,
  validatePackageExportContract,
} from '../lib/component-inventory.mjs';

export async function checkComponentInventory({
  workspaceRoot,
  discoverInventory = discoverComponentInventory,
  readText = readFile,
  validateExports = validatePackageExportContract,
  resolveSubpaths = resolveComponentSubpaths,
  validateRoot = validateLegacyRootContract,
}) {
  const root = resolve(workspaceRoot);
  const inventory = await discoverInventory({ workspaceRoot: root });
  const packageJson = JSON.parse(
    await readText(resolve(root, 'packages/elements/package.json'), 'utf8'),
  );
  validateExports(packageJson.exports);
  const directSubpaths = resolveSubpaths(packageJson.exports, inventory);
  const rootContract = validateRoot(
    await readText(resolve(root, 'packages/elements/src/index.ts'), 'utf8'),
  );
  const groups = resolveBudgetGroups(inventory);
  if (directSubpaths.length !== inventory.length) {
    throw new Error('Direct package subpaths do not cover the source-derived inventory');
  }
  const tags = new Set(inventory.map(({ tag }) => tag));
  for (const entry of [...rootContract.values, ...rootContract.namedTypes]) {
    const tag = entry.replacement.slice('@kimen/elements/'.length);
    if (!tags.has(tag)) {
      throw new Error(`Legacy root replacement is not a component subpath: ${entry.replacement}`);
    }
  }

  return { inventory, directSubpaths, rootContract, groups };
}

export async function runComponentInventoryCli({
  arguments_ = process.argv.slice(2),
  workspaceRoot = process.cwd(),
  stdout = process.stdout,
  dependencies = {},
} = {}) {
  const result = await checkComponentInventory({ workspaceRoot, ...dependencies });
  const animationRoot = resolve(workspaceRoot, 'packages/animation');
  if (workspaceRoot === process.cwd() && arguments_.length === 0) {
    const { animationInventory } = await import('../../packages/animation/scripts/inventory.mjs');
    const animation = await animationInventory();
    const manifest = JSON.parse(
      await readFile(resolve(animationRoot, 'generated/custom-elements.json'), 'utf8'),
    );
    const tags = manifest.modules
      .flatMap(({ declarations }) => declarations.map(({ tagName }) => tagName))
      .sort();
    if (JSON.stringify(tags) !== JSON.stringify(animation.map(({ tag }) => tag)))
      throw new Error('Animation manifest and source inventory differ');
    for (const scene of animation) {
      await access(resolve(animationRoot, scene.distModule));
      await access(resolve(animationRoot, scene.types));
      if (result.inventory.some(({ tag }) => tag === scene.tag))
        throw new Error(`Duplicated component tag ${scene.tag}`);
      if (scene.metadata.catalog)
        await access(
          resolve(
            workspaceRoot,
            'packages/catalog/src/generated/scenes',
            `${scene.id}.schema.json`,
          ),
        );
    }
  }
  if (arguments_.includes('--json')) {
    stdout.write(`${JSON.stringify(result)}\n`);
    return result;
  }
  stdout.write(
    `GATE component-inventory: PASS (${result.inventory.length} components, ${result.groups.length} composite groups, ${result.rootContract.values.length + result.rootContract.namedTypes.length} frozen root symbols)\n`,
  );
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runComponentInventoryCli().catch((error) => {
    process.stderr.write(`GATE component-inventory: FAIL — ${error.message}\n`);
    process.exitCode = 1;
  });
}
