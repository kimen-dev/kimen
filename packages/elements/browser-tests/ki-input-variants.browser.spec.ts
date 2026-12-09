// @spec:112-input-variants
// @spec:003-ki-input
// @spec:004-ki-textarea
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from './axe';
import {
  contrast,
  installKimen,
  mount,
  over,
  parseColor,
  resetRoot,
  SCHEMES,
  settleAnimations,
  surfaceOf,
  THEMES,
  themeDocument,
  uninstallKimen,
  unmountAll,
} from './modes';
import { expectFocused } from './release-focus';
import { resolvedColorToken } from './resolved-token';
import { markBrowserNotApplicable } from './suite-applicability';

type TextField = HTMLElement & {
  reportValidity(): boolean;
  maxlength: number | undefined;
  maxlengthErrorText: string | undefined;
  minlength: number | undefined;
  readonly: boolean;
  showCount: boolean;
  validity: ValidityState;
  readonly validationMessage: string;
  value: string;
};

const tags = ['ki-input', 'ki-textarea'] as const;
const appearances = ['outlined', 'filled'] as const;
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const onmarsRadii = { xs: '6px', sm: '8px', md: '10px', lg: '12px', xl: '14px' } as const;
const geometryCases = [
  { tag: 'ki-input', control: 'input', onmarsId: 'S30', materialId: 'S31', invalidId: 'S32' },
  { tag: 'ki-textarea', control: 'textarea', onmarsId: 'S26', materialId: 'S27', invalidId: 'S28' },
] as const;
const themesAndSchemes = THEMES.flatMap((theme) =>
  SCHEMES.map((scheme) => [theme, scheme] as const),
);

beforeAll(installKimen);
afterAll(uninstallKimen);

beforeEach(() => {
  themeDocument('onmars', 'light');
});

afterEach(async () => {
  await parkPointer();
  unmountAll();
  resetRoot();
});

function part(host: Element, name: string): HTMLElement {
  const element = host.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  if (!element) throw new Error(`${host.localName} did not render the ${name} part`);
  return element;
}

function ringOf(field: HTMLElement) {
  const { outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(field);
  return { outlineColor, outlineOffset, outlineStyle, outlineWidth };
}

function focusPaintContrast(
  field: HTMLElement,
  restShadow: string,
  canvas: ReturnType<typeof surfaceOf>,
) {
  const ring = ringOf(field);
  const ratio = (ink: string) => contrast(over(parseColor(ink), canvas), canvas);
  const outline =
    ['solid', 'dashed', 'dotted', 'double'].includes(ring.outlineStyle) &&
    parseFloat(ring.outlineWidth) > 0
      ? ratio(ring.outlineColor)
      : 0;
  const shadow = getComputedStyle(field).boxShadow;
  const layers = shadow === restShadow ? [] : shadow.split(/,(?![^()]*\))/u);
  const shadows = layers.map((layer) => {
    const color = /(?:rgba?|color)\([^)]*\)/u.exec(layer)?.[0];
    const spread = layer.match(/-?[\d.]+px/gu)?.[3];
    return color && spread && parseFloat(spread) > 0 && !layer.includes('inset') ? ratio(color) : 0;
  });
  return Math.max(outline, ...shadows);
}

function cornersOf(field: HTMLElement) {
  const style = getComputedStyle(field);
  return [
    style.borderStartStartRadius,
    style.borderStartEndRadius,
    style.borderEndStartRadius,
    style.borderEndEndRadius,
  ];
}

// parseColor builds its result in a different key order for `rgb()` and for
// the `color(srgb …)` a color-mix() computes to, so read the channels by name.
function colorChannels(value: string) {
  const { r, g, b, a } = parseColor(value);
  return [r, g, b, a].map((channel) => Math.round(channel * 100) / 100);
}

function bottomEdge(style: CSSStyleDeclaration) {
  return [
    style.borderBlockEndWidth,
    style.borderBlockEndStyle,
    colorChannels(style.borderBlockEndColor),
  ];
}

function edgesOf(style: CSSStyleDeclaration) {
  return [
    [
      style.borderBlockStartWidth,
      style.borderBlockStartStyle,
      colorChannels(style.borderBlockStartColor),
    ],
    [
      style.borderInlineStartWidth,
      style.borderInlineStartStyle,
      colorChannels(style.borderInlineStartColor),
    ],
    [
      style.borderInlineEndWidth,
      style.borderInlineEndStyle,
      colorChannels(style.borderInlineEndColor),
    ],
    bottomEdge(style),
  ];
}

function fieldOf(fixture: HTMLElement, label: string) {
  const host = fixture.querySelector(`[label="${label}"]`);
  if (!host) throw new Error(`Missing ${label} field`);
  return { host, field: part(host, 'field') };
}

it.for(tags)('S1 keeps labels above the fields and paints each appearance on %s', async (tag) => {
  const fixture = await mount(`
    <${tag} label="Outlined name" appearance="outlined"></${tag}>
    <${tag} label="Filled name" appearance="filled"></${tag}>
  `);
  const [outlined, filled] = [...fixture.querySelectorAll(tag)];
  if (!outlined || !filled) throw new Error('Expected both appearances');
  const outlinedField = part(outlined, 'field');
  const filledField = part(filled, 'field');

  expect(part(outlined, 'label').getBoundingClientRect().bottom).toBeLessThanOrEqual(
    outlinedField.getBoundingClientRect().top,
  );
  expect(part(filled, 'label').getBoundingClientRect().bottom).toBeLessThanOrEqual(
    filledField.getBoundingClientRect().top,
  );
  expect(parseFloat(getComputedStyle(outlinedField).borderInlineStartWidth)).toBeGreaterThan(0);
  expect(parseFloat(getComputedStyle(outlinedField).borderBlockStartWidth)).toBeGreaterThan(0);
});

