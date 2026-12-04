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
