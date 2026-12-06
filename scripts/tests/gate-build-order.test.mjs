import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

// Gates that analyse the whole repository against the workspace packages'
// published types (`exports.types` -> `dist/*.d.ts`) or generated output.
// They see every project, so the build before them has to cover every
// project: an affected-only build leaves e.g. `@kimen/catalog` without dist
// when a dependency update does not touch it, and type-aware lint then
// reports its imports as error-typed values.
const REPOSITORY_WIDE = [
  /pnpm run lint$/u,
  /pnpm run typecheck$/u,
  /pnpm run deadcode$/u,
  /pnpm run check:api$/u,
  /pnpm run packaging$/u,
  /check-generated-sync\.mjs \w+$/u,
  /check-design-provenance\.mjs$/u,
];
const WORKSPACE_BUILD = /pnpm exec nx run-many -t build$/u;

test('the formatter schema matches the pinned Biome version', async () => {
  const [manifest, config] = await Promise.all(['package.json', 'biome.json'].map(read));
  const pinned = JSON.parse(manifest).devDependencies['@biomejs/biome'];
  assert.equal(JSON.parse(config).$schema, `https://biomejs.dev/schemas/${pinned}/schema.json`);
});

test('the CI typecheck includes the MCP Apps browser tests after workspace build', async () => {
  const { scripts } = JSON.parse(await read('package.json'));
  assert.match(scripts.typecheck, /tsc -p packages\/adapter-mcp-apps\/browser-tests(?:\s|$)/u);
  for (const [path, runner] of [
    ['scripts/gates/gates-core.sh', 'run_core_gate'],
    ['scripts/gates/gates-dependencies.sh', 'run_dependency_gate'],
  ]) {
    const gates = gateCommands(await read(path), runner);
    const build = gates.findIndex(({ command }) => WORKSPACE_BUILD.test(command));
    const typecheck = gates.findIndex(({ command }) => command === 'pnpm run typecheck');
    assert.ok(build >= 0 && typecheck > build, path);
  }
});

function gateCommands(source, runner) {
  return source
    .split('\n')
    .map((line) => /^(\w+) (\S+) (.+)$/u.exec(line.trim()))
    .filter((match) => match?.[1] === runner)
    .map(([, , name, command]) => ({ name, command }));
}

for (const [path, runner] of [
  ['scripts/gates/gates-core.sh', 'run_core_gate'],
  ['scripts/gates/gates-dependencies.sh', 'run_dependency_gate'],
]) {
  test(`${path} builds every project before repository-wide gates`, async () => {
    const gates = gateCommands(await read(path), runner);
    const repositoryWide = gates.filter(({ command }) =>
      REPOSITORY_WIDE.some((pattern) => pattern.test(command)),
    );
    assert.ok(repositoryWide.length > 0, `${path}: no repository-wide gates found`);

    const build = gates.findIndex(({ command }) => WORKSPACE_BUILD.test(command));
    assert.notEqual(build, -1, `${path}: no gate builds every workspace project`);

    for (const gate of repositoryWide) {
      assert.ok(
        gates.indexOf(gate) > build,
        `${path}: ${gate.name} runs before the workspace build`,
      );
    }
  });
}
