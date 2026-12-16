import material3Css from '@kimen/tokens/css/material3?raw';
import { render } from '@stencil/core';
// @spec:006-ki-checkbox
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { doubleClickText, expectDragSelectsText, expectNoTextSelection } from './text-selection';
import { page, userEvent } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-checkbox.js';
import { SelectAll } from '../src/components/ki-checkbox/ki-checkbox.stories';
import { expectAccessible, parkPointer } from './axe';
import { hasVisibleShadow, paintContrast } from './contracts';
import { partDisplayAtFirstRender } from './first-render';
import { moveToNewParent } from './reconnect';

type KiCheckboxElement = HTMLElement & {
  checked: boolean;
  disabled: boolean;
  indeterminate: boolean;
  required: boolean;
  value: string;
};

const STYLE_ID = 'ki-checkbox-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-checkbox-browser-material3-token-style';
beforeAll(() => {
  defineCustomElement();
});

it('keeps the Select All story in sync through pointer and keyboard changes', async () => {
  ensureTokens();
  const story = document.createElement('main');
  document.body.append(story);
  try {
    render(SelectAll.render(), story);
    const parent = page.getByRole('checkbox', { name: 'Select all notifications' });
    const research = page.getByRole('checkbox', { name: 'Research invitations' });
    const childStates = () =>
      page
        .getByRole('checkbox', { name: /Product updates|Security alerts|Research invitations/ })
        .elements()
        .map((box) => (box as HTMLInputElement).checked);

    await expect.element(parent).toBePartiallyChecked();
    await expect.poll(childStates).toEqual([true, true, false]);
    await parent.click();
    await expect.poll(childStates).toEqual([true, true, true]);
    (parent.element() as HTMLElement).focus();
    await userEvent.keyboard('[Space]');
    await expect.poll(childStates).toEqual([false, false, false]);
    await research.click();
    await expect.element(parent).toBePartiallyChecked();
    await page.getByRole('checkbox', { name: 'Product updates' }).click();
    await page.getByRole('checkbox', { name: 'Security alerts' }).click();
    await expect.element(parent).toBeChecked();
    await expect.element(parent).not.toBePartiallyChecked();
  } finally {
    story.remove();
  }
});

function ensureTokens(): void {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = tokensCss;
    document.head.append(style);
  }
}

function ensureMaterial3Tokens(): void {
  if (!document.getElementById(MATERIAL3_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = MATERIAL3_STYLE_ID;
    style.textContent = material3Css;
    document.head.append(style);
  }
}

function cleanup(): void {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
}

async function mount(
  label = 'Email notifications',
  attributes: Partial<
    Record<
      'checked' | 'controlled' | 'disabled' | 'indeterminate' | 'name' | 'required' | 'value',
      string | boolean
    >
  > = {},
  parent: ParentNode = document.body,
): Promise<KiCheckboxElement> {
  ensureTokens();
  const el = document.createElement('ki-checkbox') as KiCheckboxElement;
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === 'boolean') {
      el.toggleAttribute(name, value);
    } else {
      el.setAttribute(name, value);
    }
  }
  el.textContent = label;
  parent.appendChild(el);
  await customElements.whenDefined('ki-checkbox');
  const deadline = Date.now() + 1000;
  while (!el.shadowRoot?.hasChildNodes() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  await new Promise((resolve) => requestAnimationFrame(resolve));
  return el;
}

function inputOf(el: KiCheckboxElement): HTMLInputElement {
  const input = el.shadowRoot?.querySelector('input');
  expect(input).toBeInstanceOf(HTMLInputElement);
  if (!input) {
    throw new Error('ki-checkbox did not render an internal native input');
  }
  return input;
}

function controlOf(el: KiCheckboxElement): HTMLElement {
  const control = el.shadowRoot?.querySelector('[part="control"]');
  expect(control).toBeInstanceOf(HTMLElement);
  if (!(control instanceof HTMLElement)) {
    throw new Error('ki-checkbox did not render a control part');
  }
  return control;
}

