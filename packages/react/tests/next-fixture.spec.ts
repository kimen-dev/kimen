// @spec:309-web-ssr-progressive-enhancement
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('S18: the smoke fixture authors the computed style on both the host and the link', () => {
  const page = readFileSync(new URL('./fixtures/next/app/page.jsx', import.meta.url), 'utf8');
  expect((/<KiAlert\b[^>]*>/u.exec(page))?.[0]).toContain('style={style}');
  expect((/<a\b[^>]*slot="actions"[^>]*>/u.exec(page))?.[0]).toContain('style={style}');
});
