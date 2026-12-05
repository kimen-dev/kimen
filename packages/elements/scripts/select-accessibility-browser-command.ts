import { randomUUID } from 'node:crypto';
import type { Frame, FrameLocator, Page } from 'playwright';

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
): Promise<{
  blink: string[];
  platform: string[];
  format: 'linux' | 'mac';
} | null> {
  if (process.platform !== 'linux' && process.platform !== 'darwin') return null;
  const format = process.platform === 'linux' ? 'linux' : 'mac';
  const tester = await testerFrame(iframe);

  // chrome://accessibility dumps the root WebContents. Its Blink formatter
  // stops at the iframe's childTreeId. Give that formatter the rendered
  // tester content as the root, with the original shadow and light DOM,
  // stylesheet rules, and language. This also keeps the negative control's
  // removed language attribute from being re-rendered by the component.
  const { markup, expanded } = await tester.locator('ki-select').evaluate((select) => {
    const source = select.ownerDocument;
    const root = select.shadowRoot;
    if (!root) throw new Error('missing Select shadow root');
    const detached = source.implementation.createHTMLDocument();
    const shadow = detached.createElement('template');
    shadow.setAttribute('shadowrootmode', 'open');
    shadow.innerHTML = root.innerHTML;
    for (const sheet of root.adoptedStyleSheets) {
      const style = detached.createElement('style');
      style.textContent = Array.from(sheet.cssRules, ({ cssText }) => cssText).join('\n');
      shadow.content.prepend(style);
    }
    const host = detached.importNode(select, true);
    host.prepend(shadow);
    const html = detached.importNode(source.documentElement, false);
    const head = detached.createElement('head');
    const body = detached.createElement('body');
    for (const style of source.querySelectorAll('style'))
      head.append(detached.importNode(style, true));
    body.append(host);
    html.append(head, body);
    return {
      markup: `<!doctype html>${html.outerHTML}`,
      expanded: root.querySelector('[part="listbox"]')?.matches(':popover-open') === true,
    };
  });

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
    if (expanded) {
      await probe.locator('[part="listbox"]').evaluate((popup: HTMLElement) => popup.showPopover());
    }
    inspector = await newBackgroundPage();
    await inspector.goto('chrome://accessibility/');
    const blink = await dumpTree(inspector, url, 'blink');
    const platform = await dumpTree(inspector, url, format);
    return { blink, platform, format };
  } finally {
    await Promise.all([inspector?.close(), probe?.close(), browserSession.detach()]);
  }
}
