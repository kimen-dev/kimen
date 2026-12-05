// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { requireCleanRender } from './ssr-probe.mjs';

const exec = promisify(execFile);

function assertBytes(sizes, delta = false) {
  assert.deepEqual(Object.keys(sizes), ['raw', 'gzip', 'brotli']);
  for (const size of Object.values(sizes)) {
    assert.ok(Number.isSafeInteger(size) && (delta || size > 0));
  }
}

test('S14: HTML with a diagnostic cannot be used as a successful response', () => {
  const clean = { html: '<ki-badge>Ready</ki-badge>', diagnostics: [] };
  assert.equal(requireCleanRender(clean), clean.html);
  assert.throws(
    () => requireCleanRender({ ...clean, diagnostics: [{ messageText: 'Render failed' }] }),
    /Render failed/u,
  );
  assert.throws(() => requireCleanRender({ ...clean, html: null }), /no HTML/u);
});

test('S2, S15: the CLI reports both shadow modes and comparable byte counts', {
  timeout: 180_000,
}, async () => {
  const script = fileURLToPath(new URL('./ssr-probe.mjs', import.meta.url));
  const { stdout } = await exec(process.execPath, [script]);
  const report = JSON.parse(stdout);
  assert.deepEqual(Object.keys(report), [
    'schemaVersion',
    'environment',
    'server',
    'client',
    'html',
    'diagnostics',
  ]);
  assert.equal(report.schemaVersion, 1);
  assert.deepEqual(Object.keys(report.environment), ['node', 'stencil', 'zlib', 'brotli']);
  assertBytes(report.server.esm);
  assert.deepEqual(Object.keys(report.client), ['standaloneRuntime', 'referenceRoute']);
  for (const client of Object.values(report.client)) {
    assert.deepEqual(Object.keys(client), ['withoutHydrate', 'withHydrate', 'delta']);
    assertBytes(client.withoutHydrate);
    assertBytes(client.withHydrate);
    assertBytes(client.delta, true);
    for (const encoding of Object.keys(client.delta)) {
      assert.equal(
        client.delta[encoding],
        client.withHydrate[encoding] - client.withoutHydrate[encoding],
      );
    }
  }

  assert.deepEqual(Object.keys(report.html), ['button', 'mixed', 'dialog', 'referenceRoute']);
  for (const [name, fixture] of Object.entries(report.html)) {
    assert.deepEqual(Object.keys(fixture), name === 'referenceRoute' ? ['1'] : ['1', '20']);
    for (const instance of Object.values(fixture)) {
      assertBytes(instance.plain);
      assert.deepEqual(Object.keys(instance), ['plain', 'dsd', 'scoped']);
      for (const mode of [instance.dsd, instance.scoped]) {
        assertBytes(mode.bytes);
        assertBytes(mode.delta, true);
        for (const encoding of Object.keys(mode.delta)) {
          assert.equal(mode.delta[encoding], mode.bytes[encoding] - instance.plain[encoding]);
        }
        assert.equal(typeof mode.styleBytes, 'number');
        assert.ok(mode.styleBytes > 0);
        assert.ok(Array.isArray(mode.diagnostics));
      }
    }
  }

  assert.deepEqual(
    report.html.referenceRoute[1].dsd.diagnostics,
    [],
    'S16: clean production route',
  );
  assert.equal(
    report.diagnostics.disabledFalse.dsd.falseAttributeDisabled,
    false,
    'S19: false stays false',
  );

  assert.deepEqual(Object.keys(report.diagnostics), [
    'badge',
    'mutationObserver',
    'scopeSelector',
    'setCustomValidity',
    'disabledFalse',
  ]);
  for (const result of Object.values(report.diagnostics)) {
    assert.deepEqual(Object.keys(result), ['dsd', 'scoped']);
  }
  for (const mode of ['dsd', 'scoped']) {
    assert.deepEqual(report.diagnostics.badge[mode].diagnostics, []);
    assert.deepEqual(report.diagnostics.badge[mode].content, {
      host: true,
      slottedText: true,
      styles: true,
      representation: mode,
    });
    for (const name of ['mutationObserver', 'scopeSelector', 'setCustomValidity']) {
      assert.equal(typeof report.diagnostics[name][mode].observed, 'boolean');
      assert.ok(Array.isArray(report.diagnostics[name][mode].diagnostics));
    }
    assert.equal(typeof report.diagnostics.disabledFalse[mode].absentAttributeDisabled, 'boolean');
    assert.equal(typeof report.diagnostics.disabledFalse[mode].falseAttributeDisabled, 'boolean');
    assert.ok(Array.isArray(report.diagnostics.disabledFalse[mode].diagnostics));
  }
});

function assertReleaseOutput(report) {
  for (const mode of ['dsd', 'scoped']) {
    assert.deepEqual(report.html.referenceRoute[1][mode].table, { visible: true, styled: true });
    assert.deepEqual(report.html.referenceRoute[1][mode].diagnostics, []);
  }
  assert.ok(report.server.modules['renderer.mjs']);
  assert.ok(report.server.modules['index.mjs']);
  assert.ok(report.server.modules['token-sheets.mjs']);
  for (const encoding of ['raw', 'gzip', 'brotli']) {
    assert.equal(
      report.server.esm[encoding],
      Object.values(report.server.modules).reduce((sum, module) => sum + module[encoding], 0),
    );
  }
}

test('S15, S16: the existing release build uses the public entry and styles the table', async () => {
  const script = fileURLToPath(new URL('./ssr-probe.mjs', import.meta.url));
  const { stdout } = await exec(process.execPath, [script, '--release-built']);
  assertReleaseOutput(JSON.parse(stdout));
});

test('S15, S16: paired release measurements include the shipped server modules and the styled table', {
  timeout: 180_000,
}, async (t) => {
  const script = fileURLToPath(new URL('./ssr-probe.mjs', import.meta.url));
  const { stdout } = await exec(process.execPath, [script, '--release']);
  const report = JSON.parse(stdout);
  assertReleaseOutput(report);
  t.diagnostic(
    JSON.stringify({
      buildMilliseconds: report.buildMilliseconds,
      server: report.server.esm,
      route: report.html.referenceRoute[1].dsd.bytes,
      client: report.client,
    }),
  );
});

test('S15: paired client enforcement allows measured hydration overhead within each ceiling', async () => {
  const { enforcePairedClientBudget: enforce } = await import('./ssr-policy.mjs');
  const entry = (growth) => ({
    withoutHydrate: { brotli: 10_000 },
    withHydrate: { brotli: 10_000 + growth },
  });
  const referenceRoute = entry(3_075);
  assert.doesNotThrow(() => enforce({ standaloneRuntime: entry(3_128), referenceRoute }));
  assert.doesNotThrow(() => enforce({ standaloneRuntime: entry(3_192), referenceRoute }));
  assert.throws(
    () => enforce({ standaloneRuntime: entry(3_193), referenceRoute }),
    /standaloneRuntime.*3193.*3192/u,
  );
  assert.throws(
    () => enforce({ standaloneRuntime: entry(3_128), referenceRoute: entry(3_076) }),
    /referenceRoute.*3076.*3075/u,
  );
  assert.throws(() => enforce({ referenceRoute }), /standaloneRuntime.*missing/u);
});
