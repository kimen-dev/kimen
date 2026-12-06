import { randomUUID } from 'node:crypto';
import type { Locator, Page } from 'playwright';
import { ownedBlinkLanguage } from './select-blink-language.ts';

const label = 'País';
const value = 'All countries';

async function setInspectorFlag(inspector: Page, checkbox: Locator, checked: boolean) {
  await Promise.all([inspector.waitForNavigation(), checkbox.setChecked(checked)]);
}

async function blinkDump(inspector: Page, url: string, marker: string): Promise<string[]> {
  const row = inspector.locator('#pages .row').filter({
    has: inspector.getByText(url.length > 100 ? `${url.slice(0, 100)}…` : url, { exact: true }),
  });
  const button = row.locator('button[id$="-showOrRefreshTree"]');
  const output = row.locator('pre[id$="-tree"]');
  const deadline = Date.now() + 3000;
  let previous;
  let lines: string[];
  do {
    await button.evaluate((element: HTMLButtonElement) => element.click(), undefined, {
      timeout: 3000,
    });
    if (previous) {
      await inspector.waitForFunction((node) => !node.isConnected, previous, { timeout: 3000 });
      await previous.dispose();
    }
    previous = await output.elementHandle({ timeout: 3000 });
    lines = await output.locator('div').allTextContents();
  } while (!lines.some((line) => line.includes(marker)) && Date.now() < deadline);
  await previous.dispose();
  return lines;
}

/** Blink's full formatter exposes computed language, which CDP's AXNode omits. */
export async function inspectCommittedSelectLanguage(page: Page, css: string) {
  const context = page.context();
  const probe = await context.newPage();
  let inspector: Page | undefined;
  let restoreMode = false;
  try {
    // Mount a real built Select at the root of this tab. The internal
    // formatter can stop at an iframe's childTreeId.
    const url = new URL(`/__kimen-select-blink/${randomUUID()}`, page.url()).href;
    await probe.route(
      url,
      (route) =>
        route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: `<!doctype html><html lang="es"><meta charset="utf-8"><style>${css}</style>
            <ki-select label="${label}"><ki-option value="all" lang="en">${value}</ki-option></ki-select>
            <script type="module">
              import { defineCustomElement as defineOption } from '/kimen-loader-fixture/dist/components/ki-option.js';
              import { defineCustomElement as defineSelect } from '/kimen-loader-fixture/dist/components/ki-select.js';
              defineOption();
              defineSelect();
            </script></html>`,
        }),
      { times: 1 },
    );
    await probe.goto(url);
    inspector = await context.newPage();
    await inspector.goto('chrome://accessibility/');
    const api = inspector.locator('#apiType');
    if ((await api.inputValue()) !== 'blink') {
      await Promise.all([inspector.waitForNavigation(), api.selectOption('blink')]);
    }
    await inspector.locator('#filter-allow').fill('*');
    const extended = inspector.locator('#extendedProperties');
    if (!(await extended.isChecked())) {
      restoreMode = true;
      await setInspectorFlag(inspector, extended, true);
    }
    await probe.bringToFront();

    const control = probe.getByRole('combobox', { name: label });
    await control.focus({ timeout: 3000 });
    await control.press('ArrowDown');
    const option = probe.getByRole('option', { name: value });
    await option.waitFor({ state: 'visible', timeout: 3000 });
    const open = await blinkDump(inspector, url, `name='${value}'`);
    await option.evaluate((element) => {
      element.removeAttribute('lang');
      element.setAttribute('aria-description', 'Inherited option language');
    });
    const openInherited = await blinkDump(inspector, url, 'Inherited option language');
    await option.evaluate((element) => {
      element.setAttribute('lang', 'en');
      element.removeAttribute('aria-description');
    });
    await control.press('Enter');
    await probe.waitForFunction(
      (text) => {
        const shadow = document.querySelector('ki-select')?.shadowRoot;
        return (
          shadow?.querySelector('[part="value"]')?.textContent === text &&
          shadow.querySelector('[part="trigger"]')?.getAttribute('aria-expanded') === 'false'
        );
      },
      value,
      { timeout: 3000 },
    );
    const focusOwned = () =>
      control.evaluate((element) => element.matches(':focus') && element.ownerDocument.hasFocus());
    const committed = await blinkDump(inspector, url, `value='${value}'`);
    const focused = await focusOwned();

    const marker = 'Unrelated text';
    await control.evaluate(
      (element, { marker, value }) => {
        element.querySelector('[part="value"]')?.removeAttribute('lang');
        const sibling = document.createElement('section');
        sibling.setAttribute('aria-label', marker);
        sibling.lang = 'en';
        sibling.textContent = value;
        document.body.append(sibling);
      },
      { marker, value },
    );
    const inherited = await blinkDump(inspector, url, marker);
    return {
      focused,
      stillFocused: await focusOwned(),
      optionLanguage: ownedBlinkLanguage(open, value, value, 'listBoxOption'),
      inheritedOptionLanguage: ownedBlinkLanguage(openInherited, value, value, 'listBoxOption'),
      open,
      openInherited,
      committedLanguage: ownedBlinkLanguage(committed, label, value),
      inheritedLanguage: ownedBlinkLanguage(inherited, label, value),
      unrelatedText: ownedBlinkLanguage(inherited, marker, value, 'region') === 'en',
      committed,
      inherited,
    };
  } finally {
    try {
      if (restoreMode && inspector) {
        const extended = inspector.locator('#extendedProperties');
        const isolate = inspector.locator('#isolate');
        // Inspecting a live tree can activate Chromium's platform AX mode.
        // Its inspector locks that checkbox until platform activation is suppressed.
        const temporarilyIsolate = !(await extended.isEnabled());
        if (temporarilyIsolate) await setInspectorFlag(inspector, isolate, true);
        try {
          if (await extended.isChecked()) await setInspectorFlag(inspector, extended, false);
        } finally {
          if (temporarilyIsolate) await setInspectorFlag(inspector, isolate, false);
        }
      }
    } finally {
      await Promise.all([inspector?.close(), probe.close()]);
      await page.bringToFront();
    }
  }
}
