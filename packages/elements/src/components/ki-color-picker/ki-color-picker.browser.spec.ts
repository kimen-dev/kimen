// @spec:219-ki-color-picker
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-color-picker.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
beforeAll(() => {
  defineCustomElement();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  style.remove();
});

function mount(inline = true) {
  const form = document.createElement('form');
  const picker = document.createElement('ki-color-picker');
  picker.label = 'Accent';
  picker.name = 'accent';
  picker.value = '#bc4c26';
  picker.swatches = '#bc4c26,#1a9a8a,#4a63c7';
  picker.inline = inline;
  form.append(picker);
  fixture.append(form);
  return { picker, form };
}

it('S1: opening the trigger and choosing a swatch updates the colour once', async () => {
  const { picker } = mount(false);
  const changes: string[] = [];
  picker.addEventListener('ki-change', (event: CustomEvent<{ value: string }>) =>
    changes.push(event.detail.value),
  );
  await page.getByRole('button', { name: 'Accent #bc4c26' }).click();
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  expect(picker.value).toBe('#1a9a8a');
  expect(changes).toEqual(['#1a9a8a']);
});

it.each([320, 1000])('fits the entire colour editor in the popup at %d px', async (width) => {
  try {
    await page.viewport(width, 800);
    const { picker } = mount(false);
    await page.getByRole('button', { name: 'Accent #bc4c26' }).click();
    const dialog = page.getByRole('dialog', { name: 'Accent' });
    await expect.element(dialog).toBeVisible();
    const saturation = page.getByRole('slider', { name: 'Saturation', exact: true });
    await expect.element(saturation).toBeVisible();
    const area = picker.shadowRoot?.querySelector('[part="area"]');
    const readout = (saturation.element().getRootNode() as ShadowRoot).querySelector(
      '[part="value"]',
    );
    if (!area || !readout) throw new Error('Missing saturation editor parts');

    const entry = page.getByRole('textbox', { name: 'Hex or OKLCH' });
    const clipped = () => {
      const bounds = dialog.element().getBoundingClientRect();
      return [area, readout, entry.element()].some((part) => {
        const { left, right } = part.getBoundingClientRect();
        return left < bounds.left || right > bounds.right;
      });
    };
    await expect.poll(clipped).toBe(false);
    (saturation.element() as HTMLElement).focus();
    await userEvent.keyboard('{End}');
    await expect.element(saturation).toHaveAttribute('aria-valuenow', '100');
    await expect.poll(clipped).toBe(false);
  } finally {
    await page.viewport(414, 896);
  }
});

it('S2: ArrowUp increases each focused slider independently', async () => {
  mount();
  const saturation = page.getByRole('slider', { name: 'Saturation', exact: true });
  const brightness = page.getByRole('slider', { name: 'Brightness', exact: true });
  await expect.element(saturation).toHaveAttribute('aria-valuenow', '80');
  await expect.element(brightness).toHaveAttribute('aria-valuenow', '74');
  (brightness.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowUp}');
  await expect.element(brightness).toHaveAttribute('aria-valuenow', '76');
  await expect.element(saturation).toHaveAttribute('aria-valuenow', '80');
  (saturation.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowUp}');
  await expect.element(saturation).toHaveAttribute('aria-valuenow', '82');
  await expect.element(brightness).toHaveAttribute('aria-valuenow', '76');
});

it('clicking the two-dimensional area updates both slider values and emits once', async () => {
  const { picker } = mount();
  const saturation = page.getByRole('slider', { name: 'Saturation', exact: true });
  const brightness = page.getByRole('slider', { name: 'Brightness', exact: true });
  await expect.element(saturation).toBeVisible();
  const area = picker.shadowRoot?.querySelector('[part="area"]');
  if (!area) throw new Error('Missing colour area');
  const { width, height } = area.getBoundingClientRect();
  const changes = vi.fn();
  picker.addEventListener('ki-change', changes);
  await page.elementLocator(area).click({ position: { x: width * 0.4, y: height * 0.3 } });
  await expect.element(saturation).toHaveAttribute('aria-valuenow', '40');
  await expect.element(brightness).toHaveAttribute('aria-valuenow', '70');
  expect(changes).toHaveBeenCalledOnce();
});

it('S3: the colour editor has three named sliders and pressed swatches', async () => {
  mount();
  for (const name of ['Hue', 'Saturation', 'Brightness']) {
    await expect.element(page.getByRole('slider', { name, exact: true })).toBeVisible();
  }
  await expect
    .element(page.getByRole('button', { name: '#bc4c26' }))
    .toHaveAttribute('aria-pressed', 'true');
  await expectAccessible(fixture);
});

it('S4: native submission blocks a missing required colour and includes a chosen colour', async () => {
  const { picker, form } = mount();
  picker.value = '';
  picker.required = true;
  const submitted: FormData[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted.push(new FormData(form));
  });
  await expect.element(page.getByRole('button', { name: '#1a9a8a' })).toBeVisible();
  form.requestSubmit();
  expect(submitted).toHaveLength(0);
  expect(form.checkValidity()).toBe(false);
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  form.requestSubmit();
  expect(submitted.map((data) => data.get('accent'))).toEqual(['#1a9a8a']);
});

