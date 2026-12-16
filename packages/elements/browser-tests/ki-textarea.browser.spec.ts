import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:004-ki-textarea
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-textarea.js';
import storyMeta, { Rows } from '../src/components/ki-textarea/ki-textarea.stories';
import { expectAccessible, parkPointer } from './axe';
import { repaintedUnderForcedDark } from './color-scheme';
import { renderStory } from './render-story';

type KiTextareaElement = HTMLElement & {
  autocomplete?: string;
  disabled: boolean;
  label: string;
  name?: string;
  placeholder?: string;
  readonly: boolean;
  required: boolean;
  rows: number;
  value: string;
};

const STYLE_ID = 'ki-textarea-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-textarea-browser-material3-token-style';

beforeAll(() => {
  defineCustomElement();
});

it.each([320, 1000])('keeps the Rows story inside a %ipx viewport', async (width) => {
  ensureTokens();
  const original = [window.innerWidth, window.innerHeight] as const;
  const canvas = document.createElement('main');
  canvas.style.padding = '16px';
  document.body.append(canvas);
  try {
    await page.viewport(width, 800);
    renderStory(canvas, Rows, storyMeta.args);
    for (const rows of [2, 4, 8]) {
      const field = page.getByRole('textbox', { name: `${String(rows)} rows` });
      await expect.element(field).toBeVisible();
      expect(field.element().getBoundingClientRect().right).toBeLessThanOrEqual(width - 16);
    }
    expect(document.documentElement.scrollWidth).toBe(width);
  } finally {
    canvas.remove();
    await page.viewport(...original);
  }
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
      | 'disabled'
      | 'help-text'
      | 'label'
      | 'label-hidden'
      | 'name'
      | 'placeholder'
      | 'readonly'
      | 'required'
      | 'rows'
      | 'value',
      string | number | boolean
    >
  > = {},
  parent: ParentNode = document.body,
): Promise<KiTextareaElement> {
  ensureTokens();
  const el = document.createElement('ki-textarea') as KiTextareaElement;
  for (const [name, value] of Object.entries({ label: 'Delivery notes', ...attributes })) {
    if (typeof value === 'boolean') {
      el.toggleAttribute(name, value);
    } else {
      el.setAttribute(name, String(value));
    }
  }
  parent.appendChild(el);
  await customElements.whenDefined('ki-textarea');
  const deadline = Date.now() + 1000;
  while (!el.shadowRoot?.querySelector('textarea') && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return el;
}

function innerTextarea(el: KiTextareaElement): HTMLTextAreaElement {
  const textarea = el.shadowRoot?.querySelector('textarea');
  expect(textarea).toBeInstanceOf(HTMLTextAreaElement);
  if (!textarea) {
    throw new Error('ki-textarea did not render an internal native textarea');
  }
  return textarea;
}

function requireElement(element: Element | null | undefined, message: string): Element {
  expect(element, message).toBeInstanceOf(Element);
  if (!element) {
    throw new Error(message);
  }
  return element;
}

/**
 * Make the next computed-style read a REST read. The fidelity pass gave the
 * field hover paint and state transitions, so one frame is not enough: the
 * pointer may be resting where the field lays out (its position persists
 * across spec files), and a state flip read mid-transition reports a colour
 * between two tokens that matches neither. Park the pointer, then wait out
 * every finite animation — walking shadow roots, because in this Chromium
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

function px(value: string): number {
  return Number.parseFloat(value.replace('px', ''));
}

describe('ki-textarea in a real browser', () => {
  it('S5 creates a native editor without reflecting the fallback maximum error', async () => {
    cleanup();
    const el = document.createElement('ki-textarea');
    expect(el).toBeInstanceOf(customElements.get('ki-textarea'));
    expect(el.hasAttribute('maxlength-error-text')).toBe(false);
    el.setAttribute('label', 'Delivery notes');
    document.body.append(el);
    await expect.element(page.getByRole('textbox', { name: 'Delivery notes' })).toBeVisible();
    expect(el.hasAttribute('maxlength-error-text')).toBe(false);
  });

  it('S1 typing fills the textarea and the page observes composed input', async () => {
    cleanup();
    const el = await mount();
    const textarea = innerTextarea(el);
    const observed: string[] = [];
    el.addEventListener('input', () => observed.push(el.value));

    await userEvent.type(textarea, 'Leave the package at the back door');

    expect(el.value).toBe('Leave the package at the back door');
    expect(observed.at(-1)).toBe('Leave the package at the back door');
    expect(observed.length).toBeGreaterThan(1);
  });

  it('S2 preserves line breaks as part of the value', async () => {
    cleanup();
    const el = await mount();
    const textarea = innerTextarea(el);

    await userEvent.type(textarea, 'Ring twice{Enter}Leave at the back door');

    expect(el.value).toBe('Ring twice\nLeave at the back door');
  });

  it('S3 rows set height by line-height delta and disable native resize', async () => {
    cleanup();
    const twoRows = await mount({ rows: 2 });
    const sixRows = await mount({ rows: 6 });
    await waitForStyles();
    const two = innerTextarea(twoRows);
    const six = innerTextarea(sixRows);
    const lineHeight = px(getComputedStyle(six).lineHeight);

    expect(
      Math.round(six.getBoundingClientRect().height - two.getBoundingClientRect().height),
    ).toBe(Math.round(4 * lineHeight));
    expect(getComputedStyle(six).resize).toBe('none');
  });

  it('S4 readonly preserves its text under edit attempts', async () => {
    cleanup();
    const el = await mount({ label: 'Terms', readonly: true, value: 'No refunds after 30 days' });
    const textarea = innerTextarea(el);

    await userEvent.type(textarea, ' ignored').catch(() => undefined);

    expect(el.value).toBe('No refunds after 30 days');
  });

  it('S5 disabled accepts no input and never receives focus', async () => {
    cleanup();
    const el = await mount({ disabled: true });
    const textarea = innerTextarea(el);

    await userEvent.type(textarea, 'ignored').catch(() => undefined);
    await userEvent.keyboard('{Tab}');

    expect(el.value).toBe('');
    expect(el.shadowRoot?.activeElement).not.toBe(textarea);
  });

  it('S5 a fieldset-disabled textarea looks disabled, not like an editable one', async () => {
    cleanup();
    ensureTokens();
    const form = document.createElement('form');
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    form.append(fieldset);
    document.body.append(form);
    const inFieldset = await mount({}, fieldset);
    const disabled = await mount({ disabled: true });
    const editable = await mount();
    await waitForStyles();
    const appearance = (el: HTMLElement): string[] => {
      const style = getComputedStyle(
        requireElement(el.shadowRoot?.querySelector('[part="field"]'), 'field part missing'),
      );
      return [style.borderTopColor, style.backgroundColor, style.color];
    };

    expect(appearance(inFieldset)).toEqual(appearance(disabled));
    expect(appearance(inFieldset)).not.toEqual(appearance(editable));
  });

  it('S19 placeholder shows only while the field is empty', async () => {
    cleanup();
    const el = await mount({ placeholder: 'Add any special instructions' });
    const textarea = innerTextarea(el);

    expect(textarea.matches(':placeholder-shown')).toBe(true);
    await userEvent.type(textarea, 'Ring twice');

    expect(textarea.matches(':placeholder-shown')).toBe(false);
  });

  it('S20 committing an edit reports one composed change with the final value', async () => {
    cleanup();
    const el = await mount();
    const textarea = innerTextarea(el);
    const next = document.createElement('button');
    next.tabIndex = 0;
    next.textContent = 'Next';
    document.body.append(next);
    const changes: string[] = [];
    el.addEventListener('change', () => changes.push(el.value));

    await userEvent.type(textarea, 'Leave at the back door');
    await userEvent.tab();

    expect(document.activeElement).toBe(next);
    expect(changes).toEqual(['Leave at the back door']);
  });

  it('S6 unknown rows values render at the default height', async () => {
    cleanup();
    const invalid = await mount({ rows: 'tall' });
    const baseline = await mount({ rows: 2 });

    expect(innerTextarea(invalid).getAttribute('rows')).toBe('2');
    expect(innerTextarea(invalid).getBoundingClientRect().height).toBe(
      innerTextarea(baseline).getBoundingClientRect().height,
    );
  });

  it('S7 Tab reaches the textarea with visible focus', async () => {
    cleanup();
    const el = await mount();
    const textarea = innerTextarea(el);
    const field = requireElement(
      el.shadowRoot?.querySelector('[part="field"]'),
      'field part missing',
    );
    await waitForStyles();
    const before = getComputedStyle(field).boxShadow;
    const restBorder = getComputedStyle(field).borderBlockEndColor;

    await userEvent.keyboard('{Tab}');
    await waitForStyles();

    expect(el.shadowRoot?.activeElement).toBe(textarea);
    await expect.poll(() => getComputedStyle(field).boxShadow).not.toBe(before);
    // Double mechanism (patrón V.1 §2.5, matches ki-input): the gap ring is a
    // real outline + offset now — surface-independent, unlike the retired
    // literal-s0 shadow layer.
    expect(getComputedStyle(field).outlineStyle).not.toBe('none');
    expect(getComputedStyle(field).outlineOffset).toBe('2px');
    // MarsUI active fields keep the rest hairline border — no opaque brand swap.
    expect(getComputedStyle(field).borderBlockEndColor).toBe(restBorder);
  });

  it('S8 Enter inserts a newline and never submits the surrounding form', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount({ name: 'comments' }, form);
    const textarea = innerTextarea(el);
    let submitted = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted = true;
    });

    textarea.focus();
    await userEvent.keyboard('Ring twice{Enter}Leave at the back door');

    expect(el.value).toBe('Ring twice\nLeave at the back door');
    expect(submitted).toBe(false);
  });

  it('S21 Tab moves focus onward without inserting a character', async () => {
    cleanup();
    const el = await mount({ value: 'Ring twice' });
    const textarea = innerTextarea(el);
    const next = document.createElement('button');
    next.tabIndex = 0;
    next.textContent = 'Next';
    document.body.append(next);

    textarea.focus();
    await userEvent.tab();

    expect(document.activeElement).toBe(next);
    expect(el.value).toBe('Ring twice');
  });

  it('S9 exposes a named multiline text field', async () => {
    cleanup();
    await mount({ label: 'Delivery notes' });

    await expect.element(page.getByRole('textbox', { name: 'Delivery notes' })).toBeInTheDocument();
  });

  it('S30 a hidden label leaves the screen, keeps naming the field and spares the help text', async () => {
    cleanup();
    const el = await mount({
      label: 'Reply',
      'label-hidden': true,
      'help-text': 'Visible to the whole team',
    });

    await expect.element(page.getByRole('textbox', { name: 'Reply' })).toBeInTheDocument();
    const label = el.shadowRoot?.querySelector('[part="label"]');
    if (!(label instanceof HTMLElement)) throw new Error('missing label part');
    await expect
      .poll(() => getComputedStyle(label).clipPath, { message: 'the label is out of view' })
      .toBe('inset(50%)');
    // Still rendered (never display: none), so it keeps naming the control.
    expect(label.getClientRects()).toHaveLength(1);
    await expect
      .element(page.getByText('Visible to the whole team', { exact: true }))
      .toBeVisible();

    el.removeAttribute('label-hidden');
    await expect.poll(() => getComputedStyle(label).clipPath).toBe('none');
  });

  it('S10 exposes required state', async () => {
    cleanup();
    const el = await mount({ required: true });

    expect(innerTextarea(el)).toHaveProperty('required', true);
  });

  it('S11 exposes disabled state as unavailable', async () => {
    cleanup();
    const el = await mount({ disabled: true });

    expect(innerTextarea(el)).toHaveProperty('disabled', true);
  });

  it('S22 exposes readonly state as read-only', async () => {
    cleanup();
    const el = await mount({ label: 'Terms', readonly: true });

    expect(innerTextarea(el)).toHaveProperty('readOnly', true);
  });

  it('S25 forwards autocomplete entry purpose to the internal control', async () => {
    cleanup();
    const el = await mount({ label: 'Shipping address', autocomplete: 'street-address' });

    expect(innerTextarea(el).getAttribute('autocomplete')).toBe('street-address');
  });

  it('S9 S10 S11 S22 S25 has zero axe violations across the state matrix', async () => {
    cleanup();
    const main = document.createElement('main');
    document.body.append(main);
    await mount({}, main);
    await mount({ required: true }, main);
    await mount({ disabled: true }, main);
    await mount({ readonly: true, value: 'No refunds after 30 days' }, main);
    await mount({ required: true, value: '' }, main);

    await expectAccessible(document.body);
  });

  it('S12 submits its text with the form and preserves multiline FormData', async () => {
    cleanup();
    const form = document.createElement('form');
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = 'Submit';
    form.append(submit);
    document.body.append(form);
    const el = await mount({ name: 'comments', value: 'Great service' }, form);
    let submittedData: FormData | undefined;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submittedData = new FormData(form);
    });

    await userEvent.click(submit);
    expect(submittedData?.get('comments')).toBe('Great service');

    // Review round 1 gate-gap pin: programmatic assignment is silent.
    const observed: string[] = [];
    el.addEventListener('input', () => observed.push('input'));
    el.addEventListener('change', () => observed.push('change'));

    el.value = 'Great service\nCall again';
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(observed).toEqual([]);
    await userEvent.click(submit);

    expect(submittedData?.get('comments')).toBe('Great service\nCall again');
  });

  it('S13 resetting the form restores the initial text', async () => {
    cleanup();
    const form = document.createElement('form');
    const reset = document.createElement('button');
    reset.type = 'reset';
    reset.textContent = 'Reset';
    form.append(reset);
    document.body.append(form);
    const el = await mount({ name: 'comments', value: 'Call on arrival' }, form);
    const textarea = innerTextarea(el);

    await userEvent.clear(textarea);
    await userEvent.type(textarea, 'Leave in lobby');
    await userEvent.click(reset);
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(el.value).toBe('Call on arrival');
    expect(textarea.value).toBe('Call on arrival');
  });

  it('S14 empty required blocks submission and reports a missing value after the attempt', async () => {
    cleanup();
    const form = document.createElement('form');
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = 'Submit';
    form.append(submit);
    document.body.append(form);
    const el = await mount({ name: 'comments', required: true }, form);
    const textarea = innerTextarea(el);
    const field = el.shadowRoot?.querySelector('[part="field"]');
    await waitForStyles();
    const initialBorder = getComputedStyle(
      requireElement(field, 'field part missing'),
    ).borderBlockEndColor;
    let submitted = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted = true;
    });

    await userEvent.click(submit);
    await waitForStyles();

    expect(submitted).toBe(false);
    expect(textarea.validity.valueMissing).toBe(true);
    await expect
      .poll(() => getComputedStyle(requireElement(field, 'field part missing')).borderBlockEndColor)
      .not.toBe(initialBorder);
    // MarsUI danger fields: persistent Focus/danger ring while user-invalid
    // (token-wave --ki-textarea-invalid-ring).
    await expect
      .poll(() => getComputedStyle(requireElement(field, 'field part missing')).boxShadow)
      .not.toBe('none');
  });

  it('S15 disabled fieldset makes the textarea inert', async () => {
    cleanup();
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    document.body.append(fieldset);
    const el = await mount({ value: 'Keep this' }, fieldset);
    const textarea = innerTextarea(el);
    await new Promise((resolve) => requestAnimationFrame(resolve));

    await userEvent.type(textarea, ' ignored').catch(() => undefined);

    expect(textarea.disabled).toBe(true);
    expect(el.value).toBe('Keep this');
  });

  it('S16 disabled textarea is left out of submitted data', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    await mount({ name: 'comments', disabled: true, value: 'Call first' }, form);

    expect(new FormData(form).has('comments')).toBe(false);
  });

  it('S23 readonly textarea submits and empty readonly required does not block', async () => {
    cleanup();
    const form = document.createElement('form');
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = 'Submit';
    form.append(submit);
    document.body.append(form);
    await mount(
      { label: 'Terms', name: 'terms', readonly: true, value: 'No refunds after 30 days' },
      form,
    );
    const empty = await mount(
      { label: 'Optional note', name: 'note', readonly: true, required: true, value: '' },
      form,
    );
    let submittedData: FormData | undefined;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submittedData = new FormData(form);
    });

    await userEvent.click(submit);

    expect(innerTextarea(empty).validity.valueMissing).toBe(false);
    expect(submittedData?.get('terms')).toBe('No refunds after 30 days');
    expect(submittedData?.get('note')).toBe('');
  });

  it('S17 material3 restyles the textarea through component tokens alone', async () => {
    cleanup();
    ensureTokens();
    const baseline = await mount();
    await waitForStyles();
    const baselineField = baseline.shadowRoot?.querySelector('[part="field"]');
    const onmarsBg = getComputedStyle(
      requireElement(baselineField, 'field part missing'),
    ).backgroundColor;
    const onmarsBlockStart = getComputedStyle(
      requireElement(baselineField, 'field part missing'),
    ).borderBlockStartWidth;
    baseline.remove();

    ensureMaterial3Tokens();
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    const el = await mount();
    const field = el.shadowRoot?.querySelector('[part="field"]');
    await waitForStyles();

    expect(getComputedStyle(requireElement(field, 'field part missing')).backgroundColor).not.toBe(
      onmarsBg,
    );
    expect(
      getComputedStyle(requireElement(field, 'field part missing')).borderBlockStartWidth,
    ).not.toBe(onmarsBlockStart);
  });

  it('S18 honors a forced dark scheme: the field surface and its label repaint', async () => {
    cleanup();
    ensureTokens();
    const el = await mount();
    await waitForStyles();

    expect(await repaintedUnderForcedDark(el)).toEqual(expect.arrayContaining(['field', 'label']));
  });

  it('S24 label and entered text follow the document writing direction', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount({ value: 'اتصل مرتين' });
    const label = el.shadowRoot?.querySelector('[part="label"]');
    const field = el.shadowRoot?.querySelector('[part="field"]');
    const textarea = innerTextarea(el);

    expect(getComputedStyle(textarea).direction).toBe('rtl');
    expect(
      Math.round(requireElement(label, 'label part missing').getBoundingClientRect().right),
    ).toBe(Math.round(requireElement(field, 'field part missing').getBoundingClientRect().right));
  });

  // Pixel-fidelity pin (MarsUI Input_label 12021:6068, not scenario-traced):
  // the label row is 13/20 semibold with 2px (Space/xxs) inline padding,
  // matching ki-input so the two fields share one anatomy.
  it('pins the MarsUI label row metrics', async () => {
    cleanup();
    const el = await mount();
    await waitForStyles();
    const label = requireElement(
      el.shadowRoot?.querySelector('[part="label"]'),
      'label part missing',
    );

    const styles = getComputedStyle(label);
    expect(styles.fontSize).toBe('13px');
    expect(styles.lineHeight).toBe('20px');
    expect(styles.fontWeight).toBe('600');
    expect(styles.paddingInlineStart).toBe('2px');
    expect(styles.paddingInlineEnd).toBe('2px');
  });

  // Pixel-fidelity pin (MarsUI Input-cell textarea md 8018:176, not
  // scenario-traced): the text sits Space/md (8px) from the block edges, and
  // Space/lg + Text_wrap Space/xxs (10 + 2 = 12px) from the inline edges.
  it('pins the Input-cell textarea padding: 8px block, 12px inline', async () => {
    cleanup();
    const el = await mount();
    await waitForStyles();
    const styles = getComputedStyle(innerTextarea(el));

    expect(styles.paddingBlockStart).toBe('8px');
    expect(styles.paddingBlockEnd).toBe('8px');
    expect(styles.paddingInlineStart).toBe('12px');
    expect(styles.paddingInlineEnd).toBe('12px');
  });
});
