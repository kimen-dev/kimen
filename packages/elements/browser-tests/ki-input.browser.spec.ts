import '../icons/search.js';
import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:003-ki-input
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineKiCodeInput } from '../dist/components/ki-code-input.js';
import { defineCustomElement as defineKiCombobox } from '../dist/components/ki-combobox.js';
import { defineCustomElement as defineKiDatePicker } from '../dist/components/ki-date-picker.js';
import { defineCustomElement as defineKiIcon } from '../dist/components/ki-icon.js';
import { defineCustomElement } from '../dist/components/ki-input.js';
import { defineCustomElement as defineKiNumberInput } from '../dist/components/ki-number-input.js';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineKiSearch } from '../dist/components/ki-search.js';
import { defineCustomElement as defineKiSelect } from '../dist/components/ki-select.js';
import { defineCustomElement as defineKiTextarea } from '../dist/components/ki-textarea.js';
import { defineCustomElement as defineKiTimeInput } from '../dist/components/ki-time-input.js';
import { expectAccessible, parkPointer } from './axe';
import { repaintedUnderForcedDark } from './color-scheme';
import { reactGuideExample, recordGuideSubmissions } from './doc-react-guide';

type KiInputElement = HTMLElement & {
  disabled: boolean;
  label: string;
  labelHidden: boolean;
  readonly: boolean;
  required: boolean;
  type: string;
  value: string;
};

const STYLE_ID = 'ki-input-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-input-browser-material3-token-style';

beforeAll(() => {
  defineCustomElement();
  defineKiIcon();
  defineKiButton();
  defineKiCodeInput();
  defineKiCombobox();
  defineKiDatePicker();
  defineKiNumberInput();
  defineKiSearch();
  defineKiTextarea();
  defineKiTimeInput();
});

function ensureTokens(): void {
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = tokensCss;
  document.head.append(style);
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.append(style);
}

function cleanup(): void {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
}

async function mount(
  attributes: Partial<
    Record<
      | 'autocomplete'
      | 'custom-error'
      | 'disabled'
      | 'help-text'
      | 'label'
      | 'label-hidden'
      | 'maxlength'
      | 'name'
      | 'placeholder'
      | 'readonly'
      | 'required'
      | 'show-count'
      | 'type'
      | 'value',
      string | boolean
    >
  > = { label: 'Email' },
  parent: ParentNode = document.body,
): Promise<KiInputElement> {
  ensureTokens();
  const el = document.createElement('ki-input') as KiInputElement;
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === 'boolean') {
      el.toggleAttribute(name, value);
    } else {
      el.setAttribute(name, value);
    }
  }
  parent.appendChild(el);
  await customElements.whenDefined('ki-input');
  const deadline = Date.now() + 500;
  while (!el.shadowRoot?.hasChildNodes() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return el;
}

function inputOf(el: KiInputElement): HTMLInputElement | null {
  return el.shadowRoot?.querySelector('input') ?? null;
}

function requireInput(el: KiInputElement): HTMLInputElement {
  const input = inputOf(el);
  expect(input).toBeInstanceOf(HTMLInputElement);
  if (!input) {
    throw new Error('ki-input did not render an internal native input');
  }
  return input;
}

function fieldOf(el: KiInputElement): HTMLElement | null {
  return el.shadowRoot?.querySelector('[part="field"]') ?? null;
}

function requireLabel(el: KiInputElement): HTMLLabelElement {
  const label = el.shadowRoot?.querySelector('label') ?? null;
  expect(label).toBeInstanceOf(HTMLLabelElement);
  if (!label) {
    throw new Error('ki-input did not render its label element');
  }
  return label;
}

function requireField(el: KiInputElement): HTMLElement {
  const field = fieldOf(el);
  expect(field).toBeInstanceOf(HTMLElement);
  if (!field) {
    throw new Error('ki-input did not render a field enclosure');
  }
  return field;
}

const columnLayouts = {
  block: 'display: block',
  flex: 'display: flex; flex-direction: column',
  grid: 'display: grid; grid-template-columns: 1fr',
};

function narrowColumn(layout: keyof typeof columnLayouts): HTMLElement {
  const column = document.createElement('div');
  column.style.cssText = `inline-size: 160px; ${columnLayouts[layout]}`;
  document.body.append(column);
  return column;
}

function expectFieldInColumn(field: Element, column: HTMLElement): void {
  const fieldRect = field.getBoundingClientRect();
  const columnRect = column.getBoundingClientRect();
  expect(fieldRect.width).toBeGreaterThan(0);
  expect(fieldRect.left).toBeGreaterThanOrEqual(columnRect.left);
  expect(fieldRect.right).toBeLessThanOrEqual(columnRect.right);
}

function preferredFieldWidth(input: HTMLInputElement, field: HTMLElement): number {
  // Measure the native default width with this theme's font on this engine.
  const reference = document.createElement('input');
  const inputStyle = getComputedStyle(input);
  Object.assign(reference.style, {
    fontFamily: inputStyle.fontFamily,
    fontSize: inputStyle.fontSize,
    fontWeight: inputStyle.fontWeight,
    paddingInline: inputStyle.paddingInline,
    border: '0',
    position: 'absolute',
    visibility: 'hidden',
  });
  document.body.append(reference);
  const inputWidth = reference.getBoundingClientRect().width;
  reference.remove();

  const fieldStyle = getComputedStyle(field);
  return (
    inputWidth +
    Number.parseFloat(fieldStyle.paddingInlineStart) +
    Number.parseFloat(fieldStyle.paddingInlineEnd) +
    Number.parseFloat(fieldStyle.borderInlineStartWidth) +
    Number.parseFloat(fieldStyle.borderInlineEndWidth)
  );
}

