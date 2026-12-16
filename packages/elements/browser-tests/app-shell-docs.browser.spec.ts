// @spec:223-ki-app-shell
/* eslint-disable @nx/enforce-module-boundaries -- exercise the published docs wrapper and styles */
import docsDemo from '../../../site/docs/src/components/Demo.astro?raw';
import docsCss from '../../../site/docs/src/styles/site.css?raw';
/* eslint-enable @nx/enforce-module-boundaries */
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import appShellDocs from '../src/components/ki-app-shell/docs/site.mdx?raw';

const shellDemos = [...appShellDocs.matchAll(/<Demo\b([^>]*)\bcode=\{`([\s\S]+?)`\}\s*\/>/gu)];

it('the published app shell demos dock the aside and link to local targets with glyphs', async () => {
  expect(shellDemos).toHaveLength(2);
  const glyphs = ['house', 'inbox']
    .filter((glyph) => docsDemo.includes(`import '@kimen/elements/icons/${glyph}';`))
    .map((glyph) => `import '/icons/${glyph}.js';`)
    .join('\n');
  const verifyShell = `
    ${glyphs}
    window.kimenDocExampleSetup = (async () => {
      await Promise.all(['ki-app-shell', 'ki-sidebar', 'ki-sidebar-item', 'ki-icon'].map(
        tag => customElements.whenDefined(tag),
      ));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const shell = document.querySelector('ki-app-shell');
      const main = shell.shadowRoot.querySelector('[part="main"]').getBoundingClientRect();
      const aside = shell.shadowRoot.querySelector('[part="aside"]').getBoundingClientRect();
      if (aside.left < main.right - 1 || Math.abs(aside.top - main.top) > 1) {
        throw new Error('The aside must dock beside the main region at the published demo width');
      }
      const links = [...shell.querySelectorAll('a[href]')];
      if (links.length !== 2) throw new Error('The demo needs both destinations');
      for (const link of links) {
        const href = link.getAttribute('href');
        if (!href.startsWith('#') || !document.getElementById(href.slice(1))) {
          throw new Error('Missing on-page destination for ' + link.textContent);
        }
      }
      for (const item of shell.querySelectorAll('ki-sidebar-item')) {
        const icon = item.shadowRoot.querySelector('ki-icon');
        if (!icon?.shadowRoot?.querySelector('svg path, svg polyline')) {
          throw new Error('Missing glyph for ' + item.getAttribute('icon-name'));
        }
      }
    })();
  `;
  for (const [, attributes, html] of shellDemos) {
    if (html === undefined) throw new Error('Missing published app shell markup');
    const layout = attributes?.match(/\blayout="(block|row)"/u)?.[1] ?? 'row';
    const surface = `<style>${docsCss}</style>
      <div class="ki-demo-surface ki-demo-${layout}" style="box-sizing:border-box;inline-size:691px">${html}</div>`;
    expect(await commands.auditDocExample(surface, verifyShell)).toEqual([]);
  }
}, 30_000);