for (const { tag, control, onmarsId, materialId, invalidId } of geometryCases) {
  it(`${onmarsId} uses the default field's radius at every size with a focus ring and unchanged bottom edge on ${tag}`, async () => {
    const fixture = await mount(
      sizes
        .flatMap((size) =>
          (['default', ...appearances] as const).map(
            (appearance) =>
              `<${tag} label="${appearance} ${size}" size="${size}" appearance="${appearance}"></${tag}>`,
          ),
        )
        .join(''),
    );

    for (const size of sizes) {
      const reference = fieldOf(fixture, `default ${size}`).field;
      const corners = cornersOf(reference);
      expect(corners).toEqual(Array(4).fill(onmarsRadii[size]));
      for (const appearance of appearances) {
        const { host, field } = fieldOf(fixture, `${appearance} ${size}`);
        expect(cornersOf(field)).toEqual(corners);
        const style = getComputedStyle(field);
        expect([
          style.borderBlockStartWidth,
          style.borderInlineStartWidth,
          style.borderInlineEndWidth,
          style.borderBlockEndWidth,
        ]).toEqual(Array(4).fill(getComputedStyle(reference).borderBlockEndWidth));
        const bottom = bottomEdge(style);
        const restShadow = style.boxShadow;

        part(host, control).focus();
        await settleAnimations();
        expect(
          focusPaintContrast(field, restShadow, surfaceOf(fixture)),
          `${tag} ${appearance} ${size}`,
        ).toBeGreaterThanOrEqual(3);
        expect(cornersOf(field)).toEqual(corners);
        expect(bottomEdge(style)).toEqual(bottom);
        part(host, control).blur();
      }
    }
  });

  it(`${materialId} retains Material 3's shape and focus indicator on ${tag}`, async () => {
    themeDocument('material3', 'light');
    const fixture = await mount(
      sizes
        .flatMap((size) =>
          appearances.map(
            (appearance) =>
              `<${tag} label="${appearance} ${size}" size="${size}" appearance="${appearance}"></${tag}>`,
          ),
        )
        .join(''),
    );

    for (const size of sizes) {
      const outlined = fieldOf(fixture, `outlined ${size}`).field;
      expect(cornersOf(outlined)).toEqual(['8px', '8px', '8px', '8px']);
      const outlineStyle = getComputedStyle(outlined);
      expect([
        outlineStyle.borderBlockStartWidth,
        outlineStyle.borderInlineStartWidth,
        outlineStyle.borderInlineEndWidth,
        outlineStyle.borderBlockEndWidth,
      ]).toEqual(['1px', '1px', '1px', '1px']);
      const { host, field } = fieldOf(fixture, `filled ${size}`);
      expect(cornersOf(field)).toEqual(['4px', '4px', '0px', '0px']);
      const style = getComputedStyle(field);
      expect([
        style.borderBlockStartWidth,
        style.borderInlineStartWidth,
        style.borderInlineEndWidth,
        style.borderBlockEndWidth,
      ]).toEqual(['0px', '0px', '0px', '1px']);

      const restIndicator = colorChannels(style.borderBlockEndColor);
      part(host, control).focus();
      await settleAnimations();
      expect(cornersOf(field)).toEqual(['4px', '4px', '0px', '0px']);
      expect(
        edgesOf(style)
          .slice(0, 3)
          .map(([width]) => width),
      ).toEqual(['0px', '0px', '0px']);
      expect(style.borderBlockEndWidth).toBe('2px');
      expect(colorChannels(style.borderBlockEndColor)).not.toEqual(restIndicator);
      const expected = resolvedColorToken(`--${tag}-focus-ring-color`, 'light');
      const surface = over(parseColor(style.backgroundColor), surfaceOf(fixture));
      const focusedInk = parseColor(style.borderBlockEndColor);
      expect(colorChannels(style.borderBlockEndColor)).toEqual(colorChannels(expected));
      expect(colorChannels(ringOf(field).outlineColor)).toEqual(colorChannels(expected));
      expect(contrast(over(focusedInk, surface), surface)).toBeGreaterThanOrEqual(3);
      part(host, control).blur();
    }
  });

  it(`${invalidId} paints all four danger edges and the persistent danger ring on ${tag}`, async () => {
    const fixture = await mount(
      (['default', ...appearances] as const)
        .map(
          (appearance) =>
            `<${tag} label="${appearance}" appearance="${appearance}" custom-error="Already used"></${tag}>`,
        )
        .join(''),
    );
    const reference = getComputedStyle(fieldOf(fixture, 'default').field);
    expect(reference.boxShadow).not.toBe('none');

    for (const appearance of appearances) {
      const { host, field } = fieldOf(fixture, appearance);
      part(host, control).focus();
      const style = getComputedStyle(field);
      expect(edgesOf(style)).toEqual(Array(4).fill(bottomEdge(reference)));
      expect(style.boxShadow).toBe(reference.boxShadow);
    }
  });
}

it('uses the selected input size and appearance inside a top-nav search slot', async () => {
  const fixture = await mount(`
    <ki-top-nav variant="app-bar" title="Projects">
      <ki-input slot="search" type="search" label="Search projects" size="lg" appearance="filled"></ki-input>
    </ki-top-nav>
    <ki-input label="Search reference" size="lg"></ki-input>
  `);
  const { host, field } = fieldOf(fixture, 'Search projects');
  await expect.element(page.getByRole('searchbox', { name: 'Search projects' })).toBeVisible();
  expect(host.assignedSlot?.name).toBe('search');
  expect(cornersOf(field)).toEqual(cornersOf(fieldOf(fixture, 'Search reference').field));
});

it.for(tags)(
  'onmars paints readonly, disabled and hovered %s variants like the default',
  async (tag) => {
    const fixture = await mount(
      ['readonly', 'disabled', '']
        .flatMap((state) =>
          (['default', ...appearances] as const).map(
            (appearance) =>
              `<${tag} label="${appearance} ${state || 'editable'}" appearance="${appearance}" ${state}></${tag}>`,
          ),
        )
        .join(''),
    );
    const paintOf = (field: HTMLElement) => {
      const style = getComputedStyle(field);
      return [colorChannels(style.backgroundColor), bottomEdge(style)];
    };

    for (const state of ['readonly', 'disabled']) {
      const reference = paintOf(fieldOf(fixture, `default ${state}`).field);
      for (const appearance of appearances) {
        expect(paintOf(fieldOf(fixture, `${appearance} ${state}`).field)).toEqual(reference);
      }
    }

    if (!matchMedia('(hover: hover)').matches) return;
    await page.getByRole('textbox', { name: 'default editable' }).hover();
    const hover = paintOf(fieldOf(fixture, 'default editable').field);
    for (const appearance of appearances) {
      await page.getByRole('textbox', { name: `${appearance} editable` }).hover();
      expect(paintOf(fieldOf(fixture, `${appearance} editable`).field)).toEqual(hover);
    }
  },
);