function submitButton(): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = 'Submit';
  return button;
}

/**
 * Make the next computed-style read a REST read. The fidelity pass gave the
 * field hover paint and state transitions, so one frame is not enough: the
 * pointer may be resting where the field lays out (its position persists
 * across spec files, and the floating label shifts the field under it on
 * focus), and a state flip read mid-transition reports a colour between two
 * tokens that matches neither. Park the pointer, then wait out every finite
 * animation — walking shadow roots, because in this Chromium
 * `getAnimations({subtree: true})` does not cross the shadow boundary.
 */
async function waitForStyles(): Promise<void> {
  await parkPointer();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const deadline = Date.now() + 4000;
  // A calm streak of two checks two frames apart: a transition triggered by a
  // late Stencil re-render (custom props resolving on the second pass) can
  // START after a first clean check, and a read taken then lands mid-tween.
  let calm = false;
  for (;;) {
    const found = new Set<Animation>();
    const collect = (element: Element): void => {
      for (const animation of element.getAnimations({ subtree: true })) {
        found.add(animation);
      }
    };
    collect(document.body);
    const walk = (node: ParentNode): void => {
      for (const element of node.querySelectorAll('*')) {
        const shadow = element.shadowRoot;
        if (shadow !== null) {
          for (const child of shadow.children) {
            collect(child);
          }
          walk(shadow);
        }
      }
    };
    walk(document.body);
    const running = [...found].filter(
      (animation) =>
        animation.playState === 'running' && animation.effect?.getTiming().iterations !== Infinity,
    );
    if (Date.now() >= deadline) {
      return;
    }
    if (running.length === 0) {
      if (calm) {
        return;
      }
      calm = true;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      continue;
    }
    calm = false;
    // Bounded wait: `finished` can stall forever when an animation sticks in
    // `running` (loaded-CI observation, issue #105); an unbounded await here
    // skips the deadline re-check. Race against the remaining budget.
    await Promise.race([
      Promise.allSettled(running.map((animation) => animation.finished)),
      new Promise((resolve) => setTimeout(resolve, Math.max(0, deadline - Date.now()))),
    ]);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

describe('ki-input in a real browser', () => {
  it('S1 real typing updates value and emits composed input events', async () => {
    cleanup();
    const el = await mount({ label: 'Email' });
    const input = requireInput(el);
    const inputEvents: Event[] = [];
    el.addEventListener('input', (event) => inputEvents.push(event));

    await userEvent.type(input, 'ada@example.com');

    expect(el.value).toBe('ada@example.com');
    expect(input.value).toBe('ada@example.com');
    expect(inputEvents.length).toBeGreaterThan(0);
    expect(inputEvents.every((event) => event.composed)).toBe(true);
  });

  it('S2 committing an edit reports one composed change with the final value', async () => {
    cleanup();
    const el = await mount({ label: 'Email' });
    const input = requireInput(el);
    const changes: Event[] = [];
    el.addEventListener('change', (event) => changes.push(event));

    await userEvent.type(input, 'ada@example.com');
    input.blur();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(changes).toHaveLength(1);
    expect(changes[0]?.composed).toBe(true);
    expect(el.value).toBe('ada@example.com');
  });

  it('S3 disabled input accepts no entry', async () => {
    cleanup();
    const el = await mount({ disabled: true, label: 'Email' });
    const input = requireInput(el);

    await userEvent.type(input, 'ada@example.com').catch(() => undefined);

    expect(el.value).toBe('');
    expect(input.value).toBe('');
  });

  it('S4 readonly input keeps its value under edit attempts', async () => {
    cleanup();
    const el = await mount({ label: 'Membership ID', readonly: true, value: 'KMN-0042' });
    const input = requireInput(el);

    await userEvent.type(input, 'CHANGED').catch(() => undefined);

    expect(el.value).toBe('KMN-0042');
    expect(input.value).toBe('KMN-0042');
  });

  it('S5 password entry is obscured while value returns plain text', async () => {
    cleanup();
    const el = await mount({ label: 'Password', type: 'password' });
    const input = requireInput(el);

    await userEvent.type(input, 'correct horse battery');

    expect(input.type).toBe('password');
    expect(el.value).toBe('correct horse battery');
  });

  it('S6 unknown type behaves as a plain text field', async () => {
    cleanup();
    const el = await mount({ label: 'Email', type: 'number' });
    const input = requireInput(el);

    expect(input.type).toBe('text');
  });

  it('S7 Tab reaches the field and shows a visible focus indication', async () => {
    cleanup();
    const el = await mount({ label: 'Email' });
    const input = requireInput(el);
    const field = requireField(el);
    await waitForStyles();
    const restBorder = getComputedStyle(field).borderBlockEndColor;

    await userEvent.keyboard('{Tab}');
    await waitForStyles();

    expect(el.shadowRoot?.activeElement).toBe(input);
    // Double mechanism (patrón V.1 §2.5): Focus/primary glow + outline ring.
    await expect.poll(() => getComputedStyle(field).boxShadow).not.toBe('none');
    expect(getComputedStyle(field).outlineStyle).not.toBe('none');
    // MarsUI Input_field active (12022:7132): the border STAYS the rest
    // hairline — focus must not swap it to an opaque brand line.
    expect(getComputedStyle(field).borderBlockEndColor).toBe(restBorder);
  });

  it('S22 Tab reaches a readonly field with the same visible focus indication', async () => {
    cleanup();
    const el = await mount({ label: 'Membership ID', readonly: true, value: 'KMN-0042' });
    const input = requireInput(el);
    const field = requireField(el);

    await userEvent.keyboard('{Tab}');
    await waitForStyles();

    expect(el.shadowRoot?.activeElement).toBe(input);
    const focused = getComputedStyle(field);
    expect(`${focused.outlineStyle} ${focused.boxShadow}`).not.toBe('none none');
  });

  it('S9 exposes a named text field to the accessibility tree', async () => {
    cleanup();
    await mount({ label: 'Email' });

    await expect.element(page.getByRole('textbox', { name: 'Email' })).toBeInTheDocument();
  });

  it('S33 hiding labels preserves the entry areas, help, error, and counts', async () => {
    cleanup();
    const help = await mount({
      label: 'Filter orders',
      'help-text': 'Use an order number',
      maxlength: '20',
      'show-count': true,
      value: '12',
    });
    const invalid = await mount({
      label: 'Filter customers',
      'custom-error': 'Customer number not found',
      maxlength: '20',
      'show-count': true,
      value: '345',
    });
    const error = page.getByText('Customer number not found', { exact: true });
    await expect.element(error).toBeVisible();

    for (const el of [help, invalid]) {
      const fieldHeight = requireField(el).getBoundingClientRect().height;
      const totalHeight = el.getBoundingClientRect().height;
      const label = requireLabel(el);
      expect(label.hasAttribute('class')).toBe(false);
      expect(getComputedStyle(label).clipPath).toBe('none');

      el.labelHidden = true;

      await expect.poll(() => el.hasAttribute('label-hidden')).toBe(true);
      await expect.poll(() => getComputedStyle(label).clipPath).toBe('inset(50%)');
      expect(el.getBoundingClientRect().height).toBeLessThan(totalHeight);
      expect(requireField(el).getBoundingClientRect().height).toBe(fieldHeight);
    }

    await expect.element(page.getByText('Use an order number', { exact: true })).toBeVisible();
    await expect.element(error).toBeVisible();
    await expect.element(page.getByText('2 / 20', { exact: true })).toBeVisible();
    await expect.element(page.getByText('3 / 20', { exact: true })).toBeVisible();
  });

  it.each([
    ['light', 'light', 'no-preference'],
    ['dark', 'dark', 'no-preference'],
    ['more contrast', 'light', 'more'],
  ] as const)(
    'S34 a hidden label names the search field and passes axe in %s',
    async (_, scheme, contrast) => {
      cleanup();
      const { accessibilityTree, ariaSnapshot, emulateReducedMotion } = commands as unknown as {
        accessibilityTree: () => Promise<readonly { role: string; name: string }[] | null>;
        ariaSnapshot: (selector: string) => Promise<string>;
        emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
      };
      const root = document.documentElement;
      try {
        await emulateReducedMotion('reduce');
        root.setAttribute('data-ki-color-scheme', scheme);
        root.setAttribute('data-ki-contrast', contrast);
        const main = document.createElement('main');
        main.style.backgroundColor = 'var(--ki-surface-s0)';
        document.body.append(main);
        // The table-filter example of the docs: a search glyph in start.
        const icon = document.createElement('ki-icon');
        icon.slot = 'start';
        icon.setAttribute('name', 'search');
        icon.setAttribute('aria-hidden', 'true');
        const el = await mount(
          {
            type: 'search',
            label: 'Filter orders',
            'label-hidden': true,
            placeholder: 'Order number',
          },
          main,
        );
        el.append(icon);
        const label = requireLabel(el);

        // Out of view, yet still rendered (never display: none) and still the
        // native input's own label, so every engine names the field from it.
        await expect
          .poll(() => getComputedStyle(label).clipPath, { message: 'the label is out of view' })
          .toBe('inset(50%)');
        expect(label.getClientRects()).toHaveLength(1);
        expect([...(requireInput(el).labels ?? [])]).toEqual([label]);
        await expect
          .poll(() => ariaSnapshot('ki-input[label-hidden] input'))
          .toBe('- searchbox "Filter orders"');
        if (navigator.userAgent.includes('Chrome/')) {
          // The engine's own tree (CDP exists on Chromium alone).
          const nodes = await accessibilityTree();
          expect(nodes?.filter(({ role }) => role === 'searchbox').map(({ name }) => name)).toEqual(
            ['Filter orders'],
          );
        }
        await expectAccessible(main);
      } finally {
        cleanup();
        root.removeAttribute('data-ki-contrast');
        await emulateReducedMotion(null);
      }
    },
  );

  // Review round 1 (Critical-1): slotted adornments must NEVER join the
  // control's accessible name — the label is the name, exactly (FR-002).
  it('S9 keeps the accessible name equal to the label with slotted text affixes', async () => {
    cleanup();
    const el = await mount({ label: 'Email' });
    const start = document.createElement('span');
    start.slot = 'start';
    start.textContent = 'https://';
    const end = document.createElement('span');
    end.slot = 'end';
    end.textContent = '.example.com';
    el.append(start, end);
    await new Promise((resolve) => requestAnimationFrame(resolve));

    await expect.element(page.getByRole('textbox', { name: 'Email' })).toBeInTheDocument();
    expect(requireLabel(el).textContent.trim()).toBe('Email');

    // Harness audit (fidelity pass): affix text renders at the cell type
    // scale (13/24) in the muted label emphasis — never the host page's
    // metrics (16px page-font text beside a 13px field).
    const affixStyles = getComputedStyle(start);
    expect(affixStyles.fontSize).toBe('13px');
    expect(affixStyles.lineHeight).toBe('24px');
    expect(affixStyles.color).toBe(getComputedStyle(requireLabel(el)).color);
  });

  // Review round 1 (Minor-7): S19's visibility observable belongs in the
  // authoritative browser suite, not only mock-doc.
  it('S19 renders the label visibly on screen', async () => {
    cleanup();
    const el = await mount({ label: 'Email' });
    const label = requireLabel(el);
    const computed = getComputedStyle(label);
    expect(computed.display).not.toBe('none');
    expect(computed.visibility).not.toBe('hidden');
    expect(label.getBoundingClientRect().height).toBeGreaterThan(0);

    // MarsUI Input_label 12021:6068: 13/20 semibold row with 2px (Space/xxs)
    // inline padding.
    expect(computed.fontSize).toBe('13px');
    expect(computed.lineHeight).toBe('20px');
    expect(computed.fontWeight).toBe('600');
    expect(computed.paddingInlineStart).toBe('2px');
    expect(computed.paddingInlineEnd).toBe('2px');
  });

  // Pixel-fidelity pin (MarsUI Input_field master 12022:7132, not
  // scenario-traced): md cell is 40px min-height with 10px inline padding and
  // a 1px hairline border; the text wrap adds 4px inline padding so the
  // icon-to-text distance reads 8px.
  it('pins the MarsUI Input_field md cell geometry', async () => {
    cleanup();
    const el = await mount({ label: 'Email' });
    const field = requireField(el);
    const input = requireInput(el);
    await waitForStyles();

    const fieldStyles = getComputedStyle(field);
    expect(Math.round(field.getBoundingClientRect().height)).toBe(40);
    expect(fieldStyles.paddingInlineStart).toBe('10px');
    expect(fieldStyles.paddingInlineEnd).toBe('10px');
    expect(fieldStyles.borderBlockEndWidth).toBe('1px');

    const inputStyles = getComputedStyle(input);
    expect(inputStyles.paddingInlineStart).toBe('4px');
    expect(inputStyles.paddingInlineEnd).toBe('4px');
  });

  // Review round 1 (Minor-7): S20's silence contract verified in a real
  // browser — programmatic assignment emits neither input nor change.
  it('S20 stays silent on programmatic value assignment in a real browser', async () => {
    cleanup();
    const el = await mount({ label: 'Email', value: 'first' });
    const events: string[] = [];
    el.addEventListener('input', () => events.push('input'));
    el.addEventListener('change', () => events.push('change'));

    el.value = 'second';
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(requireInput(el).value).toBe('second');
    expect(events).toEqual([]);
  });

  it('S10 exposes required state to assistive technology', async () => {
    cleanup();
    await mount({ label: 'Email', required: true });

    await expect
      .element(page.getByRole('textbox', { name: 'Email' }))
      .toHaveAttribute('required', '');
  });

  it('S11 exposes disabled state as unavailable', async () => {
    cleanup();
    const el = await mount({ disabled: true, label: 'Email' });
    const input = requireInput(el);

    expect(input).toHaveProperty('disabled', true);
  });

  it('S23 placeholder never becomes the accessible name', async () => {
    cleanup();
    await mount({ label: 'Email', placeholder: 'name@example.com' });

    await expect.element(page.getByRole('textbox', { name: 'Email' })).toBeInTheDocument();
    await expect
      .element(page.getByRole('textbox', { name: 'name@example.com' }))
      .not.toBeInTheDocument();
  });

  it('S24 exposes readonly state to assistive technology', async () => {
    cleanup();
    const el = await mount({ label: 'Membership ID', readonly: true });
    const input = requireInput(el);

    expect(input).toHaveProperty('readOnly', true);
  });

  it('S25 forwards autocomplete to the internal entry control', async () => {
    cleanup();
    const el = await mount({ autocomplete: 'email', label: 'Email' });
    const input = requireInput(el);

    expect(input.getAttribute('autocomplete')).toBe('email');
  });

  it('S9 has zero axe violations across the type and state matrix', async () => {
    cleanup();
    const main = document.createElement('main');
    document.body.append(main);
    const types = ['text', 'email', 'password', 'url', 'tel', 'search'] as const;
    const states = [{}, { disabled: true }, { readonly: true }, { required: true }] as const;
    for (const type of types) {
      for (const state of states) {
        await mount({ label: `${type} field`, type, ...state }, main);
      }
    }

    await expectAccessible(document.body);
  });

  it('S12 submitted FormData contains the field name and value', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    await mount({ label: 'Email', name: 'email', value: 'ada@example.com' }, form);
    let submittedData: Record<string, string> | undefined;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submittedData = Object.fromEntries(
        [...new FormData(form)].map(([name, value]) => [
          name,
          value instanceof File ? value.name : value,
        ]),
      );
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submittedData).toEqual({ email: 'ada@example.com' });
  });

  it('S8: the React guide free search submits one named GET query', async () => {
    cleanup();
    ensureTokens();
    const surface = document.createElement('main');
    surface.innerHTML = reactGuideExample('<ki-input label="Search the catalog"');
    document.body.append(surface);
    const form = surface.querySelector('form');
    if (!form) throw new Error('Missing free search form');
    const submissions = recordGuideSubmissions(form);
    const submitters: (HTMLElement | null)[] = [];
    form.addEventListener('submit', (event) => {
      submitters.push(event.submitter);
    });
    const formLocator = page.elementLocator(form);
    const field = formLocator.getByRole('searchbox', { name: 'Search the catalog' });
    const search = await formLocator.getByRole('button', { name: 'Search' }).findElement();

    expect(form.method).toBe('get');
    expect(new URL(form.action).pathname).toBe('/catalog');
    await field.fill('science fiction');
    await userEvent.keyboard('{Enter}');
    expect(submitters).toEqual([search]);
    expect(submissions.map((data) => Array.from(data))).toEqual([[['q', 'science fiction']]]);
  });

  it('S8 Enter inside the focused field submits its form', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount({ label: 'Email', name: 'email', value: 'ada@example.com' }, form);
    const input = requireInput(el);
    let submissions = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions += 1;
    });

    input.focus();
    await userEvent.keyboard('{Enter}');
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submissions).toBe(1);
  });

  it.each(['text', 'number'])(
    'S8 Enter from the %s field in a mixed buttonless form commits the number without submitting',
    async (source) => {
      cleanup();
      const form = document.createElement('form');
      form.innerHTML = `
        <ki-input label="Email" name="email"></ki-input>
        <ki-number-input label="Amount" name="amount" value="10" max="40"></ki-number-input>`;
      document.body.append(form);
      let submissions = 0;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        submissions += 1;
      });

      await page.getByRole('spinbutton', { name: 'Amount' }).fill('42');
      if (source === 'text') await page.getByRole('textbox', { name: 'Email' }).click();
      await userEvent.keyboard('{Enter}');

      await expect.poll(() => new FormData(form).get('amount')).toBe('40');
      expect(submissions).toBe(0);
    },
  );

  it.each(['text', 'time'])(
    'S8 Enter from the %s field commits the time without submitting a mixed buttonless form',
    async (source) => {
      cleanup();
      const form = document.createElement('form');
      form.innerHTML = `
        <ki-input label="Email" name="email"></ki-input>
        <ki-time-input label="Start time" name="start" lang="en-GB"></ki-time-input>`;
      document.body.append(form);
      let submissions = 0;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        submissions += 1;
      });

      await page.getByRole('combobox', { name: 'Start time' }).fill('9:17');
      if (source === 'text') await page.getByRole('textbox', { name: 'Email' }).click();
      await userEvent.keyboard('{Enter}');

      await expect.poll(() => new FormData(form).get('start')).toBe('09:17');
      expect(submissions).toBe(0);
    },
  );

  it('S8 Enter in a mixed buttonless form commits the verification code without submitting', async () => {
    cleanup();
    const form = document.createElement('form');
    form.innerHTML = `
      <ki-input label="Email" name="email"></ki-input>
      <ki-code-input label="Verification code" name="code"></ki-code-input>`;
    document.body.append(form);
    let submissions = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions += 1;
    });

    await page.getByRole('textbox', { name: 'Verification code' }).fill('042911');
    await userEvent.keyboard('{Enter}');

    expect(new FormData(form).get('code')).toBe('042911');
    expect(submissions).toBe(0);
  });

  it.each([
    {
      tag: 'ki-date-picker',
      markup:
        '<ki-date-picker label="Field" name="value" locale="en-GB" value="2026-11-12"></ki-date-picker>',
      input: '18/11/2026',
      value: '2026-11-18',
    },
    {
      tag: 'ki-combobox',
      markup:
        '<ki-combobox label="Field" name="value" value="a"><ki-option value="a">Alpha</ki-option></ki-combobox>',
      input: '',
      value: 'a',
    },
  ])(
    'S8 Enter submits when $tag is the only blocking field',
    async ({ tag, markup, input, value }) => {
      cleanup();
      const form = document.createElement('form');
      form.innerHTML = markup;
      document.body.append(form);
      const submissions: (FormDataEntryValue | null)[] = [];
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        submissions.push(new FormData(form).get('value'));
      });
      const field = form.querySelector(tag);
      await expect.poll(() => field?.shadowRoot?.querySelector('input')).toBeTruthy();
      const editor = field?.shadowRoot?.querySelector('input');
      editor?.focus();
      if (input) editor?.select();
      if (input) await userEvent.keyboard(input);
      await userEvent.keyboard('{Enter}');
      expect(submissions).toEqual([value]);
    },
  );

  it.each<{
    description: string;
    fields: [string, Record<string, string>][];
    external?: boolean;
    submits: boolean;
  }>([
    { description: 'email', fields: [['input', { type: 'email' }]], submits: false },
    {
      description: 'disabled number',
      fields: [['input', { type: 'number', disabled: '' }]],
      submits: false,
    },
    {
      description: 'readonly password',
      fields: [['input', { type: 'password', readonly: '' }]],
      submits: false,
    },
    { description: 'invalid type', fields: [['input', { type: 'invalid' }]], submits: false },
    {
      description: 'externally associated search field',
      fields: [['input', { type: 'search', form: 'implicit-owner' }]],
      external: true,
      submits: false,
    },
    {
      description: 'second Kimen input',
      fields: [['ki-input', { label: 'Backup email' }]],
      submits: false,
    },
    ...[
      'ki-code-input',
      'ki-combobox',
      'ki-date-picker',
      'ki-number-input',
      'ki-search',
      'ki-time-input',
    ].map((tag) => ({
      description: tag,
      fields: [[tag, { label: 'Second field' }]] satisfies [string, Record<string, string>][],
      submits: false,
    })),
    {
      description: 'externally associated Kimen number input',
      fields: [['ki-number-input', { form: 'implicit-owner' }]],
      external: true,
      submits: false,
    },
    {
      description: 'field owned by another form',
      fields: [['input', { type: 'text', form: 'different-owner' }]],
      submits: true,
    },
    {
      description: 'Kimen number input owned by another form',
      fields: [['ki-number-input', { form: 'different-owner' }]],
      submits: true,
    },
    {
      description: 'checkbox, range and multiline fields',
      fields: [
        ['input', { type: 'checkbox' }],
        ['input', { type: 'range' }],
        ['textarea', {}],
        ['ki-textarea', {}],
      ],
      submits: true,
    },
    {
      description: 'hidden fields named like form members',
      fields: [
        ['input', { type: 'hidden', name: 'getRootNode' }],
        ['input', { type: 'hidden', name: 'requestSubmit' }],
        ['input', { type: 'hidden', name: 'elements' }],
      ],
      submits: true,
    },
  ])(
    'S8 counts only owned blocking fields without a submit button: $description',
    async (scenario) => {
      cleanup();
      const form = document.createElement('form');
      form.id = 'implicit-owner';
      const otherForm = document.createElement('form');
      otherForm.id = 'different-owner';
      document.body.append(form, otherForm);
      const input = requireInput(await mount({ label: 'Email' }, form));
      for (const [tag, attributes] of scenario.fields) {
        const field = document.createElement(tag);
        for (const [name, value] of Object.entries(attributes)) field.setAttribute(name, value);
        if (scenario.external) form.before(field);
        else form.append(field);
      }

      const submitters: (HTMLElement | null)[] = [];
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        submitters.push(event.submitter);
      });
      input.focus();
      await userEvent.keyboard('{Enter}');
      expect(submitters).toEqual(scenario.submits ? [null] : []);
    },
  );

  it.each([
    { state: 'disabled', action: '<button id="save" disabled>Save</button>', submits: false },
    {
      state: 'fieldset-disabled',
      action: '<fieldset disabled><button id="save" type="submit">Save</button></fieldset>',
      submits: false,
    },
    { state: 'enabled', action: '<button id="save">Save</button>', submits: true },
    { state: 'outside the form', action: '', submits: true },
  ])(
    'S8 Enter follows the native input with a default button that is $state',
    async ({ action, submits }) => {
      for (const native of [true, false]) {
        cleanup();
        const fixture = document.createElement('div');
        fixture.innerHTML = `
        ${action === '' ? '<button id="save" form="edit">Save</button>' : ''}
        <form id="edit">
          ${action === '' ? '<button type="submit" form="other">Different form</button>' : ''}
          ${action}
          <button type="submit">Save later</button>
        </form>
        <form id="other"></form>
      `;
        document.body.append(fixture);
        const form = fixture.querySelector<HTMLFormElement>('#edit');
        const button = fixture.querySelector<HTMLButtonElement>('#save');
        if (!form || !button) throw new Error('Missing implicit submission fixture');
        const events: (string | HTMLElement | null)[] = [];
        button.addEventListener('click', () => events.push('click'));
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          events.push(event.submitter);
        });

        const input = native
          ? form.appendChild(document.createElement('input'))
          : requireInput(await mount({ label: 'Email', name: 'email' }, form));
        input.focus();
        await userEvent.keyboard('{Enter}');

        expect(events, native ? 'native input' : 'ki-input').toEqual(
          submits ? ['click', button] : [],
        );
      }
    },
  );

  it.each([
    { disabled: true, source: 'text', shadow: '' },
    { disabled: false, source: 'text', shadow: '' },
    { disabled: true, source: 'number', shadow: '' },
    { disabled: false, source: 'number', shadow: '' },
    { disabled: false, source: 'number', shadow: 'append' },
    { disabled: false, source: 'number', shadow: 'requestSubmit' },
    { disabled: false, source: 'number', shadow: 'submit' },
  ])(
    'S8 Enter from $source respects a sole Kimen submit action (disabled: $disabled, shadow: $shadow)',
    async ({ disabled, source, shadow }) => {
      cleanup();
      const form = document.createElement('form');
      form.innerHTML = `<ki-button type="submit" name="action" value="save" ${disabled ? 'disabled' : ''}>Save</ki-button>`;
      document.body.append(form);
      if (source === 'number') {
        form.insertAdjacentHTML(
          'beforeend',
          '<ki-number-input name="amount" label="Amount" max="40"></ki-number-input>',
        );
        await page.getByRole('spinbutton', { name: 'Amount' }).fill('42');
      } else {
        requireInput(await mount({ label: 'Email', name: 'email' }, form)).focus();
      }
      if (shadow) {
        form.insertAdjacentHTML('beforeend', `<input type="hidden" name="${shadow}">`);
      }
      const button = form.querySelector('ki-button');
      if (!button) throw new Error('Missing Kimen submit action');
      await expect.poll(() => button.shadowRoot?.querySelector('button')?.disabled).toBe(disabled);
      const clicks: MouseEvent[] = [];
      const submissions: (FormDataEntryValue | null)[][] = [];
      button.addEventListener('click', (event) => clicks.push(event));
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const values = new FormData(form, event.submitter);
        submissions.push([values.get('action'), values.get('amount')]);
      });

      await userEvent.keyboard('{Enter}');

      expect(clicks).toHaveLength(disabled ? 0 : 1);
      expect(submissions).toEqual(disabled ? [] : [['save', source === 'number' ? '40' : null]]);
    },
  );

  it('S10 a same-task required change blocks submission (validity mirrored immediately)', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    const el = await mount({ label: 'Email', name: 'email' }, form);
    let submissions = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions += 1;
    });

    // Constraint change and submit in the SAME task — validity must be current.
    el.required = true;
    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submissions).toBe(0);
    expect(requireInput(el).validity.valueMissing).toBe(true);
  });

  it('S11 disabling a failed required field clears the user-invalid affordance', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    const el = await mount({ label: 'Email', name: 'email', required: true }, form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });
    form.reportValidity();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(el.matches(':state(user-invalid)')).toBe(true);

    el.disabled = true;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(el.matches(':state(user-invalid)')).toBe(false);
  });

  it('S13 reset restores the attribute-declared initial value', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount({ label: 'Email', name: 'email', value: 'ada@example.com' }, form);
    const input = requireInput(el);

    await userEvent.clear(input);
    await userEvent.type(input, 'grace@example.com');
    form.reset();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(el.value).toBe('ada@example.com');
    expect(input.value).toBe('ada@example.com');
  });

  it('S14 empty required field blocks submission and reports invalid', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    const el = await mount({ label: 'Email', name: 'email', required: true }, form);
    let submissions = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions += 1;
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submissions).toBe(0);
    expect(el.matches(':invalid')).toBe(true);
  });

  it('S21 invalid appearance appears only after a blocked submission attempt', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    const el = await mount({ label: 'Email', name: 'email', required: true }, form);
    const field = requireField(el);
    await waitForStyles();
    const initialBorder = getComputedStyle(field).borderBlockEndColor;

    form.requestSubmit();
    await waitForStyles();

    await expect.poll(() => getComputedStyle(field).borderBlockEndColor).not.toBe(initialBorder);
    // MarsUI Input_field danger: persistent Focus/danger ring while
    // user-invalid (token-wave --ki-input-invalid-ring).
    await expect.poll(() => getComputedStyle(field).boxShadow).not.toBe('none');
  });

  it('S15 disabled fieldset removes the entry from FormData', async () => {
    cleanup();
    const form = document.createElement('form');
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    form.append(fieldset, submitButton());
    document.body.append(form);
    await mount({ label: 'Email', name: 'email', value: 'ada@example.com' }, fieldset);
    let submittedData: Record<string, string> | undefined;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submittedData = Object.fromEntries(
        [...new FormData(form)].map(([name, value]) => [
          name,
          value instanceof File ? value.name : value,
        ]),
      );
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submittedData).toEqual({});
  });

  it('S26 readonly field still submits its value', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    await mount({ label: 'Membership ID', name: 'id', readonly: true, value: 'KMN-0042' }, form);
    let submittedData: Record<string, string> | undefined;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submittedData = Object.fromEntries(
        [...new FormData(form)].map(([name, value]) => [
          name,
          value instanceof File ? value.name : value,
        ]),
      );
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submittedData).toEqual({ id: 'KMN-0042' });
  });

  it('S27 empty readonly required field does not block submission', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    await mount({ label: 'Membership ID', name: 'id', readonly: true, required: true }, form);
    let submissions = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions += 1;
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submissions).toBe(1);
  });

  it('S26 initializes a readonly email with a mismatched value without reporting an error', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const errors = vi.spyOn(console, 'error');
    try {
      const el = await mount(
        { label: 'Membership ID', name: 'id', readonly: true, type: 'email', value: 'KMN-0042' },
        form,
      );
      await expect
        .element(page.getByRole('textbox', { name: 'Membership ID' }))
        .toHaveValue('KMN-0042');
      expect(errors).not.toHaveBeenCalled();
      expect(form.checkValidity()).toBe(true);
      expect(new FormData(form).get('id')).toBe('KMN-0042');

      el.readonly = false;
      await expect.poll(() => form.checkValidity()).toBe(false);
      el.disabled = true;
      await expect.poll(() => form.checkValidity()).toBe(true);
      expect(new FormData(form).has('id')).toBe(false);
      el.disabled = false;
      await expect.poll(() => form.checkValidity()).toBe(false);
      el.readonly = true;
      await expect.poll(() => form.checkValidity()).toBe(true);
      expect(errors).not.toHaveBeenCalled();
    } finally {
      errors.mockRestore();
    }
  });

  it('S28 email kind mismatch blocks submission and reports invalid', async () => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    const el = await mount(
      { label: 'Email', name: 'email', type: 'email', value: 'not-an-email' },
      form,
    );
    let submissions = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions += 1;
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(submissions).toBe(0);
    expect(el.matches(':invalid')).toBe(true);
  });

  it.each([
    ['example.test/path', false],
    ['https://example.test:99999', false],
    ['https://example.test/path', true],
    ['mailto:team@example.test', true],
  ])('S28 submits a URL only when it is absolute and valid (%s)', async (value, valid) => {
    cleanup();
    const form = document.createElement('form');
    form.append(submitButton());
    document.body.append(form);
    const field = await mount({ label: 'Site', name: 'site', type: 'url', value }, form);
    const submissions: FormDataEntryValue[] = [];
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions.push(...new FormData(form).getAll('site'));
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(field.matches(':invalid')).toBe(!valid);
    expect(submissions).toEqual(valid ? [value] : []);
  });

  it('S16 material3 restyles the field through component tokens alone', async () => {
    cleanup();
    ensureTokens();
    const onmars = await mount({ label: 'Email' });
    const onmarsField = requireField(onmars);
    await waitForStyles();
    const onmarsBg = getComputedStyle(onmarsField).backgroundColor;
    const onmarsBlockStart = getComputedStyle(onmarsField).borderBlockStartWidth;
    onmars.remove();

    ensureMaterial3Tokens();
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    const material = await mount({ label: 'Email' });
    const materialField = requireField(material);
    await waitForStyles();
    const materialStyles = getComputedStyle(materialField);

    expect(materialStyles.backgroundColor).not.toBe(onmarsBg);
    expect(materialStyles.borderBlockStartWidth).toBe('0px');
    expect(materialStyles.borderBlockEndWidth).not.toBe('0px');
    expect(materialStyles.borderBlockStartWidth).not.toBe(onmarsBlockStart);
  });

  it('S17 honors a forced dark scheme: the field surface and its label repaint', async () => {
    cleanup();
    ensureTokens();
    const el = await mount({ label: 'Email' });
    await waitForStyles();

    expect(await repaintedUnderForcedDark(el)).toEqual(expect.arrayContaining(['field', 'label']));
  });

  it('S18 start and end adornments follow the document writing direction', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount({ label: 'Search', type: 'search' });
    const start = document.createElement('span');
    start.slot = 'start';
    start.textContent = 'A';
    const end = document.createElement('span');
    end.slot = 'end';
    end.textContent = 'Z';
    el.prepend(start);
    el.append(end);
    await waitForStyles();

    const startRect = start.getBoundingClientRect();
    const endRect = end.getBoundingClientRect();
    expect(startRect.left, 'start leads under RTL').toBeGreaterThan(endRect.left);
  });
});

