import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { canonicalJsonSha256 } from '../lib/canonical-json.mjs';

const configPath = fileURLToPath(new URL('../../.gitleaks.toml', import.meta.url));
const publishedDeprecations = new URL(
  '../../changes/api/accepted/0.6.0-token-deprecations.json',
  import.meta.url,
);

test('Gitleaks extends the defaults and scopes its generic key exceptions', async () => {
  const config = await readFile(configPath, 'utf8');
  const digest = canonicalJsonSha256(JSON.parse(await readFile(publishedDeprecations, 'utf8')));
  const settings = config
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  assert.deepEqual(settings, [
    '[extend]',
    'useDefault = true',
    '[[rules]]',
    'id = "generic-api-key"',
    '[[rules.allowlists]]',
    'condition = "AND"',
    'regexTarget = "line"',
    String.raw`paths = ['^changes/api/[a-z0-9][a-z0-9-]*\.json$']`,
    String.raw`regexes = ['^(?:\r?\n)?[ \t]*"/packages/@kimen~1[a-z0-9-]+/[^"\\]+": "[0-9a-f]{64}",?[ \t]*\r?$']`,
    '[[rules.allowlists]]',
    'condition = "AND"',
    'regexTarget = "match"',
    String.raw`paths = ['^scripts/gates/check-public-api\.mjs$']`,
    String.raw`regexes = ['^PUBLISHED_TOKEN_DEPRECATIONS_SHA256[ \t]*=[ \t]*(?:\r?\n[ \t]*)?\x27${digest}\x27$']`,
    '[[rules.allowlists]]',
    'condition = "AND"',
    'regexTarget = "match"',
    String.raw`paths = ['^changes/api/packages/adapter-a2ui\.json$', '^packages/adapter-a2ui/(?:src/coverage\.ts|tests/v1\.spec\.ts)$']`,
    String.raw`regexes = ['^metadataKey:[ \t]+\x27a2uiRendererCapabilities\x27$']`,
    '[[rules.allowlists]]',
    'condition = "AND"',
    'regexTarget = "line"',
    String.raw`paths = ['^packages/react-native/scripts/tokens/fixtures/css-reference\.json$']`,
    String.raw`regexes = ['^(?:\r?\n)?[ \t]*"tokens(?:\.[a-z0-9]+)?\.css": "[0-9a-f]{64}",?[ \t]*\r?$']`,
  ]);
});

test('Gitleaks clears the known literals and reports nearby credential-shaped matches', {
  skip: !process.env.KIMEN_GITLEAKS_BIN,
}, async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-gitleaks-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const digest = canonicalJsonSha256(JSON.parse(await readFile(publishedDeprecations, 'utf8')));
  const otherDigest = canonicalJsonSha256('synthetic Gitleaks fixture');
  const rendererCapability = 'a2uiRendererCapabilities';
  const metadata = `metadataKey: '${rendererCapability}'`;
  const digestAssignment = `const PUBLISHED_TOKEN_DEPRECATIONS_SHA256 =\n  '${digest}';`;
  const declaration = `"/packages/@kimen~1elements/symbol/ChartSankeyLink": "${otherDigest}"`;
  const stylesheets = `"tokens.css": "${otherDigest}",\n  "tokens.material3.css": "${otherDigest}"`;
  const fixtures = {
    'changes/api/fixture.json': `{\n  ${declaration},\n  "apiKey": "${otherDigest}"\n}\n`,
    'changes/api/packages/adapter-a2ui.json': `{"signature":"interface A2uiRendererCapabilities {\\n    readonly ${metadata};\\n}"}\n`,
    'changes/api/packages/other.json': `{\n  ${declaration}\n}\n`,
    'scripts/gates/check-public-api.mjs': `${digestAssignment}\nconst PUBLISHED_TOKEN_DEPRECATIONS_SHA256 =\n  '${otherDigest}';\n`,
    'scripts/gates/other.mjs': `${digestAssignment}\n`,
    'packages/adapter-a2ui/src/coverage.ts': `const capabilities = { ${metadata}, apiKey: '${otherDigest}' };\nconst other = { metadataKey: '${otherDigest}' };\n`,
    'packages/adapter-a2ui/tests/v1.spec.ts': `const expected = [{ ${metadata} }];\n`,
    'packages/adapter-a2ui/src/other.ts': `const other = { ${metadata} };\n`,
    'packages/react-native/scripts/tokens/fixtures/css-reference.json': `{\n  ${stylesheets},\n  "apiKey": "${otherDigest}"\n}\n`,
    'packages/react-native/scripts/tokens/fixtures/other.json': `{\n  ${stylesheets}\n}\n`,
  };

  await Promise.all(
    Object.entries(fixtures).map(async ([path, source]) => {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, source);
    }),
  );
  const report = join(root, 'report.json');
  const scan = spawnSync(
    process.env.KIMEN_GITLEAKS_BIN,
    [
      'dir',
      '--config',
      configPath,
      '--redact',
      '--no-banner',
      '--report-format',
      'json',
      '--report-path',
      report,
      '.',
    ],
    { cwd: root, encoding: 'utf8' },
  );

  assert.ifError(scan.error);
  assert.equal(scan.status, 1, scan.stderr);
  const findings = JSON.parse(await readFile(report, 'utf8'));
  assert.deepEqual(
    findings.map(({ File, RuleID, StartLine }) => `${File}:${RuleID}:${StartLine}`).sort(),
    [
      'changes/api/fixture.json:generic-api-key:3',
      'changes/api/packages/other.json:generic-api-key:2',
      'packages/adapter-a2ui/src/coverage.ts:generic-api-key:1',
      'packages/adapter-a2ui/src/coverage.ts:generic-api-key:2',
      'packages/adapter-a2ui/src/other.ts:generic-api-key:1',
      'packages/react-native/scripts/tokens/fixtures/css-reference.json:generic-api-key:4',
      'packages/react-native/scripts/tokens/fixtures/other.json:generic-api-key:2',
      'packages/react-native/scripts/tokens/fixtures/other.json:generic-api-key:3',
      'scripts/gates/check-public-api.mjs:generic-api-key:3',
      'scripts/gates/other.mjs:generic-api-key:1',
    ],
  );
});