it.for(tags)(
  'onmars keeps a focused %s variant painted as focused under the pointer',
  async (tag) => {
    if (!matchMedia('(hover: hover)').matches) return;
    const fixture = await mount(
      appearances
        .map(
          (appearance) =>
            `<${tag} label="${appearance} focused" appearance="${appearance}"></${tag}>`,
        )
        .join(''),
    );
    for (const appearance of appearances) {
      const box = page.getByRole('textbox', { name: `${appearance} focused` });
      const { field } = fieldOf(fixture, `${appearance} focused`);
      await box.click();
      await parkPointer();
      const focused = colorChannels(getComputedStyle(field).backgroundColor);
      await box.hover();
      expect(colorChannels(getComputedStyle(field).backgroundColor)).toEqual(focused);
    }
  },
);

it.for(tags)('S2 exposes an opt-in count at the logical end on %s, including RTL', async (tag) => {
  const fixture = await mount(`
    <div dir="rtl" style="inline-size: 12rem">
      <${tag} label="Workspace" help-text="Shown to members" maxlength="30" show-count></${tag}>
    </div>
  `);
  const host = fixture.querySelector<TextField>(tag);
  if (!host) throw new Error('Missing field');
  host.value = 'Kimen design';
  await expect.element(page.getByText('12 / 30')).toBeVisible();

  const count = part(host, 'count');
  const help = part(host, 'help');
  expect(count.getBoundingClientRect().right).toBeLessThanOrEqual(
    help.getBoundingClientRect().left + 0.5,
  );
  await expectAccessible(fixture);

  host.maxlength = undefined;
  await expect.element(page.getByText('12 / 30')).not.toBeInTheDocument();
  host.maxlength = 30;
  await expect.element(page.getByText('12 / 30')).toBeVisible();
  host.showCount = false;
  await expect.element(page.getByText('12 / 30')).not.toBeInTheDocument();
});

it.for(tags)('S2 shows an empty count after removing the value attribute on %s', async (tag) => {
  const fixture = await mount(`
    <${tag} label="Summary" value="Kimen" maxlength="10" show-count></${tag}>
  `);
  const host = fixture.querySelector(tag);
  if (!host) throw new Error('Missing field');
  const textbox = page.getByRole('textbox', { name: 'Summary' });
  await expect.element(textbox).toHaveAccessibleDescription('5 / 10');
  host.removeAttribute('value');
  await expect.element(textbox).toHaveValue('');
  await expect.element(textbox).toHaveAccessibleDescription('0 / 10');
});

it('S4 describes a suggested input with its help, character count and AI provenance', async () => {
  await mount(`
    <ki-input label="Summary" help-text="Keep it short" value="Kimen" maxlength="10" show-count>
      <ki-ai-label slot="end"></ki-ai-label>
    </ki-input>
  `);

  await expect
    .element(page.getByRole('textbox', { name: 'Summary' }))
    .toHaveAccessibleDescription('Keep it short 5 / 10 Suggested by AI');
});

it('S3 tabs to the native input and keeps its focus ring at the typing cap', async () => {
  const fixture = await mount(`
    <button tabindex="0" type="button">Start</button>
    <ki-input label="Code" appearance="outlined" maxlength="3"></ki-input>
  `);
  const host = fixture.querySelector('ki-input');
  if (!host) throw new Error('Missing input');
  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  expect(host.shadowRoot?.activeElement).toBe(part(host, 'input'));
  expect(ringOf(part(host, 'field')).outlineStyle).toBe('solid');
  await userEvent.keyboard('ABCD');
  await expect.element(page.getByRole('textbox', { name: 'Code' })).toHaveValue('ABC');
});

it.for(tags)(
  'S4 exposes the live count in the description and announces thresholds on %s',
  async (tag) => {
    const fixture = await mount(`
    <${tag} label="Summary" help-text="Keep it short" appearance="filled" maxlength="3" show-count></${tag}>
  `);
    const textbox = page.getByRole('textbox', { name: 'Summary' });
    await expect.element(textbox).toHaveAccessibleDescription('Keep it short 0 / 3');
    const host = fixture.querySelector<TextField>(tag);
    const status = host?.shadowRoot?.querySelector('[role="status"]');
    if (!host || !status) throw new Error('Missing count announcement');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('');
    expect(part(host, 'count').hasAttribute('aria-live')).toBe(false);

    await textbox.click();
    await userEvent.keyboard('AB');
    await expect.element(textbox).toHaveAccessibleDescription('Keep it short 2 / 3');
    expect(status.textContent).toBe('');
    await userEvent.keyboard('C');
    await expect.poll(() => status.textContent).toBe('3 / 3');

    if (tag === 'ki-textarea') {
      await userEvent.keyboard('D');
      await expect.poll(() => status.textContent).toBe('4 / 3');
      await userEvent.keyboard('E');
      await expect.element(textbox).toHaveAccessibleDescription('Keep it short 5 / 3');
      await expect.element(textbox).toHaveAttribute('aria-invalid', 'true');
      expect(status.textContent).toBe('4 / 3');
    }
  },
);

