import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { CDPSession, Page } from 'playwright';

const TIMEOUT = 3000;
const TITLE = 'Kimen Select accessibility fixture';
const PROBE = 'Kimen platform text probe';

interface InspectorTarget {
  url: string;
  processId: number;
  routingId: number;
}

interface InspectorTargets {
  pages: InspectorTarget[];
  supportedApiTypes: string[];
}

interface InspectorApi {
  addWebUiListener(
    name: string,
    callback: (result: InspectorTarget & { tree?: string; error?: string }) => void,
  ): { eventName: string; uid: number };
  removeWebUiListener(listener: { eventName: string; uid: number }): void;
}

type Format = 'blink' | 'linux';

export interface SelectAccessibilityPhase {
  probe: string;
  blink: string[];
  linux: string[] | null;
}

export interface SelectAccessibilityEvidence {
  opened: SelectAccessibilityPhase;
  inherited: SelectAccessibilityPhase;
  committed: SelectAccessibilityPhase;
  reset: SelectAccessibilityPhase;
  formats: string[];
}

async function readAccessibilityTree(
  inspector: Page,
  session: CDPSession,
  target: InspectorTarget,
  format: Format,
  probe: string,
) {
  const deadline = Date.now() + TIMEOUT;
  let tree: string;
  do {
    // The WebUI request enables complete accessibility mode. On its first
    // response the renderer can still be populating the browser-side tree.
    await session.send('Accessibility.getFullAXTree');
    tree = await inspector.evaluate(
      async ({ target, format, timeout }) => {
        const { chrome } = window as Window & {
          chrome?: { send(name: string, args: object[]): void };
        };
        if (!chrome?.send) throw new Error('Chromium inspector has no WebUI message API');
        const webUiModule = 'chrome://resources/js/cr.js';
        const { addWebUiListener, removeWebUiListener } = (await import(
          webUiModule
        )) as InspectorApi;
        return new Promise<string>((resolve, reject) => {
          const message = 'showOrRefreshTree';
          const listener = addWebUiListener(message, (result) => {
            if (result.processId !== target.processId || result.routingId !== target.routingId)
              return;
            clearTimeout(timer);
            removeWebUiListener(listener);
            if (result.error) reject(new Error(result.error));
            else resolve(result.tree ?? '');
          });
          const timer = setTimeout(() => {
            removeWebUiListener(listener);
            reject(new Error(`The Chromium inspector did not answer the ${format} request`));
          }, timeout);
          chrome.send('setGlobalString', [{ stringName: 'apiType', value: format }]);
          chrome.send('requestWebContentsTree', [
            { ...target, requestType: message, filters: { allow: '*', allowEmpty: '', deny: '' } },
          ]);
        });
      },
      { target, format, timeout: TIMEOUT },
    );
    // The probe is visible text, independent of Select. A new string for each
    // phase rules out a dump left over from an earlier renderer update.
    if (tree.includes(probe)) return tree.split('\n');
    await delay(50);
  } while (Date.now() < deadline);
  throw new Error(
    `Chromium's ${format} dump did not contain "${probe}" for ${target.url}: ${JSON.stringify(tree.slice(0, 1500))}`,
  );
}

export const inspectSelectAccessibility = defineBrowserCommand(
  async ({ page }, label: string, options: string): Promise<SelectAccessibilityEvidence> => {
    const browser = page.context().browser();
    if (browser?.browserType().name() !== 'chromium' || process.platform !== 'linux') {
      throw new Error('The Linux accessibility inspector requires Chromium on Linux');
    }
    const context = await browser.newContext();
    const fixture = new URL('/__kimen_select_atk__.html', page.url());
    const sheet = new URL('/__kimen_select_atk__.css', fixture);
    try {
      await context.route(sheet.href, (route) =>
        route.fulfill({
          contentType: 'text/css',
          path: fileURLToPath(new URL('../../tokens/dist/css/tokens.css', import.meta.url)),
        }),
      );
      await context.route(fixture.href, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html lang="es"><meta charset="utf-8">
            <title>${TITLE}</title><link rel="stylesheet" href="${sheet.pathname}">
            <main><ki-select label="${label}">${options}</ki-select>
            <p id="probe" lang="fr">${PROBE}</p></main>
            <script type="module">
              import { defineCustomElement as defineSelect } from '/kimen-loader-fixture/dist/components/ki-select.js';
              import { defineCustomElement as defineOption } from '/kimen-loader-fixture/dist/components/ki-option.js';
              defineSelect();
              defineOption();
            </script>`,
        }),
      );

      // The inspector lists main frames from its own BrowserContext. Put
      // both tabs there so no Vitest runner or tester iframe can be selected.
      const inspector = await context.newPage();
      const target = await context.newPage();
      await target.goto(fixture.href, { timeout: TIMEOUT });
      await inspector.goto('chrome://accessibility/', { timeout: TIMEOUT });
      await target.bringToFront();
      const select = target.locator('ki-select');
      const trigger = select.getByRole('combobox', { name: label, exact: true });
      const option = select.getByRole('option', { name: 'All countries', exact: true });

      const supported = await inspector.evaluate(async () => {
        const response = await fetch('targets-data.json');
        if (!response.ok) throw new Error(`Chromium target discovery returned ${response.status}`);
        return (await response.json()) as InspectorTargets;
      });
      const descriptor = supported.pages.find(({ url }) => url === target.url());
      if (!descriptor || !supported.supportedApiTypes.includes('blink')) {
        const urls = supported.pages.map(({ url }) => url);
        throw new Error(
          `Chromium inspector did not list the Select target and Blink formatter: ${JSON.stringify({ urls, formats: supported.supportedApiTypes })}`,
        );
      }
      const linuxAvailable = supported.supportedApiTypes.includes('linux');
      const session = await context.newCDPSession(target);
      try {
        const readPhase = async (phase: string) => {
          const probe = `${PROBE} ${phase}`;
          await target.locator('#probe').evaluate((element, text) => {
            element.textContent = text;
          }, probe);
          return {
            probe,
            blink: await readAccessibilityTree(inspector, session, descriptor, 'blink', probe),
            linux: linuxAvailable
              ? await readAccessibilityTree(inspector, session, descriptor, 'linux', probe)
              : null,
          };
        };

        await trigger.press('ArrowDown', { timeout: TIMEOUT });
        await option.waitFor({ state: 'visible', timeout: TIMEOUT });
        const opened = await readPhase('open');
        await option.evaluate((element) => element.removeAttribute('lang'));
        const inherited = await readPhase('inherited');
        await option.evaluate((element) => element.setAttribute('lang', 'en'));

        await trigger.press('Enter', { timeout: TIMEOUT });
        await select.locator('[part="value"][lang="en"]').waitFor({ timeout: TIMEOUT });
        const committed = await readPhase('committed');
        await select.locator('ki-option[value="all"]').evaluate((element) => {
          element.removeAttribute('lang');
          element.removeAttribute('dir');
        });
        await target.waitForFunction(
          () =>
            document
              .querySelector('ki-select')
              ?.shadowRoot?.querySelector('[part="value"]:not([lang])')?.textContent ===
            'All countries',
          undefined,
          { timeout: TIMEOUT },
        );
        const reset = await readPhase('reset');
        return { opened, inherited, committed, reset, formats: supported.supportedApiTypes };
      } finally {
        await session.detach();
      }
    } finally {
      await context.close();
      await page.bringToFront();
    }
  },
);