function labelPartOf(el: KiCheckboxElement): HTMLElement {
  const label = el.shadowRoot?.querySelector('[part="label"]');
  expect(label).toBeInstanceOf(HTMLElement);
  if (!(label instanceof HTMLElement)) {
    throw new Error('ki-checkbox did not render a label part');
  }
  return label;
}

/**
 * Make the next computed-style read a REST read. The fidelity pass gave the
 * control state transitions (background among them), so two hazards exist
 * that one frame cannot absorb: the pointer may be resting over the control
 * (its position persists across spec files) putting it in the hover state,
 * and a state flip read mid-transition reports a colour between two tokens
 * that matches neither. Park the pointer, then wait out every finite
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

/** How well the checkbox mark reads against the box it is drawn in. */
function markContrast(el: KiCheckboxElement): number {
  const control = getComputedStyle(controlOf(el));
  return paintContrast(control.color, control.backgroundColor);
}

function formEntries(form: HTMLFormElement): Record<string, string> {
  return Object.fromEntries(
    [...new FormData(form)].map(([name, value]) => [
      name,
      value instanceof File ? value.name : value,
    ]),
  );
}

describe('ki-checkbox in a real browser', () => {
  it('S1 clicking checks it and emits composed input before composed change', async () => {
    cleanup();
    const el = await mount();
    const input = inputOf(el);
    const events: string[] = [];
    el.addEventListener('input', (event) => {
      expect(event.composed).toBe(true);
      events.push(`input:${String(el.checked)}`);
    });
    el.addEventListener('change', (event) => {
      expect(event.composed).toBe(true);
      events.push(`change:${String(el.checked)}`);
    });

    await userEvent.click(input);
    await userEvent.click(input);

    expect(el.checked).toBe(false);
    expect(events).toEqual(['input:true', 'change:true', 'input:false', 'change:false']);
  });

  it('S23 a script click checks it like a native checkbox, then reports one input and one change', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount('Email notifications', { name: 'updates' }, form);
    const events: string[] = [];
    for (const type of ['click', 'input', 'change']) {
      el.addEventListener(type, () => {
        events.push(`${type}:${String(el.checked)}`);
      });
    }

    el.click();

    expect(el.checked).toBe(true);
    expect(formEntries(form)).toEqual({ updates: 'on' });
    expect(events.filter((entry) => !entry.startsWith('click'))).toEqual([
      'input:true',
      'change:true',
    ]);
    expect(events.filter((entry) => entry.startsWith('click'))).toHaveLength(1);

    el.click();

    expect(el.checked).toBe(false);
    expect(formEntries(form)).toEqual({});
  });

  it('S23 a script click on a disabled checkbox changes nothing and reports nothing', async () => {
    cleanup();
    const el = await mount('Email notifications', { disabled: true });
    const events: string[] = [];
    el.addEventListener('input', () => events.push('input'));
    el.addEventListener('change', () => events.push('change'));

    el.click();

    expect(el.checked).toBe(false);
    expect(events).toEqual([]);
  });

  it('S24 clears checked after the checkbox moves to another parent', async () => {
    cleanup();
    const el = await mount('Email notifications', { checked: true });
    const input = inputOf(el);

    moveToNewParent(el);
    el.setAttribute('checked', 'false');

    await expect.poll(() => el.checked).toBe(false);
    await expect.poll(() => input.checked).toBe(false);
  });

  it('S2 disabled checkbox stays inert, unfocused and emits no change', async () => {
    cleanup();
    const el = await mount('Email notifications', { disabled: true });
    let changes = 0;
    el.addEventListener('change', () => {
      changes += 1;
    });

    await userEvent.click(el, { force: true }).catch(() => undefined);
    await userEvent.keyboard('{Tab}');

    expect(el.checked).toBe(false);
    expect(changes).toBe(0);
    expect(el.shadowRoot?.activeElement).not.toBe(inputOf(el));
  });

  it('S27 collapses spacing for an empty label and restores it for label content or a hint', async () => {
    cleanup();
    const el = await mount('   ');
    el.setAttribute('aria-label', 'Email notifications');
    const label = labelPartOf(el);
    await expect.poll(() => getComputedStyle(label).display).toBe('none');
    const bareWidth = el.getBoundingClientRect().width;
    expect(bareWidth).toBeCloseTo(controlOf(el).getBoundingClientRect().width);

    el.textContent = 'Email notifications';
    await expect.poll(() => el.getBoundingClientRect().width).toBeGreaterThan(bareWidth);

    el.replaceChildren();
    await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(bareWidth);

    el.setAttribute('label-hint', '(optional)');
    await expect.element(page.getByText('(optional)')).toBeVisible();
    expect(el.getBoundingClientRect().width).toBeGreaterThan(bareWidth);
  });

  it('S27 lays out a slotted label from the first render', async () => {
    cleanup();
    ensureTokens();
    const el = document.createElement('ki-checkbox') as KiCheckboxElement;
    el.textContent = 'Email notifications';
    const firstRender = partDisplayAtFirstRender(el, 'label');
    document.body.append(el);

    expect(await firstRender).not.toBe('none');
  });

  it('S27 follows text edits to the label slot', async () => {
    cleanup();
    const el = await mount(' ');
    const text = el.firstChild;
    if (!(text instanceof Text)) throw new Error('Missing label text node');
    const label = labelPartOf(el);
    await expect.poll(() => getComputedStyle(label).display).toBe('none');
    const bareWidth = el.getBoundingClientRect().width;

    // An in-place text update fires no slotchange.
    text.data = 'Email notifications';
    await expect.poll(() => el.getBoundingClientRect().width).toBeGreaterThan(bareWidth);
    text.data = '';
    await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(bareWidth);
  });

  it('S20 activating the slotted label toggles the checkbox', async () => {
    cleanup();
    const el = await mount();

    await userEvent.click(page.getByText('Email notifications'));

    expect(el.checked).toBe(true);
  });

  it('S5 Tab reaches the checkbox with visible focus', async () => {
    cleanup();
    const el = await mount();
    const input = inputOf(el);

    await userEvent.keyboard('{Tab}');

    expect(el.shadowRoot?.activeElement).toBe(input);
    const focused = getComputedStyle(controlOf(el));
    expect(`${focused.outlineStyle} ${focused.outlineColor}`).not.toContain('none');
  });

  it('S6 Space toggles the focused checkbox and Enter does not', async () => {
    cleanup();
    const el = await mount();
    inputOf(el).focus();

    await userEvent.keyboard(' ');
    expect(el.checked).toBe(true);

    await userEvent.keyboard('{Enter}');
    expect(el.checked).toBe(true);
  });

  it('S7 exposes a checkbox named from the slotted label in checked state', async () => {
    cleanup();
    await mount('Email notifications', { checked: true });

    await expect
      .element(page.getByRole('checkbox', { name: 'Email notifications', checked: true }))
      .toBeInTheDocument();
  });

  it('S9 exposes disabled state as unavailable', async () => {
    cleanup();
    await mount('Email notifications', { disabled: true });

    await expect
      .element(page.getByRole('checkbox', { name: 'Email notifications', disabled: true }))
      .toBeInTheDocument();
  });

  it('S3 resolves unchecked indeterminate to checked and removes the attribute', async () => {
    cleanup();
    const el = await mount('Select all', { indeterminate: true });
    expect(inputOf(el).indeterminate).toBe(true);

    await userEvent.click(inputOf(el));

    expect(el.checked).toBe(true);
    expect(el.indeterminate).toBe(false);
    await expect.element(el).not.toHaveAttribute('indeterminate');
  });

  it('S19 resolves checked indeterminate to unchecked and not mixed', async () => {
    cleanup();
    const el = await mount('Select all', { checked: true, indeterminate: true });

    await userEvent.click(inputOf(el));

    expect(el.checked).toBe(false);
    expect(el.indeterminate).toBe(false);
  });

  it('S8 exposes indeterminate as mixed through the native input', async () => {
    cleanup();
    const el = await mount('Select all', { indeterminate: true });

    expect(inputOf(el).indeterminate).toBe(true);
    // Review round 1: assert the platform state that computes the mixed AT
    // exposure (a native input with :indeterminate exposes aria-checked=mixed
    // by spec; the locator's typed options accept only booleans for checked).
    expect(inputOf(el).matches(':indeterminate')).toBe(true);
    await expect.element(page.getByRole('checkbox', { name: 'Select all' })).toBeInTheDocument();
  });

  it('S10 and S11 submit checked values and omit unchecked values', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount('Newsletter', { name: 'newsletter' }, form);

    expect(formEntries(form)).toEqual({});
    el.checked = true;
    await waitForStyles();
    expect(formEntries(form)).toEqual({ newsletter: 'on' });

    el.value = 'weekly';
    await waitForStyles();
    expect(formEntries(form)).toEqual({ newsletter: 'weekly' });
  });

  it('S12 submits the binary checked value while displayed indeterminate', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    await mount('Select all', { checked: true, indeterminate: true, name: 'select-all' }, form);

    expect(formEntries(form)).toEqual({ 'select-all': 'on' });
  });

  it('S13 reset restores the checked association baseline only', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount(
      'Newsletter',
      { checked: true, indeterminate: true, name: 'newsletter' },
      form,
    );

    await userEvent.click(inputOf(el));
    expect(el.checked).toBe(false);
    expect(el.indeterminate).toBe(false);

    form.reset();
    await waitForStyles();

    expect(el.checked).toBe(true);
    expect(el.indeterminate).toBe(false);
  });

  it('S14 required unchecked blocks submission and shows user-invalid only after submit', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount('Accept the terms', { required: true, name: 'terms' }, form);
    const control = controlOf(el);
    await waitForStyles();
    const restBorder = getComputedStyle(control).borderTopColor;

    expect(inputOf(el).validity.valueMissing).toBe(true);
    expect(getComputedStyle(control).borderTopColor).toBe(restBorder);

    // Review round 1: observe the blocked submission directly, not only
    // reportValidity's side effects.
    let submitted = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted = true;
    });
    form.requestSubmit();
    await waitForStyles();
    expect(submitted).toBe(false);

    form.reportValidity();
    await waitForStyles();

    expect(el.matches(':state(user-invalid)')).toBe(true);
    // The error boundary is visibly different and holds 3:1 on the page.
    const invalidBorder = getComputedStyle(control).borderTopColor;
    expect(invalidBorder).not.toBe(restBorder);
    expect(
      paintContrast(invalidBorder, getComputedStyle(document.body).backgroundColor),
    ).toBeGreaterThanOrEqual(3);
  });

  it('S14 relaxing required after a failed submit clears the user-invalid affordance', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount('Accept the terms', { required: true, name: 'terms' }, form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });

    form.reportValidity();
    await waitForStyles();
    expect(el.matches(':state(user-invalid)')).toBe(true);

    el.required = false;
    await waitForStyles();
    expect(el.matches(':state(user-invalid)')).toBe(false);
  });

  it('S15 disabled fieldset prevents changes and removes form data', async () => {
    cleanup();
    const form = document.createElement('form');
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    form.append(fieldset);
    document.body.append(form);
    const el = await mount('Newsletter', { checked: true, name: 'newsletter' }, fieldset);

    await userEvent.click(el, { force: true }).catch(() => undefined);

    expect(el.checked).toBe(true);
    expect(inputOf(el).disabled).toBe(true);
    expect(formEntries(form)).toEqual({});
  });

  it('S16 material3 repaints both selection states and keeps their marks legible', async () => {
    cleanup();
    ensureTokens();
    const baseline = await mount('Selected', { checked: true });
    const baselineMixed = await mount('Mixed', { indeterminate: true });
    await waitForStyles();
    const onmars = getComputedStyle(controlOf(baseline)).backgroundColor;
    const onmarsMixed = getComputedStyle(controlOf(baselineMixed)).backgroundColor;
    baseline.remove();
    baselineMixed.remove();

    ensureMaterial3Tokens();
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    const selected = await mount('Selected', { checked: true });
    const mixed = await mount('Mixed', { indeterminate: true });
    await waitForStyles();

    // Both selection states repaint, and their marks stay legible.
    expect(getComputedStyle(controlOf(selected)).backgroundColor).not.toBe(onmars);
    expect(getComputedStyle(controlOf(mixed)).backgroundColor).not.toBe(onmarsMixed);
    expect(markContrast(selected)).toBeGreaterThanOrEqual(3);
    expect(markContrast(mixed)).toBeGreaterThanOrEqual(3);
  });

  it('S17 forced dark repaints the unchecked box and keeps the checked mark legible', async () => {
    cleanup();
    ensureTokens();
    const light = await mount('Unchecked');
    await waitForStyles();
    const lightUncheckedBg = getComputedStyle(controlOf(light)).backgroundColor;
    light.remove();

    document.documentElement.setAttribute('data-ki-color-scheme', 'dark');
    const dark = await mount('Selected', { checked: true });
    const darkUnchecked = await mount('Unchecked');
    await waitForStyles();

    // The checked mark stays legible on its fill in the dark scheme.
    expect(markContrast(dark)).toBeGreaterThanOrEqual(3);
    // The checked fill cannot witness the scheme flip anymore: the MarsUI
    // fidelity pass keeps Surface/primary_med_em at brand-500 #845abe in
    // BOTH schemes. The unchecked control rides the surface ramp (s0),
    // which is what forced dark actually changes.
    expect(getComputedStyle(controlOf(darkUnchecked)).backgroundColor).not.toBe(lightUncheckedBg);
  });

  it('S7 draws a flat control and switches to a solid fill when checked', async () => {
    cleanup();
    const el = await mount('Email notifications');
    await waitForStyles();
    const control = controlOf(el);

    const restShadow = getComputedStyle(control).boxShadow;
    expect(hasVisibleShadow(restShadow)).toBe(false);

    // Unchecked rest: vertical Surface/Special gradient.
    expect(getComputedStyle(control).backgroundImage).toContain('linear-gradient');

    // Checked: solid Surface/primary_med_em.
    el.checked = true;
    await waitForStyles();
    expect(getComputedStyle(control).backgroundImage).toBe('none');
    expect(hasVisibleShadow(getComputedStyle(control).boxShadow)).toBe(false);
  });

  it('S8 indeterminate dash is the centered 8x2 rounded mark of the master', async () => {
    cleanup();
    const el = await mount('Select all', { indeterminate: true });
    const dash = el.shadowRoot?.querySelector('.mark-dash path');
    expect(dash).toBeInstanceOf(SVGPathElement);

    // 8/18 of the box, centered: x 5..13 with round caps (was M4 9h10).
    expect((dash as SVGPathElement).getAttribute('d')).toBe('M5 9h8');
  });

  it('S7 label row is items-start with the control centered on the first line', async () => {
    cleanup();
    const el = await mount('Email notifications');
    await waitForStyles();
    const label = el.shadowRoot?.querySelector('label');
    expect(label).toBeInstanceOf(HTMLElement);

    // Checkbox_label rows are items-START: the box rides line one instead of
    // centering against a wrapped text block. Chromium now treats flow-start
    // as an alias of flex-start and serializes both as flow-start; Firefox
    // and WebKit still report flex-start. Either is the same alignment.
    expect(['flex-start', 'flow-start']).toContain(
      getComputedStyle(label as HTMLElement).alignItems,
    );
    // (line-height 24 - control 20) / 2 = 2px keeps single-line geometry.
    expect(getComputedStyle(controlOf(el)).marginBlockStart).toBe('2px');
  });

  it('S18 control leads and label trails under RTL', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount('Notifications');
    await waitForStyles();

    const controlRect = controlOf(el).getBoundingClientRect();
    const labelRect = labelPartOf(el).getBoundingClientRect();
    expect(controlRect.left, 'control leads on the right in RTL').toBeGreaterThan(labelRect.left);
  });

  it('S9 has zero axe violations across selection and validity states', async () => {
    cleanup();
    ensureTokens();
    const main = document.createElement('main');
    document.body.append(main);
    await mount('Unchecked', {}, main);
    await mount('Checked', { checked: true }, main);
    await mount('Mixed', { indeterminate: true }, main);
    await mount('Disabled', { disabled: true }, main);
    await mount('Required invalid', { required: true }, main);

    await expectAccessible(document.body);
  });
});

