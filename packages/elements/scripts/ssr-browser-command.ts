import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { BrowserContextOptions, Page } from 'playwright';
import type { Plugin } from 'vitest/config';

import { declarativeShadowWrites, trackDeclarativeShadowWrites } from './ssr-dsd-write-probe.mjs';
import { SSR_WORKSPACE_ROOT, badgeInputHash, readBadgeArtifact } from './ssr-fixture-inputs.ts';
import {
  SENTINEL_INERT,
  SSR_ARTIFACT,
  SSR_SCRIPT_PATH,
  type FormFixture,
  type SsrMode,
} from './ssr-fixtures.ts';

export async function withIsolatedPage<T>(
  page: Page,
  options: BrowserContextOptions,
  run: (fixturePage: Page) => Promise<T>,
): Promise<T> {
  const browser = page.context().browser();
  if (browser === null) throw new Error('Expected a Playwright browser');
  const context = await browser.newContext(options);
  try {
    return await run(await context.newPage());
  } finally {
    await context.close();
  }
}

function loadSsrAssets(workspace: string) {
  const tokenCss = join(workspace, 'packages/tokens/dist/css');
  let serialized: string;
  try {
    serialized = readFileSync(join(workspace, SSR_ARTIFACT), 'utf8');
  } catch (error) {
    throw new Error('Prepare the built SSR fixtures with ssr-probe.mjs --prepare-browser', {
      cause: error,
    });
  }
  const artifact = readBadgeArtifact(serialized, badgeInputHash(workspace));
  const prepared = JSON.parse(serialized) as {
    shadowAssets?: Record<string, string>;
    fixtures?: Record<string, { html: string; script: string; sheets: string[] }>;
  };
  const assets = new Map<string, { body: string; mime: string }>();
  const fixtures = prepared.fixtures ?? { badge: { ...artifact, sheets: ['core', 'ki-badge'] } };
  for (const [name, fixture] of Object.entries(fixtures)) {
    const path = `/__kimen_ssr__/${name}`;
    assets.set(path, { body: fixture.html, mime: 'text/html' });
    assets.set(name === 'badge' ? SSR_SCRIPT_PATH : `${path}.js`, {
      body: fixture.script,
      mime: 'text/javascript',
    });
    for (const sheet of fixture.sheets) {
      const file = `${sheet}.css`;
      const url = `/__kimen_ssr__/tokens/${file}`;
      if (!assets.has(url)) {
        const directory =
          sheet === 'anchor-button' ? join(workspace, 'packages/tokens/css') : tokenCss;
        assets.set(url, { body: readFileSync(join(directory, file), 'utf8'), mime: 'text/css' });
      }
    }
  }

  for (const [path, body] of Object.entries(prepared.shadowAssets ?? {})) {
    assets.set(path, { body, mime: 'text/css' });
  }

  return assets;
}

export function ssrFixturePlugin(workspace = SSR_WORKSPACE_ROOT): Plugin {
  return {
    name: 'kimen-ssr-fixtures',
    configureServer(server) {
      const assets = loadSsrAssets(workspace);
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?', 1)[0] ?? '';
        const asset = assets.get(path);
        if (!asset) return next();
        response.setHeader(
          'Cache-Control',
          path.startsWith('/__kimen_ssr__/shadow/')
            ? 'public, max-age=31536000, immutable'
            : 'no-store',
        );
        response.setHeader('Content-Type', `${asset.mime}; charset=utf-8`);
        response.end(asset.body);
      });
    },
  };
}

async function badgeAppearance(page: Page) {
  return page.locator('ki-badge [part="badge"]').evaluate((part) => {
    const { display, backgroundColor, color, fontSize, blockSize } = getComputedStyle(part);
    return { display, backgroundColor, color, fontSize, blockSize };
  });
}

async function checkBadge(page: Page) {
  const part = page.locator('ki-badge [part="badge"]');
  await part.waitFor({ state: 'visible' });
  const appearance = await badgeAppearance(page);
  const accessibility = await page.locator('main').ariaSnapshot();
  return { appearance, accessibleText: accessibility.includes('Ready') };
}

async function waitForBadgeUpgrade(page: Page) {
  await page.waitForFunction(() => {
    const badge = document.querySelector('ki-badge');
    return customElements.get('ki-badge') !== undefined && badge?.hasAttribute('s-id') === false;
  });
}

interface BadgeFixtureWindow extends Window {
  __kimenSsrBadgeNodes?: { host: Element | null; part: Element | null };
}

async function assertBadgeInert(page: Page, stage: string) {
  const state = await page.evaluate(() => ({
    sentinel: document.getElementById('script-sentinel')?.textContent,
    registered: customElements.get('ki-badge') !== undefined,
    hasHydrationId: document.querySelector('ki-badge')?.hasAttribute('s-id'),
  }));
  if (state.sentinel !== SENTINEL_INERT || state.registered || !state.hasHydrationId) {
    throw new Error(`The sentinel or badge registration changed ${stage}`);
  }
}

