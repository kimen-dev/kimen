/* global document, FormData, getComputedStyle, window */
// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chromium, firefox, webkit } from 'playwright';

const browserHarness = new URL('../../../scripts/lib/elements-playwright.mjs', import.meta.url);
const { browserLaunchOptions } = await import(browserHarness.href);

async function checkFormDefaults(page) {
  const form = page.locator('#native-form');
  assert.equal(await page.getByText('Drag label').evaluate((node) => node.draggable), true);
  assert.equal(
    await form.getByRole('textbox', { name: 'Topic' }).getAttribute('spellcheck'),
    'false',
  );
  const submission = () => form.evaluate((node) => [...new FormData(node)]);
  const initial = [
    ['topic', 'Original'],
    ['notes', 'Initial notes'],
    ['blank', '\t '],
    ['region', 'eu'],
    ['updates', 'yes'],
  ];
  assert.deepEqual(await submission(), initial);
  const blank = page.getByRole('textbox', { name: 'Blank notes' });
  assert.equal(await blank.inputValue(), '\t ');
  await blank.fill('Edited whitespace');
  await page.getByRole('textbox', { name: 'Notes', exact: true }).fill('Edited');
  await page.getByRole('combobox', { name: 'Region' }).selectOption('us');
  await page.getByRole('checkbox', { name: 'Updates' }).uncheck();
  assert.deepEqual(await submission(), [
    ['topic', 'Original'],
    ['notes', 'Edited'],
    ['blank', 'Edited whitespace'],
    ['region', 'us'],
  ]);
  await form.evaluate((node) => node.reset());
  assert.equal(await blank.inputValue(), '\t ');
  assert.deepEqual(await submission(), initial);
}

test('S18: the App Router hydrates React and upgrades the original Stencil host and nested root', async () => {
  const url = process.env.KIMEN_NEXT_URL;
  assert.ok(url, 'Set KIMEN_NEXT_URL to the running App Router fixture');
  const response = await globalThis.fetch(url);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<ki-alert\b[^>]*\bs-id="/u);
  assert.match(html, /<template shadowrootmode="open"/u);
  assert.match(html, /<ki-icon\b/u);
  assert.match(html, /slot="actions"/u);
  assert.match(html, /<ki-alert\b[^>]*style="[^"]*padding-top:12px;opacity:0\.8/u);

  const engineName = process.env.KIMEN_BROWSER_ENGINE ?? 'chromium';
  const engine = { chromium, firefox, webkit }[engineName];
  assert.ok(engine, 'Select chromium, firefox or webkit');
  const browser = await engine.launch(browserLaunchOptions(engineName));
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text());
    });
    let unblock;
    const pending = new Promise((resolve) => {
      unblock = resolve;
    });
    await page.route(/\/_next\/static\/.*\.js(?:\?|$)/u, async (route) => {
      await pending;
      await route.continue();
    });
    try {
      await page.goto(url, { waitUntil: 'commit' });
      const link = page.getByRole('link', { name: 'Read details' });
      await link.waitFor({ state: 'visible' });
      for (const locator of [page.locator('#status'), link]) {
        assert.deepEqual(
          await locator.evaluate((node) => {
            const { paddingTop, opacity } = getComputedStyle(node);
            return { paddingTop, opacity };
          }),
          { paddingTop: '12px', opacity: '0.8' },
        );
      }
      await checkFormDefaults(page);
      await page.evaluate(() => {
        const host = document.querySelector('#status');
        const icon = host.shadowRoot.querySelector('ki-icon');
        window.__ssrOriginal = [host, host.querySelector('a'), icon, icon.shadowRoot];
      });
      unblock();
      await page.waitForFunction(() => {
        const [host, , icon] = window.__ssrOriginal;
        return !host.hasAttribute('s-id') && !icon.hasAttribute('s-id');
      });
      await page.getByRole('button', { name: 'React interactions 0' }).click();
      await page.getByRole('button', { name: 'React interactions 1' }).waitFor();
      assert.equal(
        await page.evaluate(() => {
          const [host, link, icon, root] = window.__ssrOriginal;
          return (
            host === document.querySelector('#status') &&
            link === host.querySelector('a') &&
            icon === host.shadowRoot.querySelector('ki-icon') &&
            root === icon.shadowRoot &&
            host.classList.contains('fixture')
          );
        }),
        true,
      );
      await checkFormDefaults(page);
      const topic = page.getByRole('textbox', { name: 'Topic' });
      await topic.fill('Unsaved');
      const originalTopic = await topic.elementHandle();
      await topic.evaluate((input) => input.setSelectionRange(1, 4));
      const revision = await page.locator('#status').getAttribute('data-revision');
      await page.getByRole('button', { name: 'Refresh server segment' }).dispatchEvent('click');
      await page.waitForFunction(
        (previous) => document.querySelector('#status').getAttribute('data-revision') !== previous,
        revision,
      );
      assert.deepEqual(
        await topic.evaluate(
          (input, original) => ({
            same: input === original,
            focused: document.activeElement === input,
            value: input.value,
            selection: [input.selectionStart, input.selectionEnd],
          }),
          originalTopic,
        ),
        { same: true, focused: true, value: 'Unsaved', selection: [1, 4] },
      );
      assert.deepEqual(errors, []);
    } finally {
      unblock();
    }
  } finally {
    await browser.close();
  }
});