it('S5 keeps the complete textarea edit, blocks submission and clears the error on correction', async () => {
  const fixture = await mount(`
    <form>
      <ki-textarea name="bio" label="Bio" appearance="filled" maxlength="3" show-count></ki-textarea>
      <button type="submit">Save</button>
    </form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const submitted: FormData[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted.push(new FormData(form));
  });
  const textbox = page.getByRole('textbox', { name: 'Bio' });
  const count = part(host, 'count');
  const normalInk = getComputedStyle(count).color;
  await textbox.click();
  await userEvent.keyboard('ABCD');
  await expect.element(textbox).toHaveValue('ABCD');
  expect(host.validity.tooLong).toBe(true);
  await expect.poll(() => getComputedStyle(count).color).not.toBe(normalInk);
  form.requestSubmit();
  expect(submitted).toHaveLength(0);

  await userEvent.keyboard('{Backspace}');
  await expect.element(textbox).toHaveValue('ABC');
  expect(host.validity.tooLong).toBe(false);
  form.requestSubmit();
  expect(submitted.map((data) => data.get('bio'))).toEqual(['ABC']);
  form.reset();
  await expect.element(textbox).toHaveValue('');
  await expect.element(textbox).toHaveAccessibleDescription('0 / 3');
});

it('S5 validates assigned textarea values in the same task, using native newline normalization', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="bio" label="Bio" maxlength="3"></ki-textarea></form>
  `);
  const host = fixture.querySelector<TextField>('ki-textarea');
  const form = fixture.querySelector('form');
  if (!form || !host) throw new Error('Missing textarea form');
  await expect.element(page.getByRole('textbox', { name: 'Bio' })).toBeVisible();
  host.value = 'A\r\nB';
  expect(form.checkValidity()).toBe(true);
  host.maxlength = 2;
  expect(host.validity.tooLong).toBe(true);
  expect(form.checkValidity()).toBe(false);
  host.readonly = true;
  expect(form.checkValidity()).toBe(true);
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    prepareClipboardPaste(): Promise<boolean>;
    pasteChromiumClipboard(): Promise<void>;
    textareaComposition(text: string, commit?: boolean): Promise<void>;
  }
}

async function pasteText(fixture: HTMLElement, target: HTMLTextAreaElement, value: string) {
  const { selectionStart, selectionEnd } = target;
  const source = document.createElement('input');
  source.setAttribute('aria-label', 'Copy paste fixture');
  source.value = value;
  fixture.append(source);
  try {
    const clipboardPermission = await commands.prepareClipboardPaste();
    await page.elementLocator(source).click();
    if (clipboardPermission) {
      // Seed and read back Chromium's clipboard in the focused browser
      // context before asking its editor to paste the bytes.
      await navigator.clipboard.writeText(value);
      expect(
        (await navigator.clipboard.readText()) === value,
        'clipboard contains the fixture',
      ).toBe(true);
    } else {
      source.select();
      const copies: ClipboardEvent[] = [];
      source.addEventListener('copy', (event) => copies.push(event), { once: true });
      await userEvent.copy();
      expect(copies[0]?.isTrusted).toBe(true);
    }

    target.focus();
    target.setSelectionRange(selectionStart, selectionEnd);
    const pastes: { trusted: boolean; text: string | undefined }[] = [];
    target.addEventListener(
      'paste',
      (event) => {
        // The native data store is readable only during event dispatch.
        pastes.push({ trusted: event.isTrusted, text: event.clipboardData?.getData('text/plain') });
      },
      { once: true },
    );
    if (clipboardPermission) {
      // Chromium grants its paste command the test context's clipboard
      // permission directly. Keyboard shortcuts can use the host clipboard.
      await commands.pasteChromiumClipboard();
    } else {
      await userEvent.paste();
    }
    expect(pastes).toEqual([{ trusted: true, text: value }]);
  } finally {
    source.remove();
  }
}

it.for(['typing', 'pasting'] as const)(
  'S5 S8 keeps soft edits and caps hard edits by %s',
  async (method) => {
    const fixture = await mount(`
    <form><ki-textarea name="soft" label="Soft" maxlength="3"></ki-textarea></form>
    <form>
      <ki-textarea name="hard" label="Hard" maxlength="3" maxlength-mode="hard"
        help-text="Keep it short"></ki-textarea>
    </form>
  `);
    for (const [label, expected] of [
      ['Soft', 'ABCD'],
      ['Hard', 'ABC'],
    ] as const) {
      const textbox = page.getByRole('textbox', { name: label });
      await textbox.click();
      const control = textbox.element() as HTMLTextAreaElement;
      if (method === 'typing') await userEvent.keyboard('ABCD');
      else await pasteText(fixture, control, 'ABCD');
      await expect.element(textbox).toHaveValue(expected);
      const form = fixture.querySelector(`form:has(ki-textarea[label="${label}"])`);
      if (!(form instanceof HTMLFormElement)) throw new Error('Missing textarea form');
      expect(form.checkValidity()).toBe(label === 'Hard');
    }
    await expect
      .element(page.getByRole('textbox', { name: 'Hard' }))
      .toHaveAccessibleDescription('Keep it short');
  },
);

it('S9 replaces a selection and counts a supplementary character as two UTF-16 units', async () => {
  const fixture = await mount(`
    <form>
      <ki-textarea name="code" label="Code" maxlength="3" maxlength-mode="hard" value="Axy"></ki-textarea>
    </form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Code' });
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  control.setSelectionRange(1, 3);
  await pasteText(fixture, control, '😀B');
  await expect.element(textbox).toHaveValue('A😀');
  expect(host.validity.valid).toBe(true);
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get('code')).toBe('A😀');
});

it('S10 lets the user shorten an assigned over-limit draft in hard mode', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="draft" label="Draft" maxlength="3" maxlength-mode="hard"></ki-textarea></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await expect.element(textbox).toHaveAttribute('maxlength', '3');
  host.value = 'ABCD';
  await expect.element(textbox).toHaveValue('ABCD');
  expect(host.validity.tooLong).toBe(true);
  expect(form.checkValidity()).toBe(false);

  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  control.setSelectionRange(4, 4);
  await userEvent.keyboard('{Backspace}');
  await expect.element(textbox).toHaveValue('ABC');
  expect(host.validity.valid).toBe(true);
  expect(form.checkValidity()).toBe(true);
  await userEvent.keyboard('D');
  await expect.element(textbox).toHaveValue('ABC');

  host.setAttribute('maxlength-mode', 'soft');
  await expect.element(textbox).not.toHaveAttribute('maxlength');
  await userEvent.keyboard('D');
  await expect.element(textbox).toHaveValue('ABCD');
  expect(host.validity.tooLong).toBe(true);
});

it('S5 S6 blocks submission for a notified edit with clear native length flags', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="bio" label="Bio" maxlength="5" maxlength-mode="hard"></ki-textarea></form>
  `);
  const host = fixture.querySelector<TextField>('ki-textarea');
  const form = fixture.querySelector('form');
  if (!form || !host) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Bio' });
  await expect.element(textbox).toBeVisible();
  const control = textbox.element() as HTMLTextAreaElement;
  const submit = vi.fn((event: Event) => {
    event.preventDefault();
  });
  form.addEventListener('submit', submit);

  control.value = 'A\r\nBC';
  control.dispatchEvent(
    new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' }),
  );
  host.maxlength = 3;
  expect(control.validity.tooLong).toBe(false);
  expect(host.validity.tooLong).toBe(true);
  expect(new FormData(form).get('bio')).toBe('A\nBC');
  form.requestSubmit();
  expect(submit).not.toHaveBeenCalled();

  host.minlength = 3;
  control.value = 'AB';
  control.dispatchEvent(
    new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' }),
  );
  expect(control.validity.tooShort).toBe(false);
  expect(host.validity.tooShort).toBe(true);
  expect(new FormData(form).get('bio')).toBe('AB');
  form.requestSubmit();
  expect(submit).not.toHaveBeenCalled();
});