interface FixturePage {
  fixture: Page;
  url: URL;
  errors: string[];
  release: () => void;
}

async function withSsrFixture<T>(
  page: Page,
  mode: SsrMode,
  name: string,
  run: (context: FixturePage) => Promise<T>,
): Promise<T> {
  const url = new URL(`/__kimen_ssr__/${name}`, page.url());
  const scriptUrl = name === 'badge' ? new URL(SSR_SCRIPT_PATH, url).href : `${url.href}.js`;
  return withIsolatedPage(
    page,
    { javaScriptEnabled: mode !== 'disabled', colorScheme: 'light', reducedMotion: 'reduce' },
    async (fixture) => {
      const errors: string[] = [];
      fixture.on('pageerror', (error) => errors.push(error.message));
      fixture.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text());
      });
      if (name === 'badge' && mode !== 'disabled') {
        await fixture.addInitScript(trackDeclarativeShadowWrites);
      }
      let finishScriptGate: ((load: boolean) => void) | undefined;
      if (mode === 'delayed') {
        const loadScript = new Promise<boolean>((resolve) => {
          finishScriptGate = resolve;
        });
        await fixture.route(scriptUrl, async (route) => {
          if (await loadScript) await route.continue();
          else await route.abort();
        });
      }
      try {
        const response = await fixture.goto(url.href, {
          waitUntil: mode === 'delayed' ? 'commit' : 'load',
        });
        if (!response?.ok()) throw new Error(`SSR fixture returned HTTP ${response?.status()}`);
        if (mode === 'delayed') {
          await fixture.waitForFunction(
            () =>
              document.readyState !== 'loading' &&
              Array.from(
                document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
              ).every((link) => link.sheet !== null),
            undefined,
            { polling: 25, timeout: 5000 },
          );
        }
        const result = await run({ fixture, url, errors, release: () => finishScriptGate?.(true) });
        const shadowWarning = errors.find((message) =>
          message.includes('declarative shadowrootmode'),
        );
        if (shadowWarning) throw new Error(`${name} (${mode}): ${shadowWarning}`);
        return result;
      } finally {
        finishScriptGate?.(false);
      }
    },
  );
}

export const ssrEarlyNativeControls = defineBrowserCommand(async ({ page }) =>
  withSsrFixture(page, 'delayed', 'early-native-controls', async ({ fixture, errors, release }) => {
    const checkbox = fixture.locator('ki-checkbox input');
    const toggle = fixture.locator('ki-switch input');
    const input = fixture.locator('ki-input input');
    const radio = fixture.locator('ki-radio[value="eu"] input');
    const select = fixture.locator('ki-select select');
    await checkbox.check();
    await toggle.uncheck();
    await input.fill('Early edit');
    await input.evaluate((field: HTMLInputElement) => field.setSelectionRange(1, 5));
    await radio.check();
    await select.selectOption('two');
    await checkbox.focus();
    const fields = [checkbox, toggle, input, radio, select];
    const original = await Promise.all(fields.map((field) => field.elementHandle()));
    const form = fixture.locator('#native-edits');
    const values = () => form.evaluate((node: HTMLFormElement) => Array.from(new FormData(node)));
    const before = await values();
    release();
    await waitForUpgrade(fixture, [
      'ki-checkbox',
      'ki-switch',
      'ki-input',
      'ki-radio-group',
      'ki-select',
    ]);
    await fixture.locator('ki-select [part="trigger"]').waitFor({ state: 'visible' });
    await fixture.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const same = await Promise.all(
      fields.map((field, index) =>
        field.evaluate((node, previous) => node === previous, original[index]),
      ),
    );
    const focused = await checkbox.evaluate((node) => node.matches(':focus'));
    const selection = await input.evaluate((node: HTMLInputElement) => [
      node.selectionStart,
      node.selectionEnd,
    ]);
    const checked = await Promise.all([
      checkbox.isChecked(),
      toggle.isChecked(),
      radio.isChecked(),
    ]);
    const after = await values();
    await form.evaluate((node: HTMLFormElement) => node.reset());
    await fixture.waitForFunction(() => {
      const form = document.querySelector<HTMLFormElement>('#native-edits');
      return form && new FormData(form).get('choice') === 'one';
    });
    return { before, after, reset: await values(), same, focused, selection, checked, errors };
  }),
);

export const ssrRatingUpgrade = defineBrowserCommand(async ({ page }, name: string) =>
  withSsrFixture(page, 'delayed', name, async ({ fixture, errors, release }) => {
    const form = fixture.locator('form');
    const picked = fixture.getByRole('radio', { name: '3 stars', exact: true });
    const original = await picked.elementHandle();
    await picked.check();
    release();
    await waitForUpgrade(fixture, ['ki-rating']);
    await fixture.waitForFunction(() => {
      const form = document.querySelector('form');
      return form && new FormData(form).has('score');
    });
    const same = await picked.evaluate((radio, previous) => radio === previous, original);
    const checked = await picked.isChecked();
    const submitted = await form.evaluate((node: HTMLFormElement) =>
      new FormData(node).get('score'),
    );
    await form.evaluate((node: HTMLFormElement) => node.reset());
    await fixture.waitForFunction(() => {
      const form = document.querySelector('form');
      const restored = form?.querySelector('ki-rating')?.shadowRoot?.querySelector('input:checked');
      return (
        form && restored?.getAttribute('value') === '2' && new FormData(form).get('score') === '2'
      );
    });
    const reset = await form.evaluate((node: HTMLFormElement) => new FormData(node).get('score'));
    return { same, checked, submitted, reset, errors };
  }),
);

