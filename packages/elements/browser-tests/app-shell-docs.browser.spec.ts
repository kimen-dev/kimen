// @spec:223-ki-app-shell
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import appShellDocs from '../src/components/ki-app-shell/docs/site.mdx?raw';

// The published docs wrapper and styles, read through a glob: a direct import
// would put the docs site in this package's build graph (a task cycle).
const siteFile = (files: Record<string, string>): string => Object.values(files)[0] ?? '';
const docsDemo = siteFile(
  import.meta.glob<string>('../../../site/docs/src/components/Demo.astro', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
);
const docsCss = siteFile(
  import.meta.glob<string>('../../../site/docs/src/styles/site.css', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
);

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
    // On the docs page every demo sits inside the page's main landmark. Alone,
    // a labelled shell makes axe report its shadow skip link as content outside
    // landmarks on the whole surface; the usage examples audit that link.
    const issues = await commands.auditDocExample(surface, verifyShell);
    expect(issues.filter((issue) => !issue.startsWith('axe region on .ki-demo-surface'))).toEqual(
      [],
    );
  }
}, 30_000);
