// @spec:038-mcp-server
// The binary is reproducible and budgeted (spec 038 D8, Constitutional
// Surface): a fresh build is byte-identical to the shipped file and stays
// within the whole-binary limits for raw, gzip and brotli bytes.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { BUNDLE, PACKAGE } from './harness.js';

const sizeScript = fileURLToPath(new URL('../scripts/size.mjs', import.meta.url));
const pinned = readFileSync(new URL('../.node-version', import.meta.url), 'utf8').trim();

describe('Kimen MCP server: the shipped binary (038 S16)', () => {
  it('S16: a fresh build is byte-identical to the shipped binary', () => {
    const script = fileURLToPath(new URL('../scripts/build.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [script, '--check'], { encoding: 'utf8' });
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });

  it('S16: the declared binary is the built file, and the package ships it', () => {
    expect(PACKAGE.bin['kimen-mcp']).toBe('./dist/kimen-mcp.mjs');
    expect(BUNDLE.endsWith('/dist/kimen-mcp.mjs')).toBe(true);
    expect(PACKAGE.files).toContain('dist/kimen-mcp.mjs');
  });

  // Maximum-quality Brotli compression can take over 30 seconds under load.
  it('reports the binary size with the pinned compressor or explains the version requirement', () => {
    const result = spawnSync(process.execPath, [sizeScript, '--pinned'], {
      encoding: 'utf8',
      timeout: 110_000,
    });
    if (process.versions.node !== pinned) {
      expect(result.stderr).toContain(`MCP size gate requires Node ${pinned}`);
      expect(result.stdout).toBe('');
      expect(result.status).toBe(1);
      return;
    }
    expect(result.stderr).toBe('');
    for (const metric of ['raw', 'gzip', 'brotli'])
      expect(result.stdout).toContain(`kimen-mcp startup ${metric}`);
    expect(result.status, result.stdout).toBe(0);
  }, 120_000);
});