it('S2 S6 S9 a native paste of the same answer keeps the error and collapses the caret', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="answer" label="Answer" value="ABC" maxlength="3"
      maxlength-mode="hard" custom-error="Server rejected ABC"></ki-textarea></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const input = vi.fn();
  const submit = vi.fn((event: Event) => {
    event.preventDefault();
  });
  host.addEventListener('input', input);
  form.addEventListener('submit', submit);
  const textbox = page.getByRole('textbox', { name: 'Answer' });
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  const nativeInput = vi.fn();
  control.addEventListener('input', nativeInput);
  control.select();
  await pasteText(fixture, control, 'ABCD');

  await expect.element(textbox).toHaveValue('ABC');
  expect([control.selectionStart, control.selectionEnd]).toEqual([3, 3]);
  expect(new FormData(form).get('answer')).toBe('ABC');
  await expect.element(textbox).toHaveAccessibleDescription('Server rejected ABC');
  expect(host.validity.customError).toBe(true);
  expect(input.mock.calls).toEqual(nativeInput.mock.calls);
  form.requestSubmit();
  expect(submit).not.toHaveBeenCalled();

  await userEvent.keyboard('{Backspace}');
  await expect.element(textbox).toHaveValue('AB');
  expect(new FormData(form).get('answer')).toBe('AB');
  expect(host.validity.customError).toBe(false);
  expect(input.mock.calls).toEqual(nativeInput.mock.calls);
});

it('S8 S9 lets an ancestor cancel a clipped paste and keeps undo for an accepted paste', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="draft" label="Draft" value="A" maxlength="3"
      maxlength-mode="hard"></ki-textarea></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  const before = vi.fn((event: Event) => {
    if ((event as InputEvent).inputType === 'insertFromPaste') event.preventDefault();
  });
  const input = vi.fn();
  form.addEventListener('beforeinput', before);
  host.addEventListener('input', input);
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  control.setSelectionRange(1, 1);
  await pasteText(fixture, control, 'BCDE');
  expect(before).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ inputType: 'insertFromPaste', isTrusted: true }),
  );
  expect(input).not.toHaveBeenCalled();
  await expect.element(textbox).toHaveValue('A');

  form.removeEventListener('beforeinput', before);
  await pasteText(fixture, control, 'BCDE');
  await expect.element(textbox).toHaveValue('ABC');
  expect(input).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ inputType: 'insertFromPaste', isTrusted: true }),
  );
  const modifier = navigator.platform.includes('Mac') ? 'Meta' : 'Control';
  await userEvent.keyboard(`{${modifier}>}z{/${modifier}}`);
  await expect.element(textbox).toHaveValue('A');
  expect(new FormData(form).get('draft')).toBe('A');
  expect(input).toHaveBeenLastCalledWith(
    expect.objectContaining({ inputType: 'historyUndo', isTrusted: true }),
  );
});

it.for([
  [5, 3, 'ABC'],
  [3, 5, 'ABCDE'],
] as const)(
  'S8 S9 a trusted paste uses the maximum changed during paste from %i to %i',
  async ([initial, maximum, result]) => {
    const fixture = await mount(`
    <form><ki-textarea name="draft" label="Draft" value="A" maxlength="${String(initial)}"
      maxlength-mode="hard"></ki-textarea></form>
  `);
    const form = fixture.querySelector('form');
    const host = fixture.querySelector<TextField>('ki-textarea');
    if (!form || !host) throw new Error('Missing textarea form');
    // WebKit can prepare the replacement before dispatching beforeinput.
    form.addEventListener(
      'paste',
      (event) => {
        if (event.isTrusted) {
          host.maxlength = maximum;
          host.minlength = maximum + 1;
        }
      },
      { once: true },
    );
    const inputs: string[] = [];
    host.addEventListener('input', () => {
      inputs.push(host.value);
    });
    const textbox = page.getByRole('textbox', { name: 'Draft' });
    await textbox.click();
    const control = textbox.element() as HTMLTextAreaElement;
    control.setSelectionRange(1, 1);
    await pasteText(fixture, control, 'BCDE');

    await expect.element(textbox).toHaveValue(result);
    expect([control.selectionStart, control.selectionEnd]).toEqual([result.length, result.length]);
    expect(inputs).toEqual([result]);
    expect(new FormData(form).get('draft')).toBe(result);
    expect(host.validity.tooShort).toBe(true);
    expect(host.validity.tooLong).toBe(false);
  },
);

it('S9 uses the selection moved by the form during paste even when beforeinput stops bubbling', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="draft" label="Draft" value="ABCD" maxlength="4"
      maxlength-mode="hard"></ki-textarea></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  form.addEventListener(
    'paste',
    (event) => {
      if (event.isTrusted) control.setSelectionRange(2, 4);
    },
    { once: true },
  );
  const before = vi.fn((event: InputEvent) => {
    if (event.inputType === 'insertFromPaste') event.stopPropagation();
  });
  const inputs: string[] = [];
  form.addEventListener('beforeinput', before);
  host.addEventListener('input', () => {
    inputs.push(host.value);
  });
  control.setSelectionRange(0, 2);
  await pasteText(fixture, control, 'XYZZ');

  expect(before).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ inputType: 'insertFromPaste', isTrusted: true }),
  );
  await expect.element(textbox).toHaveValue('ABXY');
  expect([control.selectionStart, control.selectionEnd]).toEqual([4, 4]);
  expect(inputs).toEqual(['ABXY']);
  expect(new FormData(form).get('draft')).toBe('ABXY');
});

