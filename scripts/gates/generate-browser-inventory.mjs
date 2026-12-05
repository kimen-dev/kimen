import { spawnSync } from 'node:child_process';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { relative } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { RELEASE_BROWSER_ENGINES } from '../release/compose-gate-evidence.mjs';

const config = ['--config', 'vitest.browser.config.ts'];
const suiteArguments = {
  elements: ['elements', () => [...config, '--exclude=**/ssr-*.browser.spec.ts']],
  ssr: ['elements', (engine) => [...config, `--project=${engine}-light`, 'ssr-']],
  animation: ['animation', config],
  'wrapper:react': [
    'react',
    ['--project', 'react-wrapper-browser', '--project', 'react-guide-cold-cache-browser'],
  ],
  'wrapper:vue': ['vue', ['--project', 'vue-wrapper-browser']],
  catalog: ['catalog', config],
  'adapter-mcp-apps': ['adapter-mcp-apps', config],
  'mcp-server': ['mcp-server', config],
};
const pinnedInventory = new URL('./release-browser-inventory.json', import.meta.url);

async function listFiles(workspace, engine, suite) {
  const [name, options] = suiteArguments[suite];
  const args = typeof options === 'function' ? options(engine) : options;
  const result = spawnSync(
    'pnpm',
    ['--filter', `@kimen/${name}`, 'exec', 'vitest', 'list', ...args, '--filesOnly', '--json'],
    {
      cwd: workspace,
      encoding: 'utf8',
      env: {
        ...process.env,
        KIMEN_BROWSER_ENGINE: engine,
        KIMEN_RUN_VISUALS: '1',
      },
    },
  );
  if (result.error || result.status !== 0) {
    throw new Error(`${engine} ${suite} file discovery: ${result.error ?? result.stderr}`);
  }
  const projects = new Map();
  for (const { file, projectName } of JSON.parse(result.stdout)) {
    if (!projectName) throw new Error(`${engine} ${suite} has an unnamed browser project`);
    const path = relative(workspace, await realpath(file));
    if (path === '..' || path.startsWith('../'))
      throw new Error(`unplanned external browser file ${file}`);
    const files = projects.get(projectName) ?? new Set();
    if (files.has(path)) throw new Error(`duplicate browser file ${projectName} ${path}`);
    files.add(path);
    projects.set(projectName, files);
  }
  if (!projects.size) throw new Error(`${engine} ${suite} discovered no browser projects`);
  return Object.fromEntries(
    [...projects.keys()].sort().map((project) => [project, [...projects.get(project)].sort()]),
  );
}

export async function collectBrowserInventory(workspace) {
  const prepared = spawnSync(
    process.execPath,
    ['packages/elements/scripts/ssr-probe.mjs', '--prepare-browser'],
    { cwd: workspace, stdio: 'inherit' },
  );
  if (prepared.error || prepared.status !== 0) {
    throw new Error('could not prepare the built SSR fixtures for discovery', {
      cause: prepared.error,
    });
  }

  const inventory = {};
  for (const engine of RELEASE_BROWSER_ENGINES) {
    const suites =
      engine === 'chromium' ? Object.keys(suiteArguments) : ['elements', 'ssr', 'animation'];
    inventory[engine] = {};
    for (const suite of suites) {
      inventory[engine][suite] = await listFiles(workspace, engine, suite);
    }
  }
  return inventory;
}

export function matchesRecordedInventory(document, inventory) {
  return isDeepStrictEqual(JSON.parse(document), inventory);
}

if (import.meta.main) {
  try {
    const [mode] = process.argv.slice(2);
    if (!['--write', '--check'].includes(mode)) throw new Error('use --write or --check');
    const workspace = await realpath(new URL('../..', import.meta.url));
    const inventory = await collectBrowserInventory(workspace);
    if (mode === '--write')
      await writeFile(pinnedInventory, `${JSON.stringify(inventory, null, 2)}\n`);
    else if (!matchesRecordedInventory(await readFile(pinnedInventory, 'utf8'), inventory)) {
      throw new Error(
        'Configured browser files or projects changed. Review the discovery changes and refresh the versioned inventory with --write.',
      );
    }
  } catch (error) {
    console.error(`browser inventory: ${error.message}`);
    process.exitCode = 1;
  }
}
