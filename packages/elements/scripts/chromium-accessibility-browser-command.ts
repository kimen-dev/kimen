import { randomUUID } from 'node:crypto';
import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { Frame, Page } from 'playwright';

const FIXTURE_TITLE = 'Kimen Select accessibility fixture';

async function backgroundPage(page: Page): Promise<Page> {
  const context = page.context();
  const pageSession = await context.newCDPSession(page);
  const { targetInfo } = await pageSession
    .send('Target.getTargetInfo')
    .finally(() => pageSession.detach());
  const browserSession = await context.browser()?.newBrowserCDPSession();
  if (!browserSession) throw new Error('Chromium has no browser CDP session');
  const [created] = await Promise.all([
    context.waitForEvent('page'),
    browserSession.send('Target.createTarget', {
      url: 'about:blank',
      background: true,
      ...(targetInfo.browserContextId ? { browserContextId: targetInfo.browserContextId } : {}),
    }),
  ]).finally(() => browserSession.detach());
  return created;
}

async function captureSelect(frame: Frame) {
  return frame.evaluate(() => {
    const main = document.querySelector('main');
    const select = main?.querySelector('ki-select');
    const root = select?.shadowRoot;
    if (!main || !root) throw new Error('The tester frame has no rendered Select');
    return {
      markup: main.getHTML({ shadowRoots: [root] }),
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      css: [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n'),
      shadowCss: root.adoptedStyleSheets
        .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
        .join('\n'),
      open: root.querySelector('[part="listbox"]')?.matches(':popover-open') ?? false,
      triggerFocused: root.activeElement?.matches('[part="trigger"]') ?? false,
    };
  });
}

async function loadSelect(
  target: Page,
  url: URL,
  select: Awaited<ReturnType<typeof captureSelect>>,
) {
  await target.route(url.href, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>${FIXTURE_TITLE}</title>`,
    }),
  );
  await target.goto(url.href);
  await target.addStyleTag({ content: select.css });
  await target.evaluate(({ markup, lang, dir, shadowCss, open, triggerFocused }) => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    // This HTML comes from the test's own rendered DOM. Parsing the
    // declarative shadow root preserves the actual roles and language mirrors.
    document.body.setHTMLUnsafe(markup);
    const root = document.querySelector('ki-select')?.shadowRoot;
    const popup = root?.querySelector<HTMLElement>('[part="listbox"]');
    const trigger = root?.querySelector<HTMLButtonElement>('[part="trigger"]');
    if (!root || !popup || !trigger)
      throw new Error('The inspector target has no Select shadow tree');
    if (shadowCss) {
      const style = document.createElement('style');
      style.textContent = shadowCss;
      root.append(style);
    }
    // Focus and top-layer membership are browser state and are not serialized.
    if (open) popup.showPopover();
    if (triggerFocused) trigger.focus({ preventScroll: true });
  }, select);
}

async function readAccessibilityTree(inspector: Page, target: Page, format: 'blink' | 'linux') {
  const api = inspector.locator('#apiType');
  if ((await api.inputValue()) !== format) {
    await Promise.all([inspector.waitForNavigation(), api.selectOption(format)]);
  }
  await inspector.locator('#filter-allow').fill('*');
  // The inspector caps displayed URLs at 100 characters.
  const url = target.url();
  const displayUrl = url.length > 100 ? `${url.slice(0, 100)}…` : url;
  const row = inspector.locator('#pages .row').filter({
    has: inspector.getByText(displayUrl, { exact: true }),
  });
  const refresh = row.locator('button[id$="-showOrRefreshTree"]');
  const output = row.locator('pre[id$="-tree"]');
  const showTree = () =>
    refresh.evaluate((button: HTMLButtonElement) => button.click(), undefined, {
      timeout: 3000,
    });
  // The first request enables complete accessibility mode for this target.
  await showTree();
  const first = await output.elementHandle({ timeout: 3000 });
  const session = await target.context().newCDPSession(target);
  try {
    // Flush the target renderer's updates before asking for the native tree.
    await session.send('Accessibility.getFullAXTree');
    await showTree();
    await inspector.waitForFunction((node) => !node.isConnected, first, { timeout: 3000 });
    const lines = await output.locator('div').allTextContents();
    if (!lines.some((line) => line.includes(FIXTURE_TITLE))) {
      throw new Error(`Chromium's ${format} dump did not contain the Select document`);
    }
    return lines;
  } finally {
    await session.detach();
  }
}

export const inspectSelectAccessibility = defineBrowserCommand(async ({ page, frame }) => {
  if (
    page.context().browser()?.browserType().name() !== 'chromium' ||
    process.platform !== 'linux'
  ) {
    throw new Error('The Linux accessibility inspector requires Chromium on Linux');
  }
  const tester = await frame();
  const select = await captureSelect(tester);
  const target = await backgroundPage(page);
  try {
    // chrome://accessibility dumps the tab's main frame. Give the Select
    // document its own target and leave the live tester's focus untouched.
    const url = new URL(`/__kimen_select_atk__/${randomUUID()}`, tester.url());
    await loadSelect(target, url, select);
    const inspector = await backgroundPage(page);
    try {
      await inspector.goto('chrome://accessibility/');
      return {
        blink: await readAccessibilityTree(inspector, target, 'blink'),
        linux: await readAccessibilityTree(inspector, target, 'linux'),
      };
    } finally {
      await inspector.close();
    }
  } finally {
    await target.close();
  }
});