it('S9 S10 keeps the clipped correction of an assigned draft sharing the paste prefix', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="draft" label="Draft" value="ABCD" maxlength="3"
      maxlength-mode="hard"></ki-textarea></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  const inputs: string[] = [];
  host.addEventListener('input', () => {
    inputs.push(host.value);
  });
  control.select();
  await pasteText(fixture, control, 'ABCXY');

  await expect.element(textbox).toHaveValue('ABC');
  expect([control.selectionStart, control.selectionEnd]).toEqual([3, 3]);
  expect(inputs).toEqual(['ABC']);
  expect(new FormData(form).get('draft')).toBe('ABC');
});

it('S9 preserves a repeated suffix when the browser limits a trusted paste', async () => {
  const fixture = await mount(
    `<form><ki-textarea name="draft" label="Draft" value="ABAB" maxlength="5"
       maxlength-mode="hard"></ki-textarea></form>`,
  );
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await expect.element(textbox).toHaveAttribute('maxlength', '5');
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  control.setSelectionRange(0, 0);
  const inputs = vi.fn();
  host.addEventListener('input', inputs);

  await pasteText(fixture, control, 'ABX');

  await expect.element(textbox).toHaveValue('AABAB');
  expect([control.selectionStart, control.selectionEnd]).toEqual([1, 1]);
  expect(inputs).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ inputType: 'insertFromPaste', isTrusted: true }),
  );
  expect(host.value).toBe('AABAB');
  expect(new FormData(form).get('draft')).toBe('AABAB');
});

it('S14 cannot submit an empty form value while the editor holds an unreported IME update', async (context) => {
  if (server.browser !== 'chromium') markBrowserNotApplicable(context, 'chromium-composition');
  const fixture = await mount(`
      <form><ki-textarea required name="draft" label="Draft"
        maxlength="3" maxlength-mode="hard"></ki-textarea></form>
    `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const submit = vi.fn((event: Event) => {
    event.preventDefault();
  });
  form.addEventListener('submit', submit);
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  const pending = vi.fn();
  control.addEventListener(
    'input',
    (event) => {
      host.maxlength = 2;
      pending(event, control.value, new FormData(form).get('draft'), host.validity.valueMissing);
      form.requestSubmit();
    },
    { capture: true, once: true },
  );

  await commands.textareaComposition('k');

  expect(pending).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ isTrusted: true, isComposing: true }),
    'k',
    '',
    true,
  );
  expect(submit).not.toHaveBeenCalled();

  await commands.textareaComposition('か', true);
  await expect.element(textbox).toHaveValue('か');
  expect(new FormData(form).get('draft')).toBe('か');
  form.requestSubmit();
  expect(submit).toHaveBeenCalledOnce();
});

it('S1 forwards the native composing InputEvent and live value in default mode', async (context) => {
  if (server.browser !== 'chromium') markBrowserNotApplicable(context, 'chromium-composition');
  const fixture = await mount('<ki-textarea label="Draft"></ki-textarea>');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!host) throw new Error('Missing textarea');
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  const editorInputs = vi.fn<(event: Event) => void>();
  const hostInputs = vi.fn<(event: Event, value: string) => void>();
  control.addEventListener('input', editorInputs);
  host.addEventListener('input', (event) => {
    hostInputs(event, host.value);
  });

  await commands.textareaComposition('k');

  expect(editorInputs).toHaveBeenCalledOnce();
  const event = editorInputs.mock.calls[0]?.[0];
  expect(event).toBeInstanceOf(InputEvent);
  expect(event).toMatchObject({
    isTrusted: true,
    isComposing: true,
    inputType: 'insertCompositionText',
  });
  expect(hostInputs).toHaveBeenCalledExactlyOnceWith(event, 'k');

  await commands.textareaComposition('か', true);
  await expect.element(textbox).toHaveValue('か');
  expect(host.value).toBe('か');
  expect(hostInputs.mock.calls.map(([input]) => input)).toEqual(
    editorInputs.mock.calls.map(([input]) => input),
  );
});