export const ssrAlertDismiss = defineBrowserCommand(async ({ page }) =>
  withSsrFixture(page, 'delayed', 'alert-dismiss', async ({ fixture, errors, release }) => {
    const dismiss = fixture.locator('ki-alert [part="dismiss"]');
    await dismiss.waitFor({ state: 'attached' });
    await fixture.locator('#before').focus();
    await fixture.keyboard.press('Tab');
    const skipped = await fixture
      .locator('#after')
      .evaluate((link) => link === document.activeElement);
    const original = await dismiss.elementHandle();
    release();
    await waitForUpgrade(fixture, ['ki-alert']);
    await fixture.locator('#before').focus();
    await fixture.keyboard.press('Tab');
    const focused = await dismiss.evaluate(
      (button, previous) => button === previous && button.matches(':focus'),
      original,
    );
    await fixture.keyboard.press('Enter');
    await dismiss.waitFor({ state: 'detached' });
    return { skipped, focused, errors };
  }),
);

export const ssrBadgePilot = defineBrowserCommand(async ({ page }, mode: SsrMode) =>
  withSsrFixture(page, mode, 'badge', async ({ fixture, url, errors, release }) => {
    const host = fixture.locator('ki-badge');
    const part = fixture.locator('ki-badge [part="badge"]');
    const sentinel = fixture.locator('#script-sentinel');
    const before = mode === 'normal' ? undefined : await checkBadge(fixture);
    const original =
      mode === 'normal'
        ? undefined
        : {
            host: await host.elementHandle(),
            part: await part.elementHandle(),
          };

    if (mode !== 'normal') await assertBadgeInert(fixture, 'before interaction');
    if (mode === 'delayed') {
      await fixture.getByRole('link', { name: 'Read details' }).click();
      // The held module keeps the load event pending after a same-document navigation.
      await fixture.waitForURL(`${url.href}#details`, { waitUntil: 'commit' });
      await assertBadgeInert(fixture, 'after the native action');
      release();
    }

    if (mode !== 'disabled') await waitForBadgeUpgrade(fixture);

    const previous = fixture.getByRole('button', { name: 'Previous control' });
    const next = fixture.getByRole('button', { name: 'Next control' });
    await previous.focus();
    await fixture.keyboard.press('Tab');

    const identity =
      original === undefined
        ? await fixture.evaluate(() => {
            const initial = (window as BadgeFixtureWindow).__kimenSsrBadgeNodes;
            const host = document.querySelector('ki-badge');
            const part = host?.shadowRoot?.querySelector('[part="badge"]');
            return {
              sameHost: host !== null && host === initial?.host,
              samePart: part != null && part === initial?.part,
            };
          })
        : {
            sameHost: await host.evaluate((node, previous) => node === previous, original.host),
            samePart: await part.evaluate((node, previous) => node === previous, original.part),
          };
    const after = await checkBadge(fixture);
    return {
      ...after,
      ...identity,
      sentinel: await sentinel.textContent(),
      skippedBadgeOnTab: await next.evaluate((button) => document.activeElement === button),
      declarativeShadowWrites:
        mode === 'disabled' ? [] : await fixture.evaluate(declarativeShadowWrites),
      ...(mode === 'delayed'
        ? {
            destination: new URL(fixture.url()).hash,
            sameAppearance: isDeepStrictEqual(before?.appearance, after.appearance),
          }
        : {}),
      errors,
    };
  }),
);

async function waitForUpgrade(page: Page, tags: string[]) {
  await page.waitForFunction(
    (names) =>
      names.every(
        (tag) =>
          customElements.get(tag) !== undefined &&
          document.querySelector(tag) !== null &&
          !document.querySelector(`${tag}[s-id]`),
      ),
    tags,
  );
}

