// @spec:309-web-ssr-progressive-enhancement
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import { KiAlert } from '../src/next.js';

it('S18: first paint adds CSS units to lengths on hosts and static slots', async () => {
  const style = { paddingTop: 12, opacity: 0.8, borderWidth: 0, '--fixture-size': 2 };
  const page = await KiAlert({
    style,
    children: h('span', { style }, 'Styled text'),
  });
  const html = renderToStaticMarkup(page);
  for (const tag of ['ki-alert', 'span']) {
    const styles = new RegExp(`<${tag}\\b[^>]*style="([^"]+)"`, 'u').exec(html)?.[1];
    expect(styles).toMatch(/padding-top:\s*12px/u);
    expect(styles).toMatch(/opacity:\s*0\.8(?:;|$)/u);
    expect(styles).toMatch(/border-width:\s*0(?:;|$)/u);
    expect(styles).toMatch(/--fixture-size:\s*2(?:;|$)/u);
  }
});

it('S18: the host retains quoted and URL values containing semicolons', async () => {
  const style = {
    paddingTop: 12,
    '--label': '"a;b"',
    backgroundImage: 'url(data:image/svg+xml;base64,PHN2Zy8+)',
  };
  const page = await KiAlert({ style });
  const attribute = /<ki-alert\b[^>]*style="([^"]+)"/u.exec(renderToStaticMarkup(page))?.[1];
  expect(attribute).toContain('padding-top:12px');
  expect(attribute).toContain('--label:&quot;a;b&quot;');
  expect(attribute).toContain('background-image:url(data:image/svg+xml;base64,PHN2Zy8+)');
});
