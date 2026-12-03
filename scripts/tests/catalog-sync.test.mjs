// @spec:027-runtime-catalog
// S9: a hand-edited committed catalog fails the sync gate pointing at the
// artifact. S10: regeneration is byte-identical from checkouts at different
// filesystem paths. Fixture-repo harness per generated-sync.test.mjs (018).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const repoRoot = join(dirname(new URL(import.meta.url).pathname), '..', '..');
const subjectUrl = new URL('../gates/check-generated-sync.mjs', import.meta.url);

// Every module the catalog generator writes (src/generated).
const GENERATED = [
  'catalog-guidance.ts',
  'catalog-structure.ts',
  'catalog.ts',
  'chart-contract.ts',
  'file-tree-input.ts',
  'url-scheme.ts',
  'scenes/index.ts',
  'scenes/prop-guidance.ts',
  'scenes/explainer.ts',
  'scenes/explainer.schema.json',
  'scenes/explainer-validation.ts',
];

const git = (root, ...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: 'pipe' });

async function put(root, path, contents = `${path}\n`) {
  const target = join(root, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, contents, 'utf8');
}

test('S9 a hand-edited committed catalog artifact fails the catalog sync gate', async (t) => {
  const subject = await import(subjectUrl.href);
  const group = subject.generatedGroups.catalog;
  assert.deepEqual(group.required, [
    'packages/emitter/src/generated/prop-guidance.ts',
    'packages/catalog/src/generated/catalog-guidance.ts',
    'packages/catalog/src/generated/catalog-structure.ts',
    'packages/catalog/src/generated/catalog.ts',
    'packages/catalog/src/generated/chart-contract.ts',
    'packages/catalog/src/generated/file-tree-input.ts',
    'packages/catalog/src/generated/url-scheme.ts',
    'packages/catalog/src/generated/scenes/index.ts',
    'packages/catalog/src/generated/scenes/scene-definition.ts',
    'packages/catalog/src/generated/scenes/scene-validation.ts',
    ...(await readdir(join(repoRoot, 'packages/catalog/src/generated/scenes')))
      .filter((file) => !['index.ts', 'scene-definition.ts', 'scene-validation.ts'].includes(file))
      .sort()
      .map((file) => `packages/catalog/src/generated/scenes/${file}`),
    'packages/adapter-a2ui/generated/animation-v1.json',
    'packages/adapter-a2ui/generated/animation-v1-v0.9.1.json',
    'packages/adapter-a2ui/generated/v1-v0.9.1.json',
    'packages/adapter-a2ui/generated/v1.json',
  ]);

  const root = await mkdtemp(join(tmpdir(), 'kimen-catalog-sync-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  git(root, 'init', '--quiet');
  git(root, 'config', 'user.name', 'fixture');
  git(root, 'config', 'user.email', 'fixture@kimen.local');
  await Promise.all(group.required.map((path) => put(root, path)));
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'test: catalog baseline');

  assert.doesNotThrow(() => subject.validateGeneratedSync({ root, group: 'catalog' }));

  for (const path of [
    'packages/catalog/src/generated/catalog-guidance.ts',
    'packages/catalog/src/generated/chart-contract.ts',
    'packages/catalog/src/generated/scenes/prop-guidance.ts',
    'packages/emitter/src/generated/prop-guidance.ts',
  ]) {
    await put(root, path, 'hand edited\n');
    assert.throws(
      () => subject.validateGeneratedSync({ root, group: 'catalog' }),
      /catalog.*drift|drift.*catalog/iu,
    );
    git(root, 'restore', path);
  }
});

test('S10 catalog regeneration from checkouts at different paths is byte-identical', async (t) => {
  const outputs = [];
  const componentsRoot = 'packages/elements/src/components';
  const entries = await readdir(join(repoRoot, componentsRoot), { withFileTypes: true });
  const metadata = entries
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => join(componentsRoot, name, 'component.json'));
  for (const flavor of ['first', 'second']) {
    const checkout = await mkdtemp(join(tmpdir(), `kimen-catalog-checkout-${flavor}-`));
    t.after(() => rm(checkout, { force: true, recursive: true }));
    for (const path of [
      ...metadata,
      'packages/elements/scripts/component-metadata.mjs',
      'packages/elements/src/utils/url-scheme.ts',
      'packages/elements/src/components/ki-chart/chart-contract.ts',
      'packages/elements/src/utils/file-tree-input.ts',
      'packages/elements/generated/custom-elements.json',
      'packages/elements/package.json',
      'packages/animation/generated/custom-elements.json',
      'packages/animation/generated/scene-descriptors.json',
      'packages/animation/generated/explainer.json',
      'packages/animation/src/contracts/scene-definition.ts',
      'packages/animation/src/contracts/scene-validation.ts',
      'packages/animation/src/contracts/explainer-validation.ts',
      'packages/catalog/scripts/generate-catalog.mjs',
      'packages/catalog/scripts/prop-guidance.mjs',
      'packages/catalog/scripts/prop-guidance.json',
      'packages/catalog/src/action-detail.ts',
      // The native primitives' one definition (spec 037), read by the generator.
      'packages/catalog/scripts/primitives.mjs',
    ]) {
      await mkdir(join(checkout, dirname(path)), { recursive: true });
      await copyFile(join(repoRoot, path), join(checkout, path));
    }
    const obsolete = ['.d.ts', '.js', '.js.map'].map(
      (extension) => `packages/catalog/dist/generated/scenes/retired-probe${extension}`,
    );
    await Promise.all(obsolete.map((path) => put(checkout, path)));
    execFileSync(
      'node',
      [join(checkout, 'packages/catalog/scripts/generate-catalog.mjs'), checkout],
      { encoding: 'utf8', stdio: 'pipe' },
    );
    for (const path of obsolete)
      await assert.rejects(readFile(join(checkout, path)), { code: 'ENOENT' });
    outputs.push(
      await Promise.all([
        ...GENERATED.map((file) =>
          readFile(join(checkout, 'packages/catalog/src/generated', file), 'utf8'),
        ),
        readFile(join(checkout, 'packages/emitter/src/generated/prop-guidance.ts'), 'utf8'),
      ]),
    );
  }
  assert.deepEqual(outputs[0], outputs[1]);
  const committed = await Promise.all([
    ...GENERATED.map((file) =>
      readFile(join(repoRoot, 'packages/catalog/src/generated', file), 'utf8'),
    ),
    readFile(join(repoRoot, 'packages/emitter/src/generated/prop-guidance.ts'), 'utf8'),
  ]);
  assert.deepEqual(outputs[0], committed);
});