describe('ki-checkbox boolean attributes', () => {
  it('S24 disabled="false" and required="false" leave the checkbox operable and optional', async () => {
    cleanup();
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount('Email notifications', { disabled: true, required: true }, form);
    el.setAttribute('disabled', 'false');
    el.setAttribute('required', 'false');
    await waitForStyles();

    expect(inputOf(el).disabled).toBe(false);
    expect(inputOf(el).required).toBe(false);
    expect(form.checkValidity()).toBe(true);
    await userEvent.click(inputOf(el));
    expect(el.checked).toBe(true);
  });

  it('unchecking by property survives another attribute written in the same tick', async () => {
    cleanup();
    const el = await mount('Email notifications', { checked: true, indeterminate: true });
    expect(el.checked).toBe(true);

    el.checked = false;
    el.indeterminate = false;
    el.setAttribute('required', '');
    await waitForStyles();

    expect(el.checked).toBe(false);
    expect(el.indeterminate).toBe(false);
    expect(inputOf(el).checked).toBe(false);
    expect(el.hasAttribute('checked')).toBe(false);
    expect(el.required).toBe(true);
  });
});

it('S25 double-clicking a checkbox label toggles it twice without selecting text', async () => {
  cleanup();
  const checkbox = await mount();
  const changes: boolean[] = [];
  checkbox.addEventListener('change', () => changes.push(checkbox.checked));
  checkbox.innerHTML = '<span>Email notifications</span>';
  await doubleClickText(page.getByText('Email notifications', { exact: true }).element());
  expect(changes).toEqual([true, false]);
  expect(checkbox.checked).toBe(false);
  expectNoTextSelection(checkbox);
  checkbox.remove();
});