export const ssrForm = defineBrowserCommand(
  async ({ page }, mode: SsrMode, contract: FormFixture) =>
    withSsrFixture(page, mode, contract.name, async ({ fixture, errors, release }) => {
      const text = fixture.locator(contract.text);
      const check = fixture.locator(contract.check);
      if (mode === 'normal') await fixture.locator(contract.ready).waitFor({ state: 'attached' });
      const originalNested = contract.nested
        ? await fixture.locator(contract.nested).elementHandle()
        : null;
      const originalField = await text.elementHandle();
      const originalCheck = await check.elementHandle();
      await check.click();
      await text.fill('Early edit');
      await text.evaluate((field: HTMLInputElement) => field.setSelectionRange(1, 5));
      const inert = await fixture.locator('#script-sentinel').textContent();
      if (mode === 'delayed') {
        if (inert !== SENTINEL_INERT)
          throw new Error('Enhancement ran before the native field edits');
        if (!(await text.evaluate((field) => document.activeElement === field)))
          throw new Error('The edited native field lost focus before registration');
        release();
        await fixture.locator(contract.ready).waitFor({ state: 'attached' });
      }
      let sameNested = true;
      if (contract.nested && mode !== 'disabled') {
        const nested = fixture.locator(contract.nested);
        await nested.and(fixture.locator(':not([s-id])')).waitFor({ state: 'attached' });
        sameNested = await nested.evaluate(
          (node, original) => node === original && !node.hasAttribute('s-id'),
          originalNested,
        );
      }
      const field = await text.evaluate(
        (node: HTMLInputElement, original) => ({
          sameNode: node === original,
          focused: document.activeElement === node,
          value: node.value,
          selection: [node.selectionStart, node.selectionEnd],
        }),
        originalField,
      );
      const checkbox = await check.evaluate(
        (node: HTMLInputElement, original) => ({
          sameNode: node === original,
          checked: node.checked,
        }),
        originalCheck,
      );
      const values = await fixture
        .locator(contract.form)
        .evaluate((form: HTMLFormElement) => Array.from(new FormData(form).entries()));
      return { field, checkbox, values, inert, errors, sameNested };
    }),
);

export const ssrNativeSubmit = defineBrowserCommand(async ({ page }) =>
  withSsrFixture(page, 'disabled', 'form-submit', async ({ fixture, errors }) => {
    const sentinel = await fixture.locator('#script-sentinel').textContent();
    await fixture.getByRole('textbox', { name: 'Topic' }).fill('Early edit');
    await fixture.getByRole('checkbox', { name: 'Updates' }).check();
    const button = fixture.getByRole('button', { name: 'Save preferences' });
    const rounded = await button.evaluate(
      (element) => Number.parseFloat(getComputedStyle(element).borderStartStartRadius) > 0,
    );
    await Promise.all([
      fixture.waitForURL((next) => next.searchParams.has('topic')),
      button.click(),
    ]);
    return { sentinel, rounded, values: [...new URL(fixture.url()).searchParams], errors };
  }),
);

export const ssrBooleans = defineBrowserCommand(async ({ page }, mode: SsrMode) =>
  withSsrFixture(page, mode, 'booleans', async ({ fixture, errors }) => {
    if (mode === 'normal') await waitForUpgrade(fixture, ['ki-input', 'ki-toast']);
    const disabled = await fixture
      .locator('ki-input input')
      .evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).disabled));
    const dismissible = await fixture
      .locator('ki-toast')
      .evaluateAll((hosts) =>
        hosts.map((host) => Boolean(host.shadowRoot?.querySelector('ki-icon-button'))),
      );
    if (mode === 'normal') {
      await fixture
        .locator('#default-on ki-icon-button:not([inert])')
        .waitFor({ state: 'attached' });
    }
    const dismiss = await fixture
      .locator('#default-on ki-icon-button button')
      .evaluate((button: HTMLButtonElement) => {
        button.focus();
        const root = button.getRootNode();
        return {
          name: button.getAttribute('aria-label'),
          focusable: root instanceof ShadowRoot && root.activeElement === button,
        };
      });
    return { disabled, dismissible, dismiss, errors };
  }),
);

