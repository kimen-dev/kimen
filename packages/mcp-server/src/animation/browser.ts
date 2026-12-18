import { constants } from 'node:fs';
import { access, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

import type { Browser, chromium as Chromium, Page } from 'playwright-core';

const origin = 'https://kimen-animation.invalid';
const setup = 'Install Chromium or Google Chrome and set KIMEN_CHROMIUM_PATH to its executable.';
const candidates = {
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ],
  linux: ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'],
};

async function executable(path: string): Promise<boolean> {
  try {
    await access(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export async function launchLocalBrowser(signal?: AbortSignal, custom = false): Promise<Browser> {
  signal?.throwIfAborted();
  let chromium: typeof Chromium;
  try {
    ({ chromium } = await import('playwright-core'));
  } catch {
    throw new Error(
      `Install playwright-core@1.65.2 alongside @kimen/mcp-server (npm install playwright-core@1.65.2). ${setup}`,
    );
  }
  const configured = process.env['KIMEN_CHROMIUM_PATH'];
  const names = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'];
  const paths = configured
    ? [resolve(configured)]
    : [
        ...(process.platform === 'darwin'
          ? [...candidates.darwin, ...candidates.darwin.map((path) => join(homedir(), path))]
          : process.platform === 'linux'
            ? candidates.linux
            : [
                process.env['PROGRAMFILES'],
                process.env['PROGRAMFILES(X86)'],
                process.env['LOCALAPPDATA'],
              ].flatMap((base) =>
                base ? [join(base, 'Google', 'Chrome', 'Application', 'chrome.exe')] : [],
              )),
        ...(process.env['PATH'] ?? '')
          .split(delimiter)
          .filter(Boolean)
          .flatMap((dir) => names.map((name) => join(dir, name))),
        chromium.executablePath(),
      ];
  const checked = [...new Set(paths)];
  const failures: string[] = [];
  for (const path of checked) {
    signal?.throwIfAborted();
    if (!(await executable(path))) continue;
    try {
      return await chromium.launch({
        executablePath: path,
        headless: true,
        chromiumSandbox: true,
        timeout: 8000,
        args: [
          ...(custom ? ['--js-flags=--max-old-space-size=64 --max-semi-space-size=4'] : []),
          '--disable-background-networking',
          '--disable-component-update',
          '--no-pings',
          '--host-resolver-rules=MAP * ~NOTFOUND',
          '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
        ],
      });
    } catch (error) {
      const firstLine = (error instanceof Error ? error.message : String(error)).split('\n')[0];
      failures.push(`${path} (${firstLine ?? 'launch failed'})`);
    }
  }
  const found = failures.length
    ? `Found but could not launch ${failures.join(', ')}.`
    : configured
      ? `No executable Chromium or Chrome at ${checked[0] ?? configured}.`
      : 'No executable Chromium or Chrome found in the standard install locations, PATH or the Playwright cache.';
  const linuxSandboxHelp =
    process.platform === 'linux' && failures.length > 0
      ? ' On Linux, OS policy may block the browser sandbox. On Ubuntu, if AppArmor restricts unprivileged user namespaces, use a browser installation with sandbox support or ask your administrator to allow user namespaces in an AppArmor profile for this Chromium executable.'
      : '';
  throw new Error(
    `${found} ${setup} The executable must support headless mode with its browser sandbox enabled.${linuxSandboxHelp}`,
  );
}

interface PageOptions {
  readonly width: number;
  readonly height: number;
  readonly theme: 'onmars' | 'material3';
  readonly scheme: 'light' | 'dark';
  readonly customSource?: string;
}

interface IsolatedPage {
  readonly page: Page;
  readonly blocked: ReadonlySet<string>;
  readonly worker: string;
}

export async function isolatedPage(
  browser: Browser,
  options: PageOptions,
  assetsBase: string | URL = import.meta.url,
): Promise<IsolatedPage> {
  const { width, height, theme, scheme, customSource } = options;
  const custom = customSource !== undefined;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: scheme,
    serviceWorkers: 'block',
    offline: true,
    acceptDownloads: false,
  });
  const blocked = new Set<string>();
  const runtime = custom ? 'custom.js' : 'render.js';
  const pageUrl = `${origin}/`;
  const site = (file: string) => new URL(file, pageUrl).href;
  const csp = [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    `script-src ${site(runtime)}`,
    `style-src 'unsafe-inline' ${site('styles/')}`,
    `font-src ${site('fonts/')}`,
    ...(custom ? [`worker-src ${site('custom-worker.js')}`] : []),
  ].join('; ');
  const document = `<!doctype html><html lang="en" data-ki-theme="${theme}" data-ki-color-scheme="${scheme}"><meta charset="utf-8"><link rel="stylesheet" href="/styles/tokens.css">${theme === 'material3' ? '<link rel="stylesheet" href="/styles/material3.css">' : ''}<link rel="stylesheet" href="/styles/fonts.css"><style>html,body{margin:0;overflow:hidden;background:var(--ki-scene-surface)}body{font-family:var(--ki-scene-font-body)}::part(stage){box-sizing:border-box}</style><script type="module" src="/${runtime}"></script><body></body></html>`;

  const assets = new Map([
    [site(runtime), [runtime, 'text/javascript'] as const],
    [site('styles/tokens.css'), ['styles/tokens.css', 'text/css'] as const],
    [site('styles/material3.css'), ['styles/material3.css', 'text/css'] as const],
    [site('styles/fonts.css'), [`styles/${theme}-fonts.css`, 'text/css'] as const],
    [
      site('fonts/InstrumentSansVariable.woff2'),
      ['fonts/InstrumentSansVariable.woff2', 'font/woff2'] as const,
    ],
    [site('fonts/NewsreaderOnmars.woff2'), ['fonts/NewsreaderOnmars.woff2', 'font/woff2'] as const],
  ]);
  const workerUrl = site('custom-worker.js');
  const workerCsp = `default-src 'none'; script-src ${site('candidate.js')}; connect-src 'none'; worker-src 'none'`;
  let documentServed = false;
  let candidateServed = false;
  // No route continues to the real network. Scripts and fonts come from this package.
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = request.url();
    if (request.method() === 'GET') {
      if (url === pageUrl && request.isNavigationRequest() && !documentServed) {
        documentServed = true;
        await route.fulfill({
          contentType: 'text/html',
          headers: { 'content-security-policy': csp },
          body: document,
        });
        return;
      }
      const headers = { 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' };
      if (url === site('favicon.ico') && !request.isNavigationRequest()) {
        await route.fulfill({ status: 204 });
        return;
      }
      if (custom && url === workerUrl) {
        const body = await readFile(new URL('custom-worker.js', assetsBase));
        await route.fulfill({
          contentType: 'text/javascript',
          headers: { ...headers, 'content-security-policy': workerCsp },
          body,
        });
        return;
      }
      if (custom && url === site('candidate.js') && !candidateServed) {
        candidateServed = true;
        await route.fulfill({
          contentType: 'text/javascript',
          headers,
          body: customSource,
        });
        return;
      }
      const asset = assets.get(url);
      if (asset && !request.isNavigationRequest()) {
        const [file, contentType] = asset;
        const body = await readFile(new URL(file, assetsBase));
        await route.fulfill({ contentType, headers, body });
        return;
      }
    }
    blocked.add('External resource access was blocked.');
    await route.abort('blockedbyclient');
  });
  await context.routeWebSocket('**/*', async (socket) => {
    blocked.add('External WebSocket access was blocked.');
    await socket.close();
  });
  const page = await context.newPage();
  await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 12_000 });
  return { page, blocked, worker: workerUrl };
}

export async function capture(
  page: Page,
  options: { readonly omitBackground?: boolean } = {},
): Promise<Buffer> {
  return page.screenshot({ type: 'png', timeout: 10_000, ...options });
}
