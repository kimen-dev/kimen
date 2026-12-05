import { randomUUID } from 'node:crypto';
import type { Frame, FrameLocator, Page } from 'playwright';
import type {
  SelectAccessibilityInspection,
  SelectAccessibilityTree,
} from '../browser-tests/chromium-select-accessibility';

export async function testerFrame(iframe: FrameLocator): Promise<Frame> {
  const owner = await iframe.owner().elementHandle({ timeout: 3000 });
  const frame = await owner.contentFrame();
  if (!frame) throw new Error('missing Chromium tester frame');
  return frame;
}

async function dumpTree(
  inspector: Page,
  url: string,
  format: 'blink' | 'linux' | 'mac',
): Promise<string[]> {
  const api = inspector.locator('#apiType');
  if ((await api.inputValue()) !== format) {
    await Promise.all([inspector.waitForNavigation(), api.selectOption(format)]);
  }
  await inspector.locator('#filter-allow').fill('*');
  // The inspector displays at most 100 characters of a URL.
  const row = inspector.locator('#pages .row').filter({
    has: inspector.getByText(url.length > 100 ? `${url.slice(0, 100)}…` : url, { exact: true }),
  });
  const refresh = row.locator('button[id$="-showOrRefreshTree"]');
  const output = row.locator('pre[id$="-tree"]');
  // The first click enables complete mode asynchronously. Refresh until the
  // actual fixture label reaches the formatter instead of counting requests.
  const deadline = Date.now() + 3000;
  let previous;
  let lines: string[];
  do {
    await refresh.evaluate((button: HTMLButtonElement) => button.click(), undefined, {
      timeout: 3000,
    });
    if (previous) {
      await inspector.waitForFunction((node) => !node.isConnected, previous, { timeout: 3000 });
      await previous.dispose();
    }
    previous = await output.elementHandle({ timeout: 3000 });
    lines = await output.locator('div').allTextContents();
  } while (!lines.some((line) => line.includes('País')) && Date.now() < deadline);
  await previous.dispose();
  return lines;
}

export async function inspectSelectAccessibility(
  page: Page,
  iframe: FrameLocator,
  css: string,
): Promise<SelectAccessibilityInspection | null> {
  if (process.platform !== 'linux' && process.platform !== 'darwin') return null;
  const format = process.platform === 'linux' ? 'linux' : 'mac';
  const tester = await testerFrame(iframe);

  // The formatter starts at a tab's root. Mount the real built Select as the
  // top-level tester so focus, the native popover, and its committed value all
  // belong to the same live document that Chromium inspects.
  const markup = `<!doctype html>
    <html lang="es"><meta charset="utf-8"><style>${css}</style>
    <ki-select label="País"><ki-option value="all" lang="en" dir="ltr">All countries</ki-option></ki-select>
    <script type="module">
      import { defineCustomElement as defineOption } from '/dist/components/ki-option.js';
      import { defineCustomElement as defineSelect } from '/dist/components/ki-select.js';
      defineOption();
      defineSelect();
    </script></html>`;

  const context = page.context();
  const pageSession = await context.newCDPSession(page);
  const { targetInfo } = await pageSession
    .send('Target.getTargetInfo')
    .finally(() => pageSession.detach());
  const browserSession = await context.browser()?.newBrowserCDPSession();
  if (!browserSession) throw new Error('Chromium has no browser CDP session');
  const newBackgroundPage = async (): Promise<Page> => {
    const [opened] = await Promise.all([
      context.waitForEvent('page', { timeout: 3000 }),
      browserSession.send('Target.createTarget', {
        url: 'about:blank',
        background: true,
        ...(targetInfo.browserContextId ? { browserContextId: targetInfo.browserContextId } : {}),
      }),
    ]);
    return opened;
  };

  let probe: Page | undefined;
  let inspector: Page | undefined;
  try {
    probe = await newBackgroundPage();
    const url = new URL(`/__kimen-select-ax/${randomUUID()}`, tester.url()).href;
    await probe.route(
      url,
      (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: markup }),
      { times: 1 },
    );
    await probe.goto(url);
    inspector = await newBackgroundPage();
    await inspector.goto('chrome://accessibility/');
    const inspectorPage = inspector;
    await probe.bringToFront();
    const trigger = probe.locator('[part="trigger"]');
    const capture = async (): Promise<SelectAccessibilityTree> => {
      const blink = await dumpTree(inspectorPage, url, 'blink');
      const platform = await dumpTree(inspectorPage, url, format);
      const focused = await trigger.evaluate(
        (control) => control.matches(':focus') && control.ownerDocument.hasFocus(),
      );
      return { blink, platform, focused };
    };
    await trigger.focus({ timeout: 3000 });
    await trigger.press('ArrowDown');
    const row = probe.getByRole('option', { name: 'All countries', exact: true });
    await row.waitFor({ state: 'visible', timeout: 3000 });
    await row.evaluate((option) => {
      const control = option.getRootNode() as ShadowRoot;
      if (
        control.querySelector('[part="trigger"]')?.getAttribute('aria-activedescendant') !==
        option.id
      ) {
        throw new Error('the platform option is not the active Select descendant');
      }
    });
    const open = await capture();

    await row.evaluate((option) => option.removeAttribute('lang'));
    const inheritedOption = await capture();
    await row.evaluate((option) => option.setAttribute('lang', 'en'));

    await trigger.press('Enter');
    await probe.waitForFunction(
      () => {
        const shadow = document.querySelector('ki-select')?.shadowRoot;
        return (
          shadow?.querySelector('[part="value"]')?.textContent === 'All countries' &&
          shadow.querySelector('[part="trigger"]')?.getAttribute('aria-expanded') === 'false'
        );
      },
      undefined,
      { timeout: 3000 },
    );
    const committed = await capture();

    await probe.locator('[part="value"]').evaluate((value) => value.removeAttribute('lang'));
    const inheritedValue = await capture();
    await probe.evaluate(() => {
      const control = document
        .querySelector('ki-select')
        ?.shadowRoot?.querySelector('[part="trigger"]');
      const value = control?.querySelector('[part="value"]');
      if (!control || !value) throw new Error('missing committed Select text');
      const detached = document.createElement('span');
      detached.lang = 'en';
      detached.textContent = value.textContent;
      document.body.append(detached);
      control.setAttribute('role', 'button');
    });
    const detachedValue = await capture();
    return { format, trees: { open, inheritedOption, committed, inheritedValue, detachedValue } };
  } finally {
    await Promise.all([inspector?.close(), probe?.close(), browserSession.detach()]);
  }
}