it('S26 dragging across a checkbox label still selects its text', async () => {
  cleanup();
  const checkbox = await mount();
  checkbox.innerHTML = '<span>Email notifications</span>';
  const text = page.getByText('Email notifications', { exact: true }).element();
  await expectDragSelectsText(checkbox, text, 'notification');
  checkbox.remove();
});

it('S29 holds mixed state and form data through rejection and retry', async () => {
  try {
    const form = document.createElement('form');
    document.body.append(form);
    const checkbox = await mount(
      'Europe',
      { controlled: true, indeterminate: true, name: 'region' },
      form,
    );
    const input = inputOf(checkbox);
    const option = page.getByRole('checkbox', { name: 'Europe' });
    const proposals: { current: boolean; proposed: boolean }[] = [];
    const commits: string[] = [];
    let respond: ((accepted: boolean) => void) | undefined;
    form.addEventListener('ki-activate', (event) => {
      const { detail } = event as CustomEvent<{ current: boolean; proposed: boolean }>;
      proposals.push(detail);
      respond = (accepted) => {
        if (accepted) {
          checkbox.checked = detail.proposed;
          checkbox.indeterminate = false;
        }
      };
      expect(input.indeterminate).toBe(true);
      expect(input.checked).toBe(false);
      expect(new FormData(form).has('region')).toBe(false);
    });
    for (const name of ['input', 'change', 'ki-change']) {
      form.addEventListener(name, () => commits.push(name));
    }
    const held = async () => {
      await expect.element(option).toBePartiallyChecked();
      expect(checkbox.checked).toBe(false);
      expect(checkbox.indeterminate).toBe(true);
      expect(new FormData(form).has('region')).toBe(false);
    };

    await page.getByText('Europe', { exact: true }).click();
    await held();
    await expect.poll(() => proposals.length).toBe(1);
    respond?.(false);
    await held();

    input.focus();
    await userEvent.keyboard(' ');
    await held();
    await expect.poll(() => proposals.length).toBe(2);
    respond?.(true);
    await expect.element(option).toBeChecked();
    expect(input.indeterminate).toBe(false);
    expect(new FormData(form).get('region')).toBe('on');

    expect(proposals).toEqual([
      { current: false, proposed: true },
      { current: false, proposed: true },
    ]);
    expect(commits).toEqual([]);
  } finally {
    cleanup();
  }
});

