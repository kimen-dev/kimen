import type { Locator, Page } from 'playwright';

const fixtureUrl = 'https://native-controls.test/';
async function editForm(page: Page) {
  await page.getByRole('searchbox').fill('atardecer');
  await page.getByRole('textbox').fill('Revisado');
  await page.getByRole('combobox').selectOption('en');
  await page.getByRole('listbox').selectOption(['audio', 'video']);
  await page.locator('label[for="tag-local"]').click();
  await page.locator('label[for="oldest"]').click();
  await page.getByText('Solo disponibles', { exact: true }).click();
  await page.getByText('Lista', { exact: true }).click();
  await page.getByText('Avisos', { exact: true }).click();
}

async function entries(page: Page, withSubmitter = false) {
  return page.locator('form').evaluate((element, useSubmitter) => {
    if (!(element instanceof HTMLFormElement)) throw new TypeError('Expected a form');
    const submitter = useSubmitter ? element.querySelector<HTMLButtonElement>('#export') : null;
    return Array.from(new FormData(element, submitter), ([name, value]) => [name, String(value)]);
  }, withSubmitter);
}

async function readKeyboardPath(page: Page) {
  await page.getByRole('searchbox').focus();
  const stops: { id: string; outlined: boolean }[] = [];
  // The path includes the navigation chip and skips disabled controls.
  for (let index = 0; index < 11; index += 1) {
    if (index > 0) await page.keyboard.press('Tab');
    stops.push(
      await page.locator(':focus').evaluate((control) => {
        const label = control.nextElementSibling;
        const paint =
          control.parentElement?.querySelector('[data-ki-indicator]') ??
          (label?.matches('label[data-ki-chip]') === true ? label : control);
        const style = getComputedStyle(paint);
        return {
          id: control.id || (control instanceof HTMLAnchorElement ? 'link' : ''),
          outlined: style.outlineStyle === 'solid' && Number.parseFloat(style.outlineWidth) > 0,
        };
      }),
    );
  }
  return stops;
}

async function readFilterChip(page: Page, id: string) {
  return page.locator(`label[for="${id}"]`).evaluate((label) => {
    if (!(label instanceof HTMLLabelElement) || !(label.control instanceof HTMLInputElement)) {
      throw new TypeError('Expected a filter chip label');
    }
    const rect = label.getBoundingClientRect();
    const paint = getComputedStyle(label);
    return {
      focused: document.activeElement === label.control,
      outlined: paint.outlineStyle === 'solid' && Number.parseFloat(paint.outlineWidth) > 0,
      inView:
        rect.top >= -1 &&
        rect.left >= -1 &&
        rect.bottom <= window.innerHeight + 1 &&
        rect.right <= window.innerWidth + 1,
      checked: label.control.checked,
    };
  });
}

async function zoomedKeyboardPath(page: Page) {
  await page.locator('#first-chip').focus();
  const checkboxInitiallyInView = (await readFilterChip(page, 'wrapped-chip')).inView;
  await page.keyboard.press('Tab');
  const checkbox = await readFilterChip(page, 'wrapped-chip');
  await page.keyboard.press('Tab');
  const firstRadio = await readFilterChip(page, 'first-radio-chip');
  const radioInitiallyInView = (await readFilterChip(page, 'wrapped-radio-chip')).inView;
  await page.keyboard.press('ArrowDown');
  const radio = await readFilterChip(page, 'wrapped-radio-chip');
  return { checkboxInitiallyInView, checkbox, firstRadio, radioInitiallyInView, radio };
}

async function fieldPaint(field: Locator) {
  return field.evaluate((element) => {
    const paint = getComputedStyle(element);
    return {
      border: paint.borderBlockEndColor,
      borderWidth: Number.parseFloat(paint.borderBlockEndWidth),
      fill: paint.backgroundColor,
    };
  });
}

async function applyContactAutofill(page: Page) {
  const session = await page.context().newCDPSession(page);
  try {
    const { root } = (await session.send('DOM.getDocument')) as { root: { nodeId: number } };
    const { nodeId } = (await session.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: '#saved-name',
    })) as { nodeId: number };
    const { node } = (await session.send('DOM.describeNode', { nodeId })) as {
      node: { backendNodeId: number };
    };
    await session.send('Autofill.trigger', {
      fieldId: node.backendNodeId,
      address: {
        fields: [
          { name: 'NAME_FIRST', value: 'Alex' },
          { name: 'EMAIL_ADDRESS', value: 'alex@example.test' },
          { name: 'ADDRESS_HOME_ZIP', value: '10001' },
          { name: 'ADDRESS_HOME_COUNTRY', value: 'US' },
        ],
      },
    });
  } finally {
    await session.detach();
  }
}

