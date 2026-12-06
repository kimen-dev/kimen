// @ts-check
// @spec:313-consumer-theme-build
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';

import {
  compositeOver,
  contrastRatio,
  parseColor,
} from '../../packages/tokens/theme-checker/contrast-colors.mjs';
import {
  consumerBrowserLaunchOptions,
  loadElementsPlaywright,
} from '../lib/elements-playwright.mjs';
import { buildPackedThemeExample } from './fixtures/consumer-theme.mjs';

const buildTools = createRequire(
  new URL('../../packages/adapter-mcp-apps/package.json', import.meta.url),
);

test('S7: the packed consumer paints its compiled theme in both schemes and preference modes', async (t) => {
  const { cwd, css } = await buildPackedThemeExample(t, { elements: true, manager: 'pnpm' });
  const { build } = buildTools('esbuild');
  const { outputFiles } = await build({
    stdin: {
      contents: `import { defineCustomElement as defineButton } from '@kimen/elements/ki-button';
import { defineCustomElement as defineCard } from '@kimen/elements/ki-card';
import { defineCustomElement as defineMarkdown } from '@kimen/elements/ki-markdown';
defineButton();
defineCard();
defineMarkdown();`,
      resolveDir: cwd,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
  });
  const core = await readFile(join(cwd, 'node_modules/@kimen/tokens/dist/css/core.css'), 'utf8');
  const playwright = loadElementsPlaywright();
  const engine = process.env.KIMEN_BROWSER_ENGINE ?? 'chromium';
  assert.ok(engine === 'chromium' || engine === 'firefox' || engine === 'webkit');
  const browser = await playwright[engine].launch(consumerBrowserLaunchOptions(engine));
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.route('**/*', (route) => route.abort());
  await page.setContent(`
    <main data-ki-theme="field-notes" data-ki-density="compact">
      <p class="ink">Field notes</p>
      <p class="supporting">Draft</p>
      <div class="tint">Summary</div>
      <ki-card interactive>
        <h2 slot="header">Field notes</h2>
        Your latest draft
      </ki-card>
      <ki-markdown heading-offset="0">##### Markdown heading</ki-markdown>
      <div data-ki-theme="field-notes">
        <ki-button id="compact" type="button">Save field notes</ki-button>
        <div data-ki-density="default">
          <ki-button id="standard" type="button">Save as copy</ki-button>
        </div>
      </div>
      <span class="mark" aria-hidden="true"></span>
    </main>
  `);
  await page.addStyleTag({ content: core });
  await page.addStyleTag({ content: css });
  await page.addStyleTag({
    content: `
    main { background-color: var(--ki-surface-s0); }
    .ink { color: var(--ki-text-high-em); }
    .supporting { color: var(--ki-text-supporting); }
    .tint { background-color: var(--ki-surface-primary-tint); }
    html { font-size: 16px; }
    .mark { display: block; inline-size: 1rem; block-size: 1rem; background: var(--ki-outline-control); }
  `,
  });
  await page.addScriptTag({ content: outputFiles[0].text, type: 'module' });
  await page.locator('#compact button').waitFor();
  await page.locator('ki-card .title').waitFor();
  await page.locator('ki-markdown h5').waitFor();
  const main = page.locator('main');
  for (const scheme of ['light', 'dark']) {
    for (const mode of ['default', 'reduced-transparency', 'contrast-more']) {
      for (const density of ['default', 'compact', 'touch']) {
        const result = await main.evaluate(
          (/** @type {HTMLElement} */ node, { scheme, mode, density }) => {
            node.dataset.kiColorScheme = scheme;
            node.dataset.kiDensity = density;
            node.toggleAttribute('data-ki-transparency', mode === 'reduced-transparency');
            node.toggleAttribute('data-ki-contrast', mode === 'contrast-more');
            if (mode === 'reduced-transparency') node.dataset.kiTransparency = 'reduce';
            if (mode === 'contrast-more') node.dataset.kiContrast = 'more';
            const view = node.ownerDocument.defaultView;
            if (!view) throw new Error('Theme sample has no browser view');
            const style = (/** @type {string} */ selector) => {
              const item = node.querySelector(selector);
              if (!item) throw new Error(`Theme sample is missing ${selector}`);
              return view.getComputedStyle(item);
            };
            const button = node.querySelector('#compact')?.shadowRoot?.querySelector('button');
            const card = node.querySelector('ki-card')?.shadowRoot;
            const title = card?.querySelector('.title');
            const surface = card?.querySelector('[part="card"]');
            const heading = node.querySelector('ki-markdown')?.shadowRoot?.querySelector('h5');
            if (!button || !title || !surface || !heading)
              throw new Error('Packed Button, Card or Markdown did not render');
            const renderedButton = view.getComputedStyle(button);
            return {
              page: view.getComputedStyle(node).backgroundColor,
              ink: style('.ink').color,
              support: style('.supporting').color,
              mark: style('.mark').backgroundColor,
              tint: style('.tint').backgroundColor,
              buttonInk: renderedButton.color,
              buttonFill: renderedButton.backgroundColor,
              buttonFont: renderedButton.fontFamily,
              buttonHeight: renderedButton.minHeight,
              cardFill: view.getComputedStyle(surface).backgroundColor,
              cardTitle: view.getComputedStyle(title).fontSize,
              cardLineHeight: view.getComputedStyle(title).lineHeight,
              markdownTitle: view.getComputedStyle(heading).fontSize,
              markdownLineHeight: view.getComputedStyle(heading).lineHeight,
              compact: Number(style('#compact').getPropertyValue('--ki-density-space-scale')),
              standard: Number(style('#standard').getPropertyValue('--ki-density-space-scale')),
            };
          },
          { scheme, mode, density },
        );
        const background = parseColor(result.page);
        const fill = compositeOver(parseColor(result.buttonFill), background);
        const context = `${scheme}/${density}/${mode}`;
        assert.deepEqual(
          parseColor(result.ink),
          parseColor(scheme === 'light' ? '#062d25' : '#f1fff8'),
          context,
        );
        assert.ok(contrastRatio(parseColor(result.ink), background) >= 4.5, context);
        assert.ok(contrastRatio(parseColor(result.buttonInk), fill) >= 4.5, context);
        assert.ok(contrastRatio(parseColor(result.mark), background) >= 3, context);
        // The same app-owned paint and typography are asserted in the packed native fixture.
        assert.match(result.buttonFont, /^Georgia(?:,|$)/u, context);
        assert.equal(
          Number.parseFloat(result.buttonHeight),
          { default: 48, compact: 40, touch: 52 }[density],
          context,
        );
        assert.equal(result.cardTitle, '24px', context);
        assert.equal(result.cardLineHeight, '30px', context);
        assert.equal(result.markdownTitle, '30px', context);
        assert.equal(result.markdownLineHeight, '37.5px', context);
        assert.deepEqual(
          parseColor(result.cardFill),
          parseColor(scheme === 'light' ? '#fbfdfc' : '#22221f'),
          context,
        );
        if (density === 'compact') assert.equal(result.compact, 0.8, context);
        assert.equal(result.standard, 1, context);
        if (scheme === 'light' && mode === 'contrast-more') {
          assert.deepEqual(parseColor(result.support), parseColor('#001a14'));
        }
        if (scheme === 'light' && mode !== 'default') {
          assert.deepEqual(parseColor(result.tint), parseColor('#dceee4'));
        }
      }
    }
  }
});
