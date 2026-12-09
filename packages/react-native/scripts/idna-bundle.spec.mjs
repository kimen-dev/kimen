import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';
import { additionalIdnaUrls, idnaUrls } from '../../elements/browser-tests/fixtures/idna-hosts.js';

it('defers the IDNA chunk in a relocated package', () => {
  const packed = mkdtempSync(join(tmpdir(), 'kimen-idna-package-'));
  try {
    writeFileSync(join(packed, 'package.json'), '{"type":"module"}');
    for (const dir of ['chunks', 'shared']) {
      cpSync(new URL(`../dist/${dir}/`, import.meta.url), join(packed, 'dist', dir), {
        recursive: true,
      });
    }
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
          import assert from 'node:assert/strict';
          import { createRequire } from 'node:module';
          import { absoluteHttpOrigin } from './dist/shared/url-scheme.js';
          const require = createRequire(import.meta.url);
          const idna = require.resolve('./dist/chunks/idna.js');
          assert.equal(require.cache[idna], undefined);
          assert.equal(absoluteHttpOrigin('https://EXAMPLE.test/a'), 'https://example.test');
          assert.equal(absoluteHttpOrigin('https://0.xn--4db.example/'), 'https://0.xn--4db.example');
          assert.equal(require.cache[idna], undefined);
          assert.equal(absoluteHttpOrigin('https://b%C3%BCcher.test/'), 'https://xn--bcher-kva.test');
          assert.ok(require.cache[idna]);
        `,
      ],
      { cwd: packed },
    );
  } finally {
    rmSync(packed, { recursive: true, force: true });
  }
});

// A host the URL parser rejects has no origin, so the policy must allow nothing for it.
function whatwgOrigin(input) {
  try {
    return new URL(input).origin;
  } catch {
    return null;
  }
}

it('matches the WHATWG oracle through the packaged GenUI origin policy', async () => {
  const { absoluteHttpOrigin } = await import('../dist/shared/url-scheme.js');
  for (const [input, , , origin] of idnaUrls) {
    expect(absoluteHttpOrigin(input), input).toBe(origin);
  }
  for (const input of additionalIdnaUrls) {
    expect(absoluteHttpOrigin(input), input).toBe(whatwgOrigin(input));
  }
});

it.each(['./genui', './ki-source', './ki-sources'])(
  'budgets IDNA separately from %s startup',
  (entry) => {
    const { metafile } = bundleNativeEntry(entry, { metafile: true });
    expect(Object.keys(metafile.inputs)).toContain('dist/chunks/idna-loader.cjs');
    expect(Object.keys(metafile.inputs)).not.toContain('dist/chunks/idna.js');
  },
);