it.each(['scripted', 'trusted'])(
  'S29 commits checked, mixed and form state after a %s click',
  async (kind) => {
    try {
      const form = document.createElement('form');
      document.body.append(form);
      const checkbox = await mount(
        'Europe',
        { controlled: true, indeterminate: true, name: 'region' },
        form,
      );
      const input = inputOf(checkbox);
      const commits: string[] = [];
      for (const name of ['input', 'change', 'ki-change']) {
        form.addEventListener(name, () => commits.push(name));
      }
      const snapshot = () => [input.checked, input.indeterminate, new FormData(form).get('region')];
      const accepted = new Promise<ReturnType<typeof snapshot>>((resolve) => {
        form.addEventListener(
          'ki-activate',
          (event) => {
            checkbox.checked = (event as CustomEvent<{ proposed: boolean }>).detail.proposed;
            checkbox.indeterminate = false;
            resolve(snapshot());
          },
          { once: true },
        );
      });

      if (kind === 'trusted') await userEvent.click(input);
      else input.click();
      expect(await accepted).toEqual([true, false, 'on']);
      expect(snapshot()).toEqual([true, false, 'on']);
      expect(commits).toEqual([]);
    } finally {
      cleanup();
    }
  },
);

it('S30 resets the committed checkbox and form value immediately and silently', async () => {
  try {
    const form = document.createElement('form');
    document.body.append(form);
    const checkbox = await mount('Europe', { controlled: true, name: 'region' }, form);
    const events: string[] = [];
    for (const name of ['ki-activate', 'input', 'change', 'ki-change']) {
      form.addEventListener(name, () => events.push(name));
    }
    checkbox.checked = true;
    expect(inputOf(checkbox).checked).toBe(true);
    expect(new FormData(form).get('region')).toBe('on');

    form.reset();

    expect(inputOf(checkbox).checked).toBe(false);
    expect(new FormData(form).has('region')).toBe(false);
    expect(events).toEqual([]);
  } finally {
    cleanup();
  }
});

it('S29 keeps default checkbox input and change after the new activation and committed form value', async () => {
  try {
    const form = document.createElement('form');
    document.body.append(form);
    const checkbox = await mount('Europe', { indeterminate: true, name: 'region' }, form);
    const events: unknown[] = [];
    for (const name of ['ki-activate', 'input', 'change']) {
      form.addEventListener(name, () =>
        events.push([name, checkbox.checked, new FormData(form).get('region')]),
      );
    }
    await page.getByRole('checkbox', { name: 'Europe' }).click();
    expect(events).toEqual([
      ['ki-activate', false, null],
      ['input', true, 'on'],
      ['change', true, 'on'],
    ]);
    expect(checkbox.indeterminate).toBe(false);
  } finally {
    cleanup();
  }
});