it('S5: the trigger border follows its component token', async () => {
  const { picker } = mount(false);
  picker.style.setProperty('--ki-color-picker-trigger-border', 'rgb(27, 44, 71)');
  await expect
    .poll(() => {
      const trigger = picker.shadowRoot?.querySelector('[part="trigger"]');
      return trigger && getComputedStyle(trigger).borderBlockStartColor;
    })
    .toBe('rgb(27, 44, 71)');
});

it('S6: committing typed OKLCH publishes hex', async () => {
  const { picker } = mount();
  await page.getByRole('textbox', { name: 'Hex or OKLCH' }).fill('oklch(100% 0 0)');
  await userEvent.keyboard('{Enter}');
  expect(picker.value).toBe('#ffffff');
});

it('S7: native reset restores the initial swatch and form data', async () => {
  const { picker, form } = mount();
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  form.reset();
  await expect
    .element(page.getByRole('button', { name: '#bc4c26' }))
    .toHaveAttribute('aria-pressed', 'true');
  expect(picker.value).toBe('#bc4c26');
  expect(new FormData(form).get('accent')).toBe('#bc4c26');
});

it('blocks native validity for malformed text and omits disabled values', async () => {
  const { picker, form } = mount();
  const entry = page.getByRole('textbox', { name: 'Hex or OKLCH' });
  await entry.fill('not a colour');
  await userEvent.keyboard('{Enter}');
  expect(form.checkValidity()).toBe(false);
  picker.disabled = true;
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).has('accent')).toBe(false);
});

it('clears removed value and palette attributes and updates required validity', async () => {
  const { picker, form } = mount();
  picker.setAttribute('value', '#1a9a8a');
  picker.setAttribute('swatches', '#1a9a8a,#bc4c26');
  picker.required = true;
  await expect.element(page.getByRole('button', { name: '#1a9a8a' })).toBeVisible();
  expect(new FormData(form).get('accent')).toBe('#1a9a8a');
  picker.removeAttribute('value');
  picker.removeAttribute('swatches');
  await expect.element(page.getByRole('button', { name: '#1a9a8a' })).not.toBeInTheDocument();
  expect(new FormData(form).has('accent')).toBe(false);
  expect(form.checkValidity()).toBe(false);
});

it('restores a cleared optional colour and discards a draft when restoring the same colour', async () => {
  const { picker, form } = mount();
  const entry = page.getByRole('textbox', { name: 'Hex or OKLCH' });
  const changes = vi.fn();
  picker.addEventListener('ki-change', changes);
  const restore = (
    picker as HTMLKiColorPickerElement & {
      formStateRestoreCallback(state: string): void;
    }
  ).formStateRestoreCallback.bind(picker);
  await entry.fill('bad colour');
  await userEvent.keyboard('{Enter}');
  expect(form.checkValidity()).toBe(false);
  restore('#bc4c26');
  await expect.element(entry).toHaveValue('#bc4c26');
  expect(form.checkValidity()).toBe(true);
  restore('');
  await expect.element(entry).toHaveValue('');
  expect(new FormData(form).has('accent')).toBe(false);
  expect(changes).not.toHaveBeenCalled();
});

it('saves an explicit empty state to restore into a fresh picker with a default', async () => {
  const { form } = mount();
  const saved = vi.spyOn(ElementInternals.prototype, 'setFormValue');
  try {
    await page.getByRole('textbox', { name: 'Hex or OKLCH' }).fill('');
    await userEvent.keyboard('{Enter}');
    expect(new FormData(form).has('accent')).toBe(false);
    const state = saved.mock.calls.find(([value, state]) => value === null && state === '')?.[1];
    if (typeof state !== 'string') throw new Error('No empty colour state was saved');
    form.remove();
    const fresh = mount();
    const editor = page.getByRole('textbox', { name: 'Hex or OKLCH' });
    await expect.element(editor).toHaveValue('#bc4c26');
    const changes = vi.fn();
    fresh.picker.addEventListener('ki-change', changes);
    (
      fresh.picker as HTMLKiColorPickerElement & {
        formStateRestoreCallback(state: string): void;
      }
    ).formStateRestoreCallback(state);
    await expect.element(editor).toHaveValue('');
    expect(new FormData(fresh.form).has('accent')).toBe(false);
    expect(changes).not.toHaveBeenCalled();
  } finally {
    saved.mockRestore();
  }
});

it('omits a disabled fieldset colour and restores it when enabled again', async () => {
  const { picker, form } = mount();
  const fieldset = document.createElement('fieldset');
  form.append(fieldset);
  fieldset.append(picker);
  await expect.element(page.getByRole('button', { name: '#bc4c26' })).toBeEnabled();
  fieldset.disabled = true;
  await expect.element(page.getByRole('button', { name: '#bc4c26' })).toBeDisabled();
  expect(new FormData(form).has('accent')).toBe(false);
  fieldset.disabled = false;
  await expect.element(page.getByRole('button', { name: '#bc4c26' })).toBeEnabled();
  expect(new FormData(form).get('accent')).toBe('#bc4c26');
});

