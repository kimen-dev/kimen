#!/usr/bin/env node
// Archive complete package builds plus Nx's other declared outputs.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';

const [graphPath, archivePath] = process.argv.slice(2);
const {
  tasks: { tasks, dependencies, continuousDependencies },
} = JSON.parse(readFileSync(graphPath, 'utf8'));

// The grouped size and test commands omit Nx prerequisites. Fail here if a
// target starts depending on any step the shared build does not execute.
for (const [id, task] of Object.entries(tasks)) {
  if (task.target.target === 'build') continue;
  for (const dependency of [...dependencies[id], ...continuousDependencies[id]]) {
    if (tasks[dependency.id]?.target.target !== 'build') {
      throw new Error(`${id} needs ${dependency.id}, which the shared build does not run`);
    }
  }
}

const builds = Object.values(tasks).filter(({ target }) => target.target === 'build');
// A workspace package's dist is the runtime boundary. Include the whole tree
// even if a target only declares selected outputs for its Nx cache.
const distRoots = builds.map(({ projectRoot }) => posix.join(projectRoot, 'dist'));
const outputs = new Set(distRoots);
for (const path of builds.flatMap(({ outputs }) => outputs)) {
  if (!distRoots.some((dist) => path.startsWith(`${dist}/`))) outputs.add(path);
}
for (const path of outputs) {
  if (path.startsWith('/') || path.split('/').includes('..') || /[?*{}[\]!]/u.test(path)) {
    throw new Error(`expected a literal workspace build output, got ${path}`);
  }
}
// Some Nx outputs are optional, for example tsbuildinfo for Astro docs.
const builtPaths = [...outputs].filter(existsSync);
if (builtPaths.length === 0) throw new Error('no workspace build outputs to archive');
execFileSync('tar', ['-czf', archivePath, '--null', '-T', '-'], {
  input: `${builtPaths.join('\0')}\0`,
});