export const ssrCssExperiment = defineBrowserCommand(
  async ({ page }, fixtureName: 'inline' | 'linked', mode: 'disabled' | 'normal') =>
    withSsrFixture(page, mode, fixtureName, async ({ fixture, errors }) => {
      const link = fixture.locator('ki-button').first().getByRole('link');
      if (mode === 'normal') await waitForUpgrade(fixture, ['ki-button']);
      const read = async () => {
        // Navigation waits for the authored stylesheets. Read their CSSOM
        // from the automation world even with page scripts disabled.
        return link.evaluate((node) => {
          const root = node.getRootNode() as ShadowRoot;
          const sheets = root.querySelectorAll('link[rel="stylesheet"]');
          const styled = [...document.querySelectorAll('ki-button')].every((host) => {
            const shadow = host.shadowRoot;
            return (
              shadow &&
              [...shadow.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].every(
                (sheet) => sheet.sheet !== null,
              )
            );
          });
          if (!styled) {
            throw new Error('A shadow stylesheet failed to load');
          }
          const style = getComputedStyle(node);
          const navigation = performance.getEntriesByType(
            'navigation',
          )[0] as PerformanceNavigationTiming;
          return {
            appearance: [style.backgroundColor, style.color, style.blockSize],
            inlineStyles: root.querySelectorAll('style').length,
            links: sheets.length,
            parserMs: navigation.domInteractive - navigation.responseEnd,
            shadowRequests: performance
              .getEntriesByType('resource')
              .filter((entry) => entry.name.includes('/__kimen_ssr__/shadow/'))
              .map((entry) => (entry as PerformanceResourceTiming).transferSize),
          };
        });
      };
      const cold = await read();
      await fixture.reload();
      if (mode === 'normal') await waitForUpgrade(fixture, ['ki-button']);
      const warm = await read();
      if (mode === 'disabled') {
        await link.click();
        await fixture.waitForURL(/#details$/u);
      }
      return { cold, warm, errors };
    }),
);

export const ssrTable = defineBrowserCommand(async ({ page }) =>
  withSsrFixture(page, 'disabled', 'settings', async ({ fixture, errors }) => {
    const table = fixture.getByRole('table');
    await table.getByRole('cell', { name: 'Language' }).waitFor({ state: 'visible' });
    return {
      tree: await table.ariaSnapshot(),
      styled: await table.evaluate(
        (node) =>
          getComputedStyle(node).borderSpacing === '0px' &&
          Array.from(document.querySelectorAll('style[data-ki-ssr-table]')).length === 1,
      ),
      sentinel: await fixture.locator('#script-sentinel').textContent(),
      errors,
    };
  }),
);

export const ssrValidation = defineBrowserCommand(async ({ page }, mode: 'disabled' | 'delayed') =>
  withSsrFixture(page, mode, 'validation', async ({ fixture, errors, release }) => {
    const read = async () => {
      const corrections: (string | null)[] = [];
      for (const [id, role, name, correction] of [
        ['topic', 'textbox', 'Topic', 'Correct topic'],
        ['updates', 'checkbox', 'Updates', 'Accept updates'],
        ['regions', 'group', 'Regions', 'Select an option'],
        ['notes', 'textbox', 'Notes', 'Correct the notes'],
        ['enabled', 'switch', 'Enabled', 'Check this setting'],
        ['country', 'combobox', 'Country', 'Choose another country'],
        ['plan', 'radiogroup', 'Plan', 'Change your plan'],
      ] as const) {
        const host = fixture.locator(`#${id}`);
        await host.getByText(correction, { exact: true }).waitFor({ state: 'visible' });
        corrections.push(
          await host.getByRole(role, { name, exact: true }).evaluate((control) => {
            const root = control.getRootNode();
            const description = control.getAttribute('aria-describedby');
            return control.getAttribute('aria-invalid') === 'true' &&
              root instanceof ShadowRoot &&
              description
              ? (root.getElementById(description)?.textContent?.trim() ?? null)
              : null;
          }),
        );
      }
      const border = (selector: string) =>
        fixture.locator(selector).evaluate((node) => getComputedStyle(node).borderColor);
      const ring = (selector: string) =>
        fixture.locator(selector).evaluate((node) => getComputedStyle(node, '::before').boxShadow);
      const variantPaint = [];
      for (const tag of ['ki-input', 'ki-textarea']) {
        for (const appearance of ['filled', 'outlined']) {
          const id = `${tag}-${appearance}`;
          const bottomBorder = (state: string) =>
            fixture
              .locator(`#${id}-${state} [part="field"]`)
              .evaluate((node) => getComputedStyle(node).borderBlockEndColor);
          variantPaint.push((await bottomBorder('invalid')) !== (await bottomBorder('valid')));
        }
      }
      const selectIndicator = async (id: string) => {
        const native = fixture.locator(`#${id} .native-fallback-frame`);
        if (await native.isVisible())
          return native.evaluate((node) => getComputedStyle(node).boxShadow);
        return ring(`#${id} [part="trigger"]`);
      };
      const invalidSelectIndicator = await selectIndicator('country');
      return {
        corrections,
        variantPaint,
        inputPaint:
          (await border('#topic [part="field"]')) !== (await border('#valid-topic [part="field"]')),
        checkboxPaint:
          (await border('#updates [part="control"]')) !==
          (await border('#valid-updates [part="control"]')),
        textareaPaint:
          (await border('#notes [part="field"]')) !== (await border('#valid-notes [part="field"]')),
        selectPaint:
          invalidSelectIndicator !== 'none' &&
          invalidSelectIndicator !== (await selectIndicator('valid-country')),
        groupPaint: await fixture
          .locator('#regions')
          .getByRole('group', { name: 'Regions', exact: true })
          .evaluate((group) => {
            const root = group.getRootNode();
            if (!(root instanceof ShadowRoot)) return false;
            const description = group.getAttribute('aria-describedby');
            const error = description ? root.getElementById(description) : null;
            const label = group.querySelector('legend');
            return Boolean(
              error?.matches('[part="error"]') &&
                label &&
                getComputedStyle(error).color !== getComputedStyle(label).color,
            );
          }),
      };
    };
    const first = await read();
    if (mode === 'disabled') return { first, upgraded: null, errors };
    release();
    await waitForUpgrade(fixture, [
      'ki-input',
      'ki-checkbox',
      'ki-checkbox-group',
      'ki-textarea',
      'ki-switch',
      'ki-select',
      'ki-radio-group',
    ]);
    const upgraded = await read();
    return { first, upgraded, errors };
  }),
);

export const ssrTableVariants = defineBrowserCommand(
  async ({ page }, mode: 'disabled' | 'delayed') =>
    withSsrFixture(page, mode, 'tables', async ({ fixture, errors, release }) => {
      const selective = fixture.locator('#selectable');
      const loading = fixture.locator('#loading');
      await selective.getByRole('cell', { name: 'Language' }).waitFor({ state: 'visible' });
      await loading.getByRole('cell', { name: 'Region' }).waitFor({ state: 'visible' });
      const table = loading.getByRole('table');
      const first = {
        busy: await table.getAttribute('aria-busy'),
        spacing: await table.evaluate((node) => getComputedStyle(node).borderSpacing),
        controls: await fixture.locator('ki-table ki-checkbox, .ki-table-placeholder').count(),
      };
      if (mode === 'disabled') return { first, upgraded: false, errors };
      const cancelled = fixture.locator('#cancelled');
      const cancelledTable = cancelled.getByRole('table');
      if ((await cancelledTable.getAttribute('aria-busy')) !== 'true') {
        throw new Error('The delayed table must start busy');
      }
      await cancelled.evaluate((host) => host.removeAttribute('loading'));
      release();
      await selective
        .getByRole('checkbox', { name: 'Select all rows' })
        .waitFor({ state: 'visible' });
      await table.locator('.ki-table-placeholder').waitFor({ state: 'attached' });
      await loading.evaluate((host) => host.removeAttribute('loading'));
      await table.locator('.ki-table-placeholder').waitFor({ state: 'detached' });
      await cancelled.locator('table[aria-busy="false"]').waitFor({ state: 'attached' });
      return {
        first,
        upgraded:
          (await table.getAttribute('aria-busy')) === 'false' &&
          (await cancelledTable.getAttribute('aria-busy')) === 'false',
        errors,
      };
    }),
);

export const ssrOpenDialog = defineBrowserCommand(
  async ({ page }, mode: 'disabled' | 'delayed', name?: string) =>
    withSsrFixture(page, mode, name ?? 'dialog', async ({ fixture, errors, release }) => {
      await fixture.getByRole('heading', { name: 'Confirm' }).waitFor({ state: 'visible' });
      await fixture.getByText('Review changes').waitFor({ state: 'visible' });
      const footerLink = fixture.getByRole('link', { name: 'Help' });
      await footerLink.waitFor({ state: 'visible' });
      if (await fixture.getByRole('dialog').count()) {
        throw new Error('The first response announces a modal');
      }
      if (mode === 'delayed') {
        release();
        await fixture.locator('ki-dialog dialog:modal').waitFor({ state: 'visible' });
        await fixture.locator('[data-ssr-fallback]').waitFor({ state: 'detached' });
        await fixture.getByRole('dialog', { name: 'Confirm' }).waitFor({ state: 'visible' });
        await footerLink.waitFor({ state: 'visible' });
        if (
          !(await footerLink.evaluate((link) => link.assignedSlot?.closest('dialog:modal') != null))
        ) {
          throw new Error('The authored footer is outside the upgraded dialog');
        }
      }
      return errors;
    }),
);

export const ssrVisibleInitialStates = defineBrowserCommand(
  async ({ page }, name: string, shown: string[], hidden: string[]) =>
    withSsrFixture(page, 'disabled', name, async ({ fixture, errors }) => {
      for (const selector of shown) await fixture.locator(selector).waitFor({ state: 'visible' });
      for (const selector of hidden) await fixture.locator(selector).waitFor({ state: 'hidden' });
      return errors;
    }),
);

export const ssrCalendarWeek = defineBrowserCommand(async ({ page }) =>
  withSsrFixture(page, 'delayed', 'calendar-week', async ({ fixture, errors, release }) => {
    const grid = fixture.locator('ki-calendar').getByRole('grid');
    const firstDay = grid.getByRole('gridcell').first();
    const releaseAction = firstDay.getByRole('button', { name: /Release/u });
    const readWeek = async () => ({
      heading: await grid.getByRole('columnheader').first().getAttribute('aria-label'),
      date: await firstDay.getAttribute('data-date'),
      releaseInFirstCell: await releaseAction.isVisible(),
      nextReleaseVisible: await grid.getByRole('button', { name: /Next release/u }).isVisible(),
    });
    const before = await readWeek();
    release();
    await waitForUpgrade(fixture, ['ki-calendar']);
    await fixture
      .locator('ki-calendar[data-visible-range="2026-11-15/2026-11-22"]')
      .waitFor({ state: 'attached' });
    await releaseAction.waitFor({ state: 'visible' });
    return { before, after: await readWeek(), errors };
  }),
);

export const ssrDateInvokers = defineBrowserCommand(async ({ page }, name: string) =>
  withSsrFixture(page, 'delayed', name, async ({ fixture, errors, release }) => {
    const targets = () =>
      fixture.locator('ki-date-picker').evaluateAll((fields) =>
        fields.map((field) => {
          const shadow = field.shadowRoot;
          const trigger = (shadow ?? field).querySelector('button[popovertarget]');
          const target = trigger?.getAttribute('popovertarget');
          const panel = target && (shadow ?? document).getElementById(target);
          return Boolean(
            panel && panel.hasAttribute('popover') && (shadow ?? field).contains(panel),
          );
        }),
      );
    const before = await targets();
    release();
    await waitForUpgrade(fixture, ['ki-date-picker']);
    await fixture
      .locator('ki-date-picker button[popovertarget]')
      .first()
      .waitFor({ state: 'attached' });
    return { before, after: await targets(), errors };
  }),
);

export const ssrExpandedTree = defineBrowserCommand(async ({ page }, name: string) =>
  withSsrFixture(page, 'disabled', name, async ({ fixture, errors }) => {
    const tree = fixture.getByRole('tree', { name: 'Project files' });
    const branch = tree.getByRole('treeitem', { name: 'Project', exact: true });
    const group = tree.getByRole('group');
    // DSD projects light-DOM children into the group. Playwright's role
    // locator searches DOM descendants, so find the named links from the tree.
    const overview = tree.getByRole('link', { name: 'Overview', exact: true });
    const settings = tree.getByRole('link', { name: 'Settings', exact: true });
    await Promise.all(
      [branch, group, overview, settings].map((locator) =>
        locator.waitFor({ state: 'visible', timeout: 5_000 }),
      ),
    );
    const childLinks = await group.evaluate((node) => {
      const slot = node.querySelector<HTMLSlotElement>('slot[name="children"]');
      const items = slot?.assignedElements({ flatten: true }) ?? Array.from(node.children);
      return items.flatMap((item) =>
        Array.from(item.querySelectorAll('a[href]'), (link) => link.getAttribute('href')),
      );
    });
    return {
      expanded: await branch.getAttribute('aria-expanded'),
      ownsGroup: (await branch.getAttribute('aria-owns')) === (await group.getAttribute('id')),
      childLinks,
      errors,
    };
  }),
);

type SelectValidityHost = HTMLElement & { value: string; validity: ValidityState };

export const ssrScopedSelectValidity = defineBrowserCommand(async ({ page }) =>
  withSsrFixture(
    page,
    'delayed',
    'scoped-select-validity',
    async ({ fixture, errors, release }) => {
      const form = fixture.locator('form');
      const before = await form.evaluate((node: HTMLFormElement) => ({
        valid: node.checkValidity(),
        nativeValid: node.querySelector('input')?.validity.valid,
        values: Array.from(new FormData(node)),
      }));
      release();
      await fixture.waitForFunction(() => {
        const node = document.querySelector('form');
        return node && new FormData(node).get('region') === 'eu';
      });
      const after = await form.evaluate((node: HTMLFormElement) => {
        const field = node.querySelector<SelectValidityHost>('ki-select');
        return { form: node.checkValidity(), select: field?.validity.valid };
      });
      await fixture.locator('ki-select').evaluate((field: SelectValidityHost) => {
        field.value = '';
      });
      await fixture.waitForFunction(
        () => document.querySelector<SelectValidityHost>('ki-select')?.validity.valueMissing,
      );
      const cleared = await form.evaluate((node: HTMLFormElement) => node.checkValidity());
      return { before, after, cleared, errors };
    },
  ),
);

export const ssrDisabledCheckboxGroup = defineBrowserCommand(
  async ({ page }, mode: 'disabled' | 'delayed') =>
    withSsrFixture(page, mode, 'disabled-checkbox-group', async ({ fixture, errors, release }) => {
      const options = fixture.getByRole('checkbox');
      const check = async () => {
        const state = await Promise.all(
          (await options.all()).map(async (field) => [
            await field.isDisabled(),
            await field.isChecked(),
          ]),
        );
        if (
          !isDeepStrictEqual(state, [
            [true, true],
            [true, false],
          ])
        ) {
          throw new Error(
            `The disabled group changed its authored selection: ${JSON.stringify(state)}`,
          );
        }
        await fixture.getByRole('button', { name: 'Before' }).focus();
        await fixture.keyboard.press('Tab');
        if (
          !(await fixture
            .getByRole('button', { name: 'After' })
            .evaluate((button) => button === document.activeElement))
        ) {
          throw new Error('A disabled group option intercepted tab traversal');
        }
      };
      await check();
      if (mode === 'delayed') {
        release();
        await waitForUpgrade(fixture, ['ki-checkbox-group', 'ki-checkbox']);
        await check();
      }
      return errors;
    }),
);

export const ssrTranscript = defineBrowserCommand(async ({ page }) =>
  withSsrFixture(page, 'delayed', 'transcript', async ({ fixture, errors, release }) => {
    const status = fixture.getByRole('status');
    await status.getByText('Loading transcript', { exact: true }).waitFor({ state: 'visible' });
    const panel = fixture.locator('ki-transcript [part="panel"]');
    const initialBusy = await panel.getAttribute('aria-busy');
    let requests = 0;
    await fixture.route('**/demo.vtt', async (route) => {
      requests += 1;
      await route.fulfill({
        contentType: 'text/vtt',
        body: 'WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nLoaded cue\n',
      });
    });
    release();
    await fixture.getByText('Loaded cue', { exact: true }).waitFor({ state: 'visible' });
    return { initialBusy, requests, errors };
  }),
);

export const ssrOpenDrawer = defineBrowserCommand(
  async ({ page }, mode: 'disabled' | 'delayed', modal: boolean) =>
    withSsrFixture(
      page,
      mode,
      modal ? 'drawer-modal' : 'drawer-nonmodal',
      async ({ fixture, errors, release }) => {
        const outside = fixture.getByRole('button', { name: 'Outside' });
        await fixture.getByRole('heading', { name: 'Confirm' }).waitFor({ state: 'visible' });
        await fixture.getByText('Drawer content').waitFor({ state: 'visible' });
        await fixture.getByRole('link', { name: 'Help' }).waitFor({ state: 'visible' });
        if ((await fixture.getByRole('dialog').count()) !== Number(!modal)) {
          throw new Error('The first response announces the wrong drawer semantics');
        }
        if (mode === 'delayed') {
          await outside.focus();
          release();
          await fixture
            .locator(modal ? 'ki-drawer dialog:modal' : 'ki-drawer dialog[open]:not(:modal)')
            .waitFor({ state: 'visible' });
          await fixture.locator('ki-drawer [data-ssr-fallback]').waitFor({ state: 'detached' });
          const outsideFocused = await outside.evaluate((node) => document.activeElement === node);
          if (outsideFocused === modal)
            throw new Error('Upgrade used the wrong drawer focus policy');
        }
        return errors;
      },
    ),
);

export const ssrTextarea = defineBrowserCommand(
  async ({ page }, mode: 'disabled' | 'delayed', name: 'textarea' | 'prompt-input') =>
    withSsrFixture(page, mode, name, async ({ fixture, errors, release }) => {
      const host = fixture.locator(`ki-${name}[name="notes"]`);
      const notes = host.getByRole('textbox', { name: 'Notes' });
      const initial = [
        await notes.inputValue(),
        await fixture.getByRole('textbox', { name: 'Whitespace' }).inputValue(),
      ];
      if (mode === 'disabled') return { initial, edited: null, errors };
      const original = await notes.elementHandle();
      await notes.fill('Early edit');
      await notes.evaluate((field: HTMLTextAreaElement) => field.setSelectionRange(1, 5));
      release();
      await fixture.waitForFunction(() =>
        new FormData(document.querySelector('form') ?? undefined).has('notes'),
      );
      const edited = await notes.evaluate(
        (field: HTMLTextAreaElement, before) => ({
          sameNode: field === before,
          focused: (field.getRootNode() as ShadowRoot).activeElement === field,
          value: field.value,
          selection: [field.selectionStart, field.selectionEnd],
          submitted: new FormData(document.querySelector('form') ?? undefined).get('notes'),
        }),
        original,
      );
      return { initial, edited, errors };
    }),
);

export const ssrAnchoredOverlays = defineBrowserCommand(
  async ({ page }, mode: 'disabled' | 'delayed') =>
    withSsrFixture(page, mode, 'anchored-overlays', async ({ fixture, errors, release }) => {
      const item = fixture.getByText('Edit entry', { exact: true });
      const link = fixture.getByRole('link', { name: 'Read entry' });
      await item.waitFor({ state: 'visible' });
      await link.waitFor({ state: 'visible' });
      if (mode === 'delayed') {
        release();
        await fixture.locator('ki-menu [part="popup"]:popover-open').waitFor({ state: 'visible' });
        await fixture
          .locator('ki-popover [part="surface"]:popover-open')
          .waitFor({ state: 'visible' });
        await item.waitFor({ state: 'visible' });
        await link.waitFor({ state: 'visible' });
      }
      return errors;
    }),
);

export const ssrFieldsets = defineBrowserCommand(async ({ page }, mode: 'disabled' | 'delayed') =>
  withSsrFixture(page, mode, 'fieldsets', async ({ fixture, errors, release }) => {
    const read = async () => {
      const current = [];
      for (const id of [
        'disabled-input',
        'disabled-checkbox',
        'nested-input',
        'later-input',
        'legend-input',
        'legend-checkbox',
      ]) {
        const host = fixture.locator(`#${id}`);
        const field = host.locator('input');
        const message = host.locator('[part="error"]');
        current.push({
          disabled: (await field.getAttribute('disabled')) !== null,
          invalid: await field.getAttribute('aria-invalid'),
          correction: (await message.isVisible()) ? await message.textContent() : null,
        });
      }
      return current;
    };
    const first = await read();
    if (mode === 'disabled') return { first, upgraded: null, errors };
    release();
    await waitForUpgrade(fixture, ['ki-input', 'ki-checkbox']);
    return { first, upgraded: await read(), errors };
  }),
);