it('recommitting the same serialized OKLCH colour is silent and idempotent', async () => {
  const { picker } = mount();
  picker.format = 'oklch';
  const entry = page.getByRole('textbox', { name: 'Hex or OKLCH' });
  await entry.fill('#000011');
  await userEvent.keyboard('{Enter}');
  const serialized = picker.value;
  expect(serialized).toMatch(/^oklch/);
  const changes = vi.fn();
  picker.addEventListener('ki-change', changes);
  await userEvent.keyboard('{Enter}');
  expect(picker.value).toBe(serialized);
  expect(changes).not.toHaveBeenCalled();
});

it('S8 emits one composed input and change for a user choice only', async () => {
  const { picker, form } = mount();
  const events: [string, FormDataEntryValue | null][] = [];
  const record = (event: Event) => {
    expect(event.composed).toBe(true);
    events.push([event.type, new FormData(form).get('accent')]);
  };
  form.addEventListener('input', record);
  form.addEventListener('change', record);

  await page.getByRole('button', { name: '#1a9a8a' }).click();
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  picker.value = '#4a63c7';
  await expect
    .element(page.getByRole('button', { name: '#4a63c7' }))
    .toHaveAttribute('aria-pressed', 'true');
  expect(events).toEqual([
    ['input', '#1a9a8a'],
    ['change', '#1a9a8a'],
  ]);
});

it('S9 presents a custom error until the person chooses another colour', async () => {
  const { picker, form } = mount();
  picker.setAttribute('custom-error', 'Colour unavailable');
  await expect
    .element(page.getByRole('textbox', { name: 'Hex or OKLCH' }))
    .toHaveAccessibleDescription('Colour unavailable');
  expect(form.checkValidity()).toBe(false);
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  expect(form.checkValidity()).toBe(true);
});

function formEvents(picker: HTMLKiColorPickerElement, form: HTMLFormElement) {
  const events: string[] = [];
  const record = (event: Event) => {
    events.push(`${event.type}:${picker.value}`);
  };
  form.addEventListener('input', record);
  form.addEventListener('change', record);
  picker.addEventListener('ki-change', record);
  return events;
}

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

it('S10 reports a drag across the colour area as it moves and confirms once', async () => {
  const { picker, form } = mount();
  const events = formEvents(picker, form);
  await expect.poll(() => picker.shadowRoot?.querySelector('[part="area"]')).toBeTruthy();
  const area = picker.shadowRoot?.querySelector<HTMLElement>('[part="area"]');
  if (!area) throw new Error('Missing colour area');
  const bounds = area.getBoundingClientRect();
  fixture.addEventListener('pointerup', () => events.push('release'), {
    capture: true,
    once: true,
  });

  await userEvent.dragAndDrop(page.elementLocator(area), page.elementLocator(area), {
    sourcePosition: { x: bounds.width * 0.1, y: bounds.height * 0.1 },
    targetPosition: { x: bounds.width * 0.9, y: bounds.height * 0.5 },
  });

  const release = events.indexOf('release');
  const confirmed = picker.value;
  expect(confirmed).not.toBe('#bc4c26');
  expect(events.slice(0, release).some((event) => event.startsWith('input:'))).toBe(true);
  expect(events.slice(release + 1).filter((event) => !event.startsWith('input:'))).toEqual([
    `change:${confirmed}`,
    `ki-change:${confirmed}`,
  ]);
  expect(events.filter((event) => event.startsWith('input:')).at(-1)).toBe(`input:${confirmed}`);
});

it('S10 reports at most one input per frame and nothing more on confirmation', async () => {
  const { picker, form } = mount();
  const events = formEvents(picker, form);
  await expect.poll(() => picker.shadowRoot?.querySelector('ki-slider')).toBeTruthy();
  const hue = picker.shadowRoot?.querySelector('ki-slider');
  if (!hue) throw new Error('Missing hue slider');

  for (const value of [120, 140]) {
    hue.value = value;
    hue.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }
  expect(events).toEqual([]);
  await nextFrame();
  const dragged = picker.value;
  expect(events).toEqual([`input:${dragged}`]);

  hue.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  expect(events).toEqual([`input:${dragged}`, `change:${dragged}`, `ki-change:${dragged}`]);
});

it('S11 applies each valid colour as it is typed and confirms when the field is left', async () => {
  const { picker, form } = mount();
  const events = formEvents(picker, form);
  const field = page.getByRole('textbox', { name: 'Hex or OKLCH' });
  // WebKit on macOS skips buttons, so a text field follows the picker.
  const after = document.createElement('input');
  after.setAttribute('aria-label', 'After the picker');
  fixture.append(after);

  await userEvent.clear(field);
  await userEvent.type(field, '#12');
  expect(events).toEqual([]);
  await userEvent.type(field, '3');
  expect(picker.value).toBe('#112233');
  await expect.element(field).toHaveValue('#123');
  expect(events).toEqual(['input:#112233']);

  await userEvent.tab();
  await expect.poll(() => events).toEqual(['input:#112233', 'change:#112233', 'ki-change:#112233']);
});