async function readAutofillPaint(page: Page) {
  return page.locator('input[data-ki-input]').evaluateAll((fields) =>
    fields.map((field) => {
      if (!(field instanceof HTMLInputElement)) throw new TypeError('Expected an autofill input');
      const { width, height } = field.getBoundingClientRect();
      const paint = getComputedStyle(field);
      return {
        width,
        height,
        autofilled: field.matches(':autofill'),
        value: field.value,
        ink: paint.color,
        fill: paint.backgroundColor,
      };
    }),
  );
}

export type NativeControlProbe =
  | 'edit'
  | 'keyboard'
  | 'zoomed-keyboard'
  | 'validation'
  | 'link'
  | 'autofill';

export async function nativeControlsWithoutJavaScript(
  runner: Page,
  css: string,
  markup: string,
  probe: NativeControlProbe,
) {
  const browser = runner.context().browser();
  if (browser === null) throw new Error('Expected a Playwright browser');
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport:
      probe === 'zoomed-keyboard' ? { width: 640, height: 300 } : { width: 320, height: 900 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const requests: string[] = [];
  try {
    await context.route(`${fixtureUrl}**`, async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname !== '/') {
        if (route.request().isNavigationRequest()) requests.push(url.href);
        await route.fulfill({
          contentType: 'text/html',
          body: '<title>Results</title><p>Results</p>',
        });
        return;
      }
      await route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html>
          <html lang="es"><meta charset="utf-8"><title>Búsqueda</title>
          <style>${css}
            body { background: var(--ki-surface-base); color: var(--ki-text-high-em); }
            form { display: grid; gap: var(--ki-space-md); }
            fieldset { min-inline-size: 0; }
            .filters { display: flex; flex-wrap: wrap; gap: var(--ki-space-md); }
            ${
              probe === 'zoomed-keyboard'
                ? `
              html { zoom: 2; }
              .zoom-filters { display: flex; flex-wrap: wrap; row-gap: 12rem; }
              .zoom-filters > span { flex-basis: 65%; }
            `
                : ''
            }
          </style>
          <noscript><p>JavaScript desactivado</p></noscript>
          ${markup}</html>`,
      });
    });
    const page = await context.newPage();
    await page.goto(fixtureUrl);
    const scriptsDisabled = await page.getByText('JavaScript desactivado').isVisible();
    if (probe === 'zoomed-keyboard') {
      return { scriptsDisabled, ...(await zoomedKeyboardPath(page)) };
    }
    if (probe === 'keyboard') {
      return {
        scriptsDisabled,
        stops: await readKeyboardPath(page),
        fits: await page
          .locator('html')
          .evaluate((element) => element.scrollWidth <= element.clientWidth),
      };
    }
    if (probe === 'validation') {
      const required = page.getByRole('searchbox');
      const beforePaint = await fieldPaint(required);
      await required.fill('');
      await page.getByRole('button', { name: 'Buscar' }).click();
      return {
        scriptsDisabled,
        requests,
        focused: await required.evaluate((element) => element === document.activeElement),
        userInvalid: await required.evaluate((element) => element.matches(':user-invalid')),
        beforePaint,
        afterPaint: await fieldPaint(required),
      };
    }
    if (probe === 'link') {
      await page.getByRole('link', { name: 'Ayuda' }).press('Enter');
      return { scriptsDisabled, hash: new URL(page.url()).hash };
    }
    // CDP drives Chromium's own autofill, including its protected :autofill paint.
    if (probe === 'autofill') {
      if (browser.browserType().name() !== 'chromium')
        return { scriptsDisabled, autofillSupported: false as const };
      const beforeAutofill = await readAutofillPaint(page);
      await page.locator('#saved-name').focus();
      await applyContactAutofill(page);
      const afterAutofill = await readAutofillPaint(page);
      await Promise.all([
        page.waitForURL((url) => url.pathname === '/results'),
        page.getByRole('button', { name: 'Send' }).click(),
      ]);
      return {
        scriptsDisabled,
        beforeAutofill,
        afterAutofill,
        requests,
        autofillSupported: true as const,
      };
    }

    const defaults = await entries(page);
    await editForm(page);
    const edited = await entries(page);
    await page.getByRole('button', { name: 'Restablecer' }).click();
    const reset = await entries(page);
    await editForm(page);
    const withSubmitter = await entries(page, true);
    await Promise.all([
      page.waitForURL((url) => url.pathname === '/export'),
      page.getByRole('button', { name: 'Exportar' }).click(),
    ]);
    return { scriptsDisabled, defaults, edited, reset, withSubmitter, requests };
  } finally {
    await context.close();
  }
}