describe('narrow form columns (#348)', () => {
  beforeAll(() => {
    defineKiOption();
    defineKiSelect();
    ensureTokens();
    ensureMaterial3Tokens();
  });

  describe.each(['onmars', 'material3'])('%s', (theme) => {
    beforeEach(() => {
      cleanup();
      document.documentElement.setAttribute('data-ki-theme', theme);
    });
    afterEach(cleanup);

    const layouts = ['grid', 'flex', 'block'] as const;

    describe.each(layouts)('%s column', (layout) => {
      it.each([
        {
          control: 'ki-input without an end adornment',
          html: '<ki-input label="Start time" value="09:30"></ki-input>',
          part: 'field',
        },
        {
          control: 'ki-input with an end adornment',
          html: `<ki-input label="Start time" value="09:30">
            <span slot="end" aria-hidden="true">AM</span>
          </ki-input>`,
          part: 'field',
        },
        {
          control: 'ki-textarea',
          html: '<ki-textarea label="Notes" value="Bring a pen"></ki-textarea>',
          part: 'field',
        },
        {
          control: 'ki-select',
          html: '<ki-select label="Day" value="mon"><ki-option value="mon">Monday</ki-option></ki-select>',
          part: 'trigger',
        },
      ])('keeps $control inside 160 px', async ({ html, part }) => {
        const column = narrowColumn(layout);
        column.innerHTML = html;
        const findField = () =>
          column.firstElementChild?.shadowRoot?.querySelector(`[part="${part}"]`);

        await expect.poll(findField).toBeInstanceOf(HTMLElement);
        const field = findField();
        if (!field) {
          throw new Error(`Missing rendered ${part} part`);
        }
        expectFieldInColumn(field, column);
      });
    });

    it('keeps the preferred width of an unconstrained ki-input', async () => {
      const el = await mount({ label: 'Start time', value: '09:30' });
      const field = requireField(el);
      const preferredWidth = preferredFieldWidth(requireInput(el), field);

      expect(el.getBoundingClientRect().width).toBeCloseTo(preferredWidth);
      expect(field.getBoundingClientRect().width).toBeCloseTo(preferredWidth);
    });
  });
});

it('S29 the input field honors a larger minimum target token', async () => {
  const el = await mount();
  const motion = commands as unknown as {
    emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
  };
  try {
    await motion.emulateReducedMotion('reduce');
    el.style.setProperty('--ki-input-min-target', '64px');
    expect(fieldOf(el)?.getBoundingClientRect().height).toBeGreaterThanOrEqual(64);
  } finally {
    await motion.emulateReducedMotion(null);
  }
});
