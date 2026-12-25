// @spec:017-agent-surfaces
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ts = createRequire(import.meta.url)('typescript');
// Requirement, specification, research and governance identifiers belong to
// this repository. A published description must read on its own.
const internal = new RegExp(
  [
    String.raw`\b[Ss]pecs? \d{3}\b`,
    String.raw`\bspecs/\d{3}`,
    String.raw`\b\d{3}-ki-[a-z]`,
    '@spec:',
    String.raw`\b(?:FR|SC)-\d{3}\b`,
    String.raw`\bresearch D\d+\b`,
    String.raw`\bArt(?:icle|\.) ?[IVX]+\b`,
    String.raw`\b[Cc]onstitution`,
    // Issue numbers, the design documents and approvals are records of this
    // repository too: "issue #353", "document 2, rule 6", "founder review".
    String.raw`\b[Ii]ssues? #\d+`,
    String.raw`\b[Dd]ocument \d\b`,
    String.raw`\b[Ff]ounder\b`,
    String.raw`\b\d{3} D\d{1,2}\b`,
    // Scenario and decision identifiers in the shapes a citation takes:
    // `(S12)`, `S1-S4)`, `S12:`, `S12/SC-006`, `(D4)`, `D4, D5)`.
    String.raw`\(S\d{1,2}\b`,
    String.raw`\bS\d{1,2}(?:[-–]S\d{1,2})?(?=[),:;/])`,
    String.raw`\bD\d{1,2}(?=[),])`,
  ].join('|'),
  'u',
);

function descriptions(value, path, found) {
  if (Array.isArray(value))
    value.forEach((entry, index) => descriptions(entry, `${path}/${index}`, found));
  else if (value !== null && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (typeof entry === 'string' && /description|whenToUse|whenNotToUse|summary/u.test(key)) {
        if (internal.test(entry)) found.push(`${path}/${key}: ${entry.match(internal)[0]}`);
      } else descriptions(entry, `${path}/${key}`, found);
    }
  }
  return found;
}

async function publishedPackages() {
  const packages = [];
  for (const entry of await readdir(join(root, 'packages'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const directory = join('packages', entry.name);
    const manifest = JSON.parse(await readFile(join(root, directory, 'package.json'), 'utf8'));
    if (manifest.private !== true) packages.push({ directory, manifest });
  }
  return packages;
}

// The README always ships; other Markdown ships when `files` names it.
function publishedDocuments({ manifest }) {
  return ['README.md', ...(manifest.files ?? []).filter((file) => /^[\w-]+\.md$/u.test(file))];
}

const skippedDirectories = new Set(['node_modules', '__tests__']);
const source = /\.(?:[cm]?ts|tsx)$/u;
const testSource = /\.(?:spec|test)\.[cm]?tsx?$/u;

async function* sources(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!skippedDirectories.has(entry.name)) yield* sources(path);
    } else if (source.test(entry.name) && !testSource.test(entry.name)) yield path;
  }
}

// The declarations a source file publishes, as TypeScript emits them: the
// JSDoc of what it exports, and of what an export references, survives;
// comments on internal helpers do not.
function declarations(path, text) {
  if (/\.d\.[cm]?ts$/u.test(path)) return text;
  return ts.transpileDeclaration(text, { fileName: path }).outputText;
}

test('S14 published component manifests cite no internal reference', async () => {
  for (const manifest of [
    'packages/elements/generated/custom-elements.json',
    'packages/animation/generated/custom-elements.json',
  ]) {
    const found = descriptions(
      JSON.parse(await readFile(join(root, manifest), 'utf8')),
      manifest,
      [],
    );
    assert.deepEqual(found, []);
  }
});

test('S14 agent documents cite no internal reference', async () => {
  const directory = join(root, 'packages/elements/llms');
  const found = [];
  for (const file of await readdir(directory)) {
    const text = await readFile(join(directory, file), 'utf8');
    if (internal.test(text)) found.push(`${file}: ${text.match(internal)[0]}`);
  }
  assert.deepEqual(found, []);
});

test('S14 published package descriptions and documents cite no internal reference', async () => {
  const found = [];
  for (const published of await publishedPackages()) {
    const { directory, manifest } = published;
    if (internal.test(manifest.description ?? ''))
      found.push(`${directory}/package.json: ${manifest.description.match(internal)[0]}`);
    for (const document of publishedDocuments(published)) {
      const text = await readFile(join(root, directory, document), 'utf8');
      text.split('\n').forEach((line, index) => {
        if (internal.test(line))
          found.push(`${directory}/${document}:${index + 1}: ${line.match(internal)[0]}`);
      });
    }
  }
  assert.deepEqual(found, []);
});

test('S14 published type declarations cite no internal reference', async () => {
  const found = [];
  for (const { directory } of await publishedPackages()) {
    if (!existsSync(join(root, directory, 'src'))) continue;
    for await (const path of sources(join(root, directory, 'src'))) {
      const text = await readFile(path, 'utf8');
      if (!text.includes('/**') || !internal.test(text)) continue;
      for (const [comment] of declarations(path, text).matchAll(/\/\*\*[\s\S]*?\*\//gu)) {
        if (internal.test(comment))
          found.push(`${path.slice(root.length)}: ${comment.match(internal)[0]}`);
      }
    }
  }
  assert.deepEqual(found, []);
});