it('S13 S20 keeps the reset default when an active native composition finishes late', async (context) => {
  if (server.browser !== 'chromium') markBrowserNotApplicable(context, 'chromium-composition');
  const fixture = await mount(`
      <form><ki-textarea name="draft" label="Draft" value="R" maxlength="3"
        maxlength-mode="hard"></ki-textarea>
        <button type="button">Done</button></form>
      <form><textarea aria-label="Native draft" maxlength="3">R</textarea></form>
    `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const nativeTextbox = page.getByRole('textbox', { name: 'Native draft' });
  const nativeControl = nativeTextbox.element() as HTMLTextAreaElement;
  const nativeForm = nativeControl.form;
  if (!nativeForm) throw new Error('Missing reference textarea form');
  const compositionEnd = ({ data, isTrusted }: CompositionEvent) => ({ data, isTrusted });
  const nativeEnded = vi.fn(compositionEnd);
  nativeControl.value = 'A';
  await nativeTextbox.click();
  nativeControl.setSelectionRange(1, 1);
  nativeControl.addEventListener('compositionend', nativeEnded);
  await commands.textareaComposition('k');
  expect(nativeControl.value).toBe('Ak');
  const nativeReset = vi.fn();
  nativeControl.addEventListener(
    'beforeinput',
    (event) => {
      if (!event.isComposing || event.data !== 'か') return;
      nativeForm.reset();
      nativeReset(event.isTrusted, nativeControl.value);
    },
    { once: true },
  );
  await commands.textareaComposition('か', true);
  expect(nativeReset).toHaveBeenCalledExactlyOnceWith(true, 'R');
  expect(nativeEnded).toHaveBeenCalledOnce();

  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await expect.element(textbox).toHaveValue('R');
  host.value = 'A';
  await expect.element(textbox).toHaveValue('A');
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  control.setSelectionRange(1, 1);
  const editorInputs = vi.fn<(event: Event) => void>();
  const editorDrafts: string[] = [];
  const hostInputs = vi.fn<(event: Event) => void>();
  const ended = vi.fn(compositionEnd);
  const committed: string[] = [];
  control.addEventListener(
    'input',
    (event) => {
      editorInputs(event);
      editorDrafts.push(control.value);
    },
    { capture: true },
  );
  control.addEventListener('compositionend', ended);
  host.addEventListener('input', hostInputs);
  host.addEventListener('change', () => committed.push(host.value));

  await commands.textareaComposition('k');
  await expect.element(textbox).toHaveValue('Ak');
  expect(editorInputs).toHaveBeenCalledOnce();
  expect(hostInputs).toHaveBeenCalledOnce();
  const reset = vi.fn();
  // Reset after the native commit starts but before its pending input is applied.
  control.addEventListener(
    'beforeinput',
    (event) => {
      if (!event.isComposing || event.data !== 'か') return;
      expect(control.value).toBe('Ak');
      expect(ended).not.toHaveBeenCalled();
      form.reset();
      reset(event.isTrusted, control.value, new FormData(form).get('draft'));
    },
    { once: true },
  );

  await commands.textareaComposition('か', true);

  expect(editorInputs).toHaveBeenCalledTimes(2);
  expect(editorInputs).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ isTrusted: true, inputType: 'insertCompositionText' }),
  );
  expect(editorDrafts[1]).toContain('か');
  expect(reset).toHaveBeenCalledExactlyOnceWith(true, 'R', 'R');
  // The browser owns the final composition event and its payload after
  // a synchronous reset. The component must preserve that native event.
  expect(ended.mock.results).toEqual(nativeEnded.mock.results);
  await expect.element(textbox).toHaveValue('R');
  expect(new FormData(form).get('draft')).toBe('R');
  expect(hostInputs.mock.calls).toEqual(editorInputs.mock.calls);
  await page.getByRole('button', { name: 'Done' }).click();
  expect(committed).toEqual([]);

  await textbox.click();
  control.setSelectionRange(1, 1);
  const inputsBeforeTyping = hostInputs.mock.calls.length;
  await userEvent.keyboard('Z');
  await expect.element(textbox).toHaveValue('RZ');
  expect(new FormData(form).get('draft')).toBe('RZ');
  expect(hostInputs).toHaveBeenCalledTimes(inputsBeforeTyping + 1);
  await page.getByRole('button', { name: 'Done' }).click();
  expect(committed).toEqual(['RZ']);
});

it('S9 a script-dispatched paste leaves the value and callbacks unchanged', async () => {
  const fixture = await mount(`
    <ki-textarea label="Notes" value="A" maxlength="3" maxlength-mode="hard"></ki-textarea>
    <button type="button">Done</button>
  `);
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!host) throw new Error('Missing textarea');
  const textbox = page.getByRole('textbox', { name: 'Notes' });
  await textbox.click();
  const control = textbox.element() as HTMLTextAreaElement;
  control.setSelectionRange(1, 1);
  const clipboard = new DataTransfer();
  clipboard.setData('text/plain', 'BCDE');
  const events: string[] = [];
  host.addEventListener('input', () => events.push('input'));
  host.addEventListener('change', () => events.push('change'));
  control.dispatchEvent(
    new ClipboardEvent('paste', {
      clipboardData: clipboard,
      bubbles: true,
      cancelable: true,
      composed: true,
    }),
  );
  await expect.element(textbox).toHaveValue('A');
  await page.getByRole('button', { name: 'Done' }).click();
  expect(host.value).toBe('A');
  expect(events).toEqual([]);
});

it.for([
  ['user paste', undefined, 1],
  ['host replacement', 'XYZ', 0],
  ['host write of the current text', 'ABC', 1],
] as const)('S20 blur commits against the baseline after %s', async ([, assigned, commits]) => {
  const fixture = await mount(`
    <form><ki-textarea name="notes" label="Notes" maxlength="3" maxlength-mode="hard"></ki-textarea>
      <button type="button">Done</button></form>
  `);
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!host) throw new Error('Missing textarea');
  const textbox = page.getByRole('textbox', { name: 'Notes' });
  const committed: string[] = [];
  host.addEventListener('change', () => committed.push(host.value));
  await textbox.click();
  await pasteText(fixture, textbox.element() as HTMLTextAreaElement, 'ABCD');
  await expect.element(textbox).toHaveValue('ABC');
  expect(committed).toEqual([]);
  if (assigned !== undefined) {
    host.value = assigned;
    await expect.element(textbox).toHaveValue(assigned);
  }
  await page.getByRole('button', { name: 'Done' }).click();
  expect(committed).toEqual(commits ? ['ABC'] : []);
});

