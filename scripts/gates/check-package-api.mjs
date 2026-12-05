#!/usr/bin/env node
// Gate: an exported name or signature of a generative package changes only
// together with its committed snapshot under changes/api/packages/. It reads
// each package's built declarations, so it runs after `build`. After a
// deliberate change, `pnpm api:snapshot` (--write) rewrites the snapshots.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { canonicalJson } from '../lib/canonical-json.mjs';
import {
  buildPackageApiSnapshot,
  buildReactServerApi,
  describeSnapshotChanges,
  GENERATIVE_PACKAGES,
} from '../lib/package-api-snapshot.mjs';

const WRITE_COMMAND = 'pnpm api:snapshot';

async function readCommitted(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

const reactNextDeclaration = 'changes/api/packages/react-next.release.json';

async function checkReactNextRelease(root, write) {
  const declaration = JSON.parse((await readCommitted(join(root, reactNextDeclaration))) ?? 'null');
  if (
    declaration?.package !== '@kimen/react' ||
    declaration.subpath !== './next' ||
    declaration.semver !== 'minor'
  ) {
    return `@kimen/react/next requires a minor declaration in ${reactNextDeclaration}`;
  }
  const manifest = JSON.parse(await readFile(join(root, 'packages/react/package.json'), 'utf8'));
  const entrypoint = manifest.exports?.['./next'];
  if (
    manifest.type !== 'module' ||
    typeof declaration.entrypoint?.types !== 'string' ||
    typeof declaration.entrypoint?.node?.import !== 'string' ||
    Object.keys(declaration.entrypoint).join(',') !== 'types,node' ||
    Object.keys(declaration.entrypoint.node).join(',') !== 'import' ||
    JSON.stringify(entrypoint) !== JSON.stringify(declaration.entrypoint)
  ) {
    return '@kimen/react/next changed its declared Node import and type entry';
  }
  const path = join(root, 'changes/api/packages/react-next.json');
  const current = buildReactServerApi(resolve(root, 'packages/react', entrypoint.types));
  if (write) {
    await writeFile(path, canonicalJson(current), 'utf8');
    return null;
  }
  const committed = await readCommitted(path);
  if (committed === null)
    return `@kimen/react/next is missing its API snapshot. Run ${WRITE_COMMAND}`;
  if (committed === canonicalJson(current)) return null;
  const previous = JSON.parse(committed);
  const names = [...new Set([...Object.keys(current), ...Object.keys(previous)])].sort();
  const changes = names.flatMap((name) => {
    if (!Object.hasOwn(previous, name)) return [`added ${name}`];
    if (!Object.hasOwn(current, name)) return [`removed ${name}`];
    return canonicalJson(current[name]) === canonicalJson(previous[name])
      ? []
      : [`changed ${name}`];
  });
  return `@kimen/react/next public API ${changes.join(', ') || 'snapshot bytes differ'}. Run ${WRITE_COMMAND}`;
}

export async function checkPackageApi({
  root,
  packages = GENERATIVE_PACKAGES,
  write = false,
  checkReactNext = packages === GENERATIVE_PACKAGES,
}) {
  const problems = [];
  if (checkReactNext) {
    const problem = await checkReactNextRelease(root, write);
    if (problem) problems.push(problem);
  }
  for (const { name, directory, snapshot: snapshotPath, dataExports } of packages) {
    const packageRoot = join(root, directory);
    const packageJson = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
    const snapshot = buildPackageApiSnapshot({ name, packageRoot, packageJson, dataExports });
    const expected = canonicalJson(snapshot);
    const path = join(root, snapshotPath);
    if (write) {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, expected, 'utf8');
      continue;
    }
    const committed = await readCommitted(path);
    if (committed === null) {
      problems.push(
        `${name}: no committed snapshot at ${snapshotPath}; run \`${WRITE_COMMAND}\` and commit it`,
      );
    } else if (committed !== expected) {
      const changes = describeSnapshotChanges(JSON.parse(committed), snapshot);
      problems.push(
        `${name}: the public API changed (${changes.join('; ') || 'the snapshot bytes differ'}) but ${snapshotPath} did not; review the change, run \`${WRITE_COMMAND}\` and commit the snapshot with it`,
      );
    }
  }
  return { problems };
}

async function main(arguments_) {
  const unknown = arguments_.filter((argument) => argument !== '--write');
  if (unknown.length > 0) {
    throw new Error(`unknown argument ${unknown[0]}; usage: check-package-api.mjs [--write]`);
  }
  const write = arguments_.includes('--write');
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const { problems } = await checkPackageApi({ root, write });
  if (problems.length > 0) {
    for (const problem of problems) process.stderr.write(`BLOCKED package-api: ${problem}\n`);
    process.exitCode = 1;
    return;
  }
  const verb = write ? 'wrote' : 'PASS';
  process.stdout.write(`${verb} package-api: ${String(GENERATIVE_PACKAGES.length)} packages\n`);
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : null;
if (invokedPath === import.meta.url) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`check-package-api: ${error.message}\n`);
    process.exitCode = 1;
  });
}
