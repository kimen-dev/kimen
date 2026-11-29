// @spec:171-theme-checker
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { checkTheme } from '@kimen/tokens/check-theme';
import { expect, it } from 'vitest';

import { CONTAINED_FLAGS, connect, textOf } from './harness.js';

it('S6: the MCP tool, CLI and export return the same findings', async () => {
  const tokenRoot = new URL('../../tokens/', import.meta.url);
  const file = fileURLToPath(new URL('scripts/fixtures/theme-mistakes.css', tokenRoot));
  const css = readFileSync(file, 'utf8');
  const { bin } = JSON.parse(readFileSync(new URL('package.json', tokenRoot), 'utf8')) as {
    bin: { 'kimen-tokens': string };
  };
  const cli = spawnSync(
    process.execPath,
    [fileURLToPath(new URL(bin['kimen-tokens'], tokenRoot)), 'check-theme', file, '--json'],
    { encoding: 'utf8' },
  );
  expect(cli.status).toBe(1);
  const findings = checkTheme(css, { file });
  expect(findings).toContainEqual(
    expect.objectContaining({ code: 'unblurred-translucent-panel', severity: 'warning' }),
  );
  expect(JSON.parse(cli.stdout)).toEqual(findings);
  const connection = await connect({ nodeFlags: CONTAINED_FLAGS });
  try {
    const result = await connection.client.callTool({
      name: 'check_theme',
      arguments: { css, file },
    });
    expect(result.structuredContent).toEqual({ findings });
    expect(JSON.parse(textOf(result))).toEqual({ findings });
  } finally {
    await connection.close();
  }
});

it('S15: the MCP tool, CLI and export accept the onmars option', async () => {
  const fixture = fileURLToPath(
    new URL('../../tokens/scripts/fixtures/onmars-mistakes.css', import.meta.url),
  );
  const css = readFileSync(fixture, 'utf8');
  const cli = spawnSync(
    process.execPath,
    [
      fileURLToPath(new URL('../../tokens/theme-checker/cli.mjs', import.meta.url)),
      'check-theme',
      '--theme',
      'onmars',
      fixture,
      '--json',
    ],
    { encoding: 'utf8' },
  );
  expect(cli.status).toBe(0);
  const expected = checkTheme(css, { file: fixture, theme: 'onmars' });
  expect(expected).toEqual([
    expect.objectContaining({
      code: 'onmars-round',
      token: '--ki-search-bar-radius',
      severity: 'warning',
    }),
  ]);
  expect(JSON.parse(cli.stdout)).toEqual(expected);
  const connection = await connect({ nodeFlags: CONTAINED_FLAGS });
  try {
    const result = await connection.client.callTool({
      name: 'check_theme',
      arguments: { css, file: fixture, theme: 'onmars' },
    });
    expect(result.structuredContent).toEqual({ findings: expected });
  } finally {
    await connection.close();
  }
});
