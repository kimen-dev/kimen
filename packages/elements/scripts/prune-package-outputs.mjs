#!/usr/bin/env node
// Published-output pruning (Art. I — a deterministic post-pass of the build).
//
// The package publishes what a consumer reaches, and nothing else
// (scripts/lib/package-contents.mjs; the release candidate builder refuses
// anything more). Stencil writes two kinds of file no consumer can use:
// - a declaration under dist/types for every source module, including the
//   helpers each component bundles, which no public declaration imports;
// - a source map for every output module, including the re-export modules,
//   whose map names no source at all.
// This pass removes both from the published directories, and the link to
// each removed map. No package publishes a source map (#827): a map that
// package.json `files` leaves out, or does not list, stays beside its module
// for the repository's own tools, and the pass removes the published
// module's link to it, since a consumer's devtools would request a map the
// package does not ship. Apart from those links it never touches a module:
// a module the entry points fail to reach stops the release instead. It
// reads `files` as plain paths and `!` exclusions, and stops on any other
// pattern rather than miss the modules it names. It runs after the
// declaration specifiers are named, and it is idempotent.
import { readdir, readFile, rm, rmdir, stat, writeFile } from 'node:fs/promises';
import { join, posix, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DECLARATION_TREE = 'dist/types/';
const SCRIPT = /\.[cm]?js$/u;

async function walk(root, directory, files) {
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    const path = posix.join(directory, entry.name);
    if (entry.isDirectory()) await walk(root, path, files);
    else if (entry.isFile()) files.set(path, await readFile(join(root, path)));
  }
}

// One path segment against one exclusion segment, where `*` matches any run of
// characters inside the segment. Plain string checks keep package.json text out
// of a regular expression.
function segmentMatches(pattern, name) {
  const parts = pattern.split('*');
  if (parts.length === 1) return pattern === name;
  const first = parts[0];
  const last = parts.at(-1);
  const end = name.length - last.length;
  if (end < first.length || !name.startsWith(first) || !name.endsWith(last)) return false;
  let index = first.length;
  for (const part of parts.slice(1, -1)) {
    const found = name.indexOf(part, index);
    if (found === -1 || found + part.length > end) return false;
    index = found + part.length;
  }
  return true;
}

// An exclusion names a path, or a directory and everything in it; a `*`
// matches any characters within one path segment, as npm reads it.
function exclusionMatcher(exclusion) {
  const patterns = exclusion.split('/');
  return (path) => {
    const names = path.split('/');
    return (
      names.length >= patterns.length &&
      patterns.every((pattern, index) => segmentMatches(pattern, names[index] ?? ''))
    );
  };
}

/**
 * The files npm packs from `packageRoot` for `manifest.files` (plain paths and
 * `!` exclusions).
 */
async function packedFiles(packageRoot, manifest) {
  const files = new Map();
  const exclusions = [];
  for (const entry of [...manifest.files, 'package.json', 'LICENSE', 'README.md']) {
    if (entry.startsWith('!')) {
      exclusions.push(exclusionMatcher(entry.slice(1)));
      continue;
    }
    if (entry.includes('*')) {
      throw new Error(
        `${manifest.name} files entry ${entry} is a pattern; list its paths, or exclude with !`,
      );
    }
    const absolute = join(packageRoot, entry);
    let status;
    try {
      status = await stat(absolute);
    } catch (error) {
      if (error?.code === 'ENOENT') continue;
      throw error;
    }
    if (status.isDirectory()) await walk(packageRoot, entry, files);
    else files.set(entry, await readFile(absolute));
  }
  for (const path of files.keys()) {
    if (exclusions.some((matches) => matches(path))) files.delete(path);
  }
  return files;
}

function mapsNoSource(bytes) {
  try {
    const { sources } = JSON.parse(bytes.toString('utf8'));
    return Array.isArray(sources) && sources.length === 0;
  } catch {
    return false;
  }
}

async function removeEmptyDirectories(root, directory) {
  const absolute = join(root, directory);
  let entries;
  try {
    entries = await readdir(absolute, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) await removeEmptyDirectories(root, posix.join(directory, entry.name));
  }
  if ((await readdir(absolute)).length === 0) await rmdir(absolute);
}

export async function prunePackageOutputs({ packageRoot, workspaceRoot }) {
  const { packageContentRules, reachablePaths } = await import(
    pathToFileURL(resolve(workspaceRoot, 'scripts/lib/package-contents.mjs')).href
  );
  const { withoutSourceMapLink } = await import(
    pathToFileURL(resolve(workspaceRoot, 'scripts/lib/unpublished-source-maps.mjs')).href
  );
  const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
  const files = await packedFiles(packageRoot, manifest);

  // A link to a map the package does not ship: Stencil and tsc name each
  // module's map after the module, beside it.
  let links = 0;
  for (const [module, bytes] of files) {
    if (!SCRIPT.test(module) || files.has(`${module}.map`)) continue;
    const unlinked = withoutSourceMapLink(bytes.toString('utf8'), `${posix.basename(module)}.map`);
    if (unlinked === null) continue;
    await writeFile(join(packageRoot, module), unlinked);
    files.set(module, Buffer.from(unlinked));
    links += 1;
  }

  let maps = 0;
  for (const [path, bytes] of files) {
    if (!path.startsWith('dist/') || !path.endsWith('.map') || !mapsNoSource(bytes)) continue;
    const module = path.slice(0, -'.map'.length);
    const source = files.get(module)?.toString('utf8');
    const unlinked =
      source === undefined ? null : withoutSourceMapLink(source, posix.basename(path));
    if (unlinked !== null) {
      await writeFile(join(packageRoot, module), unlinked);
      files.set(module, Buffer.from(unlinked));
    }
    await rm(join(packageRoot, path));
    files.delete(path);
    maps += 1;
  }

  const reached = reachablePaths(files, manifest, packageContentRules[manifest.name].assets);
  let declarations = 0;
  for (const path of files.keys()) {
    if (path.startsWith(DECLARATION_TREE) && !reached.has(path)) {
      await rm(join(packageRoot, path));
      declarations += 1;
    }
  }
  await removeEmptyDirectories(packageRoot, DECLARATION_TREE.slice(0, -1));
  return { declarations, links, maps, published: files.size - declarations };
}

async function main() {
  const packageRoot = fileURLToPath(new URL('..', import.meta.url));
  const workspaceRoot = fileURLToPath(new URL('../../..', import.meta.url));
  const report = await prunePackageOutputs({ packageRoot, workspaceRoot });
  process.stdout.write(
    `PRUNE published outputs: PASS (${String(report.declarations)} unreachable declarations and ${String(report.maps)} empty source maps removed, ${String(report.links)} links to unpublished source maps dropped; ${String(report.published)} files published from ${relative(workspaceRoot, packageRoot)})\n`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write(`PRUNE published outputs: FAIL — ${error.message}\n`);
    process.exitCode = 1;
  });
}