it('S13 S20 a same-value form reset discards the pending blur commit', async () => {
  const fixture = await mount(`
    <form><ki-textarea name="draft" label="Draft" value="A"></ki-textarea>
      <button type="button">Done</button></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  const change = vi.fn();
  host.addEventListener('change', change);
  const textbox = page.getByRole('textbox', { name: 'Draft' });
  await textbox.click();
  host.value = 'B';
  const control = textbox.element() as HTMLTextAreaElement;
  control.select();
  await userEvent.keyboard('A');
  await expect.element(textbox).toHaveValue('A');

  form.reset();
  await expectFocused(textbox);
  await page.getByRole('button', { name: 'Done' }).click();

  expect(new FormData(form).get('draft')).toBe('A');
  expect(change).not.toHaveBeenCalled();
});

it('S5 keeps the English length error when an inherited or local language changes', async () => {
  const english = 'Shorten the text to fit the character limit.';
  const fixture = await mount(`
    <section lang="en"><form>
      <ki-textarea label="Code" maxlength="3" value="ABCD" name="code"></ki-textarea>
    </form></section>
  `);
  const host = fixture.querySelector<TextField>('ki-textarea');
  const form = fixture.querySelector('form');
  if (!host || !form) throw new Error('Missing textarea form');
  const textbox = page.getByRole('textbox', { name: 'Code' });
  await expect.element(textbox).toBeVisible();
  form.requestSubmit();
  await expect.element(textbox).toHaveAccessibleDescription(english);

  form.lang = 'es-MX';
  expect(host.reportValidity()).toBe(false);
  expect(host.validationMessage).toBe(english);
  await expect.element(textbox).toHaveAccessibleDescription(english);

  host.lang = 'es';
  expect(host.validationMessage).toBe(english);

  host.removeAttribute('lang');
  expect(form.reportValidity()).toBe(false);
  expect(host.validationMessage).toBe(english);
  await expect.element(textbox).toHaveAccessibleDescription(english);
  expect(new FormData(form).get('code')).toBe('ABCD');
});

it('S5 S29 keeps the English maximum error on a Spanish page until the page supplies its own', async () => {
  const english = 'Shorten the text to fit the character limit.';
  const fixture = await mount(`
    <form lang="es-MX"><ki-textarea label="Code" maxlength="3" value="ABCD"
      maxlength-error-text="${english}"></ki-textarea></form>
  `);
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!host) throw new Error('Missing textarea');
  expect(host.validationMessage).toBe(english);

  host.removeAttribute('maxlength-error-text');
  await expect.poll(() => host.validationMessage).toBe(english);
  expect(host.maxlengthErrorText).toBe(english);
  host.maxlengthErrorText = english;
  expect(host.validationMessage).toBe(english);
  expect(host.getAttribute('maxlength-error-text')).toBe(english);
  host.maxlengthErrorText = 'Acorta el texto a {max} caracteres.';
  expect(host.validationMessage).toBe('Acorta el texto a 3 caracteres.');
  expect(host.getAttribute('maxlength-error-text')).toBe('Acorta el texto a {max} caracteres.');
  host.setAttribute('error-text', '  Reduce el texto.  ');
  expect(host.validationMessage).toBe('  Reduce el texto.  ');
});

it('S6 blocks submission with the browser or English minimum error after a short native paste', async () => {
  const fixture = await mount(`
    <form lang="es-MX"><ki-textarea label="Code" name="code" minlength="3" maxlength="3"
      maxlength-mode="hard"></ki-textarea></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>('ki-textarea');
  if (!form || !host) throw new Error('Missing textarea form');
  let submissions = 0;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submissions++;
  });
  const textbox = page.getByRole('textbox', { name: 'Code' });
  const control = textbox.element() as HTMLTextAreaElement;
  await textbox.click();
  await pasteText(fixture, control, 'AB😀');
  await expect.element(textbox).toHaveValue('AB');
  expect(host.validity.tooShort).toBe(true);
  // The browser's own message when it flags the edit, Kimen's English otherwise.
  const message =
    control.validity.tooShort && control.validationMessage
      ? control.validationMessage
      : 'Enter at least 3 characters.';
  expect(host.validationMessage).toBe(message);
  expect(form.checkValidity()).toBe(false);
  form.requestSubmit();
  expect(submissions).toBe(0);
  await expect.element(textbox).toHaveAccessibleDescription(message);

  host.value = 'A\r\nB';
  await expect.element(textbox).toHaveValue('A\nB');
  expect(host.validity.valid).toBe(true);
  form.requestSubmit();
  expect(submissions).toBe(1);
});

it.for(tags)('S6 forwards the native minimum length on %s', async (tag) => {
  const fixture = await mount(`
    <form><${tag} label="Code" name="code" minlength="3"></${tag}></form>
  `);
  const form = fixture.querySelector('form');
  const host = fixture.querySelector<TextField>(tag);
  if (!form || !host) throw new Error('Missing field form');
  const textbox = page.getByRole('textbox', { name: 'Code' });
  await textbox.click();
  expect(form.checkValidity()).toBe(true);
  await userEvent.keyboard('AB');
  expect(host.validity.tooShort).toBe(true);
  expect(form.checkValidity()).toBe(false);
  host.minlength = undefined;
  expect(form.checkValidity()).toBe(true);
});

it.for(themesAndSchemes)(
  'S7 keeps contrasting boundaries and equal focus rings in %s %s',
  async ([theme, scheme]) => {
    themeDocument(theme, scheme);
    const fixture = await mount(
      tags
        .flatMap((tag) =>
          (['default', ...appearances] as const).map(
            (appearance) =>
              `<${tag} label="${tag} ${appearance}" appearance="${appearance}"></${tag}>`,
          ),
        )
        .join(''),
    );

    for (const tag of tags) {
      const reference = fieldOf(fixture, `${tag} default`).field;
      const rings = [];
      for (const appearance of appearances) {
        const host = fixture.querySelector(`${tag}[appearance="${appearance}"]`);
        if (!host) throw new Error('Missing variant');
        const field = part(host, 'field');
        const style = getComputedStyle(field);
        const canvas = surfaceOf(fixture);
        const fill = surfaceOf(field);
        const edge = parseColor(style.borderBlockEndColor);
        const restEdge = bottomEdge(style);
        expect(parseFloat(style.borderBlockEndWidth)).toBeGreaterThan(0);
        const boundaryContrast = contrast(over(edge, canvas), canvas);
        expect(boundaryContrast).toBeGreaterThanOrEqual(3);
        expect(contrast(over(edge, fill), fill)).toBeGreaterThanOrEqual(3);
        if (appearance === 'filled' && theme === 'onmars') {
          expect(edgesOf(style)).toEqual(Array(4).fill(bottomEdge(getComputedStyle(reference))));
          expect(contrast(fill, canvas)).toBeGreaterThan(1);
          expect(contrast(fill, canvas)).toBeLessThan(boundaryContrast);
        }

        part(host, tag === 'ki-input' ? 'input' : 'textarea').focus();
        const ring = ringOf(field);
        expect(ring.outlineStyle).toBe('solid');
        expect(parseFloat(ring.outlineWidth)).toBeGreaterThan(0);
        expect(
          contrast(over(parseColor(ring.outlineColor), canvas), canvas),
        ).toBeGreaterThanOrEqual(3);
        expect(style.transitionDuration).toBe('0s');
        if (theme === 'onmars') {
          expect(bottomEdge(style)).toEqual(restEdge);
        }
        rings.push(ring);
      }
      expect(rings[1]).toEqual(rings[0]);
    }
  },
);
