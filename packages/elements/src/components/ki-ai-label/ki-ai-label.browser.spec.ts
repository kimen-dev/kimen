import { expectFocusRing } from '../../../browser-tests/design-rules';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:089-ki-ai-label
import baseCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-ai-label.js';
import { defineCustomElement as defineKiButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as defineKiInput } from '../../../dist/components/ki-input.js';
import { mediaPreferencePollOptions } from '../../../browser-tests/media-preference';
import { settledTransform } from '../../../browser-tests/settled-transform';

const explanation = 'Written from the incident reports of the last 30 days.';
const triggerName = 'AI-generated: about this content';
const dialogName = 'About this content';
const styles = document.createElement('style');
const fixture = document.createElement('main');
const isChromium = navigator.userAgent.includes('Chrome/');

const browserCommands = commands as unknown as {
  accessibilityTree: () => Promise<{ role: string; name: string; description: string }[] | null>;
  emulateForcedColors: (mode: 'active' | null) => Promise<boolean | undefined>;
  emulateReducedMotion: (mode: 'reduce' | 'no-preference' | null) => Promise<void>;
  setMousePressed: (selector: string | null) => Promise<void>;
};

beforeAll(() => {
  defineCustomElement();
  defineKiInput();
  defineKiButton();
  styles.textContent = tokensCss + baseCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  document.documentElement.style.removeProperty('--ki-surface-primary-low-em');
  document.documentElement.style.removeProperty('--ki-text-primary-on-primary-light');
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function required<T extends Element>(element: T | null | undefined, name: string): T {
  if (!element) {
    throw new Error(`Missing ${name}`);
  }
  return element;
}

function part(host: Element, name: string): HTMLElement {
  return required(host.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`), name);
}

function mountLabel(text?: string, revertible = false) {
  const label = document.createElement('ki-ai-label');
  if (text !== undefined) {
    label.setAttribute('explanation', text);
  }
  label.toggleAttribute('revertible', revertible);
  fixture.append(label);
  return label;
}

const trigger = () => page.getByRole('button', { name: triggerName, exact: true });
const dialog = () => page.getByRole('dialog', { name: dialogName, exact: true });
const revertAction = () => page.getByRole('button', { name: 'Revert to my text', exact: true });

it.each([undefined, '', '  '])('S1 stays static when the explanation is %s', async (text) => {
  mountLabel(text, true);

  await expect.element(page.getByText('AI', { exact: true })).toBeVisible();
  await expect.element(trigger()).not.toBeInTheDocument();
  await expect.element(revertAction()).not.toBeInTheDocument();
});

it('S2 shows plain-text provenance in a non-modal dialog and dismisses outside', async () => {
  const literalExplanation = `<strong>${explanation}</strong>`;
  const label = mountLabel(literalExplanation);
  label.setAttribute('model', 'Standard');
  label.setAttribute('generated-at', '2026-11-19T10:32');
  const outside = document.createElement('button');
  outside.textContent = 'Continue';
  fixture.append(outside);

  await trigger().click();

  await expect.element(dialog()).toBeVisible();
  await expect.element(dialog()).not.toHaveAttribute('aria-modal', 'true');
  await expect.element(page.getByText(literalExplanation, { exact: true })).toBeVisible();
  await expect.element(page.getByText('Standard', { exact: true })).toBeVisible();
  await expect.element(page.getByText('2026-11-19T10:32', { exact: true })).toBeVisible();
  await expect.element(revertAction()).not.toBeInTheDocument();
  await expectAccessible(label);

  await userEvent.click(outside);

  await expect.element(dialog()).not.toBeInTheDocument();
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');

  await trigger().click();
  await expect.element(dialog()).toBeVisible();
  await trigger().click();
  await expect.element(dialog()).not.toBeInTheDocument();
});

it('S2 follows the current gap of an open explanation', async () => {
  const label = mountLabel(explanation);
  label.style.setProperty('--ki-ai-label-popover-gap', '8px');
  await trigger().click();
  await expect.element(dialog()).toBeVisible();
  const popup = part(label, 'popover');
  const anchor = part(label, 'trigger').getBoundingClientRect();
  expect(popup.getBoundingClientRect().top - anchor.bottom).toBeCloseTo(8);

  label.style.setProperty('--ki-ai-label-popover-gap', '24px');
  await expect.poll(() => popup.getBoundingClientRect().top - anchor.bottom).toBeCloseTo(24);
});

it('S3 sends one revert request without changing or submitting the field', async () => {
  const label = mountLabel(explanation, true);
  label.slot = 'end';
  const form = document.createElement('form');
  const field = document.createElement('ki-input');
  field.setAttribute('label', 'Subject');
  field.setAttribute('name', 'subject');
  field.setAttribute('value', 'Incident summary');
  field.append(label);
  form.append(field);
  fixture.append(form);
  const reverted = vi.fn();
  const submitted = vi.fn((event: Event) => {
    event.preventDefault();
  });
  form.addEventListener('ki-revert', reverted);
  form.addEventListener('submit', submitted);

  await trigger().click();
  await expectAccessible(form);
  await revertAction().click();

  expect(reverted).toHaveBeenCalledTimes(1);
  expect(reverted.mock.calls[0]?.[0]).toMatchObject({ bubbles: true, composed: true });
  expect(submitted).not.toHaveBeenCalled();
  expect(new FormData(form).get('subject')).toBe('Incident summary');
  await expect.element(dialog()).not.toBeInTheDocument();
  expect(label.shadowRoot?.activeElement).toBe(part(label, 'trigger'));
});

it('S4 opens on Enter and returns focus on Escape', async () => {
  const label = mountLabel(explanation, true);
  await expect.element(trigger()).toBeVisible();
  const button = part(label, 'trigger');
  button.focus();

  await userEvent.keyboard('{Enter}');

  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
  expect(label.shadowRoot?.activeElement).toBe(part(label, 'popover'));

  await userEvent.keyboard('{Escape}');

  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
  await expect.element(dialog()).not.toBeInTheDocument();
  expect(label.shadowRoot?.activeElement).toBe(button);
});

it('S5 Tabs from the explanation to its action and then out to the next control', async () => {
  const label = mountLabel(explanation, true);
  const next = document.createElement('button');
  next.tabIndex = 0;
  next.textContent = 'Next';
  fixture.append(next);
  await expect.element(trigger()).toBeVisible();
  part(label, 'trigger').focus();
  await userEvent.keyboard(' ');
  await expect.element(dialog()).toBeVisible();

  await userEvent.tab();
  expect(label.shadowRoot?.activeElement).toBe(part(label, 'revert'));

  await userEvent.tab();

  expect(document.activeElement).toBe(next);
  await expect.element(dialog()).not.toBeInTheDocument();
});

it('S6 exposes the collapsed disclosure and opens its named dialog', async () => {
  const label = mountLabel(explanation);

  await expect.element(trigger()).toHaveAccessibleName(triggerName);
  await expect.element(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
  await expect.element(dialog()).not.toBeInTheDocument();

  await trigger().click();

  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
  await expect.element(dialog()).toBeVisible();
  expect(dialog().element()).toBe(part(label, 'popover'));
});

function describedText(input: HTMLElement): string {
  const tree = input.getRootNode() as ShadowRoot;
  return (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => required(tree.getElementById(id), id).textContent.trim())
    .join(' ');
}

it('S7 combines the input help and suggestion in the textbox description', async () => {
  const label = mountLabel();
  label.slot = 'end';
  const field = document.createElement('ki-input');
  field.setAttribute('label', 'Subject');
  field.setAttribute('help-text', 'Keep it brief.');
  field.append(label);
  fixture.append(field);
  const textbox = page.getByRole('textbox', { name: 'Subject', exact: true });

  await expect.element(textbox).toBeVisible();
  const input = part(field, 'input');
  input.focus();

  await expect.poll(() => describedText(input)).toBe('Keep it brief. Suggested by AI');
  if (isChromium) {
    await expect
      .poll(async () => {
        const nodes = await browserCommands.accessibilityTree();
        return nodes?.find((node) => node.role === 'textbox' && node.name === 'Subject')
          ?.description;
      })
      .toBe('Keep it brief. Suggested by AI');
  }
  field.setAttribute('ai-suggestion-text', 'AI suggestion');
  await expect.poll(() => describedText(input)).toBe('Keep it brief. AI suggestion');

  label.remove();

  await expect.poll(() => describedText(input)).toBe('Keep it brief.');
});

it('S8 submits only the native field value', async () => {
  fixture.innerHTML = `<form><ki-input label="Subject" name="subject" value="Incident summary">
    <ki-ai-label slot="end"></ki-ai-label></ki-input></form>`;
  const form = required(fixture.querySelector('form'), 'the form');
  const submitted = vi.fn((event: Event) => {
    event.preventDefault();
    return [...new FormData(form)];
  });
  form.addEventListener('submit', submitted);
  await expect.element(page.getByRole('textbox', { name: 'Subject' })).toBeVisible();

  form.requestSubmit();

  expect(submitted).toHaveReturnedWith([['subject', 'Incident summary']]);
});

it('S9 resolves the mark colors from reassigned theme tokens', async () => {
  const label = mountLabel();
  document.documentElement.style.setProperty('--ki-surface-primary-low-em', 'navy');
  document.documentElement.style.setProperty('--ki-text-primary-on-primary-light', 'white');
  await expect.element(page.getByText('AI', { exact: true })).toBeVisible();

  const style = getComputedStyle(part(label, 'label'));
  expect(style.backgroundColor).toBe('rgb(0, 0, 128)');
  expect(style.color).toBe('rgb(255, 255, 255)');
  expect(style.backgroundImage).toBe('none');
});

it('S10 puts the sparkles at the logical start in RTL', async () => {
  fixture.dir = 'rtl';
  const label = mountLabel();
  await expect.element(page.getByText('AI', { exact: true })).toBeVisible();

  const text = required(part(label, 'label').querySelector('span'), 'the AI text');
  expect(part(label, 'icon').getBoundingClientRect().left).toBeGreaterThan(
    text.getBoundingClientRect().right,
  );
});

it('S11 preserves the outlines of the mark and panel in forced colors', async (context) => {
  const label = mountLabel(explanation);
  await expect.element(trigger()).toBeVisible();
  try {
    const result = await browserCommands.emulateForcedColors('active');
    if (result === false) {
      expect(isChromium).toBe(false);
      markBrowserNotApplicable(context, 'forced-colors-query');
    }
    await trigger().click();
    await expect.element(dialog()).toBeVisible();
    const witness = document.createElement('span');
    witness.style.backgroundColor = 'rgb(1, 2, 3)';
    witness.style.color = 'CanvasText';
    fixture.append(witness);
    if (getComputedStyle(witness).backgroundColor === 'rgb(1, 2, 3)') {
      expect(isChromium).toBe(false);
      markBrowserNotApplicable(context, 'forced-palette');
    }

    const forcedText = getComputedStyle(witness).color;
    for (const name of ['label', 'popover']) {
      const style = getComputedStyle(part(label, name));
      expect(style.borderBlockStartStyle).toBe('solid');
      expect(style.borderBlockStartColor).toBe(forcedText);
    }
  } finally {
    await browserCommands.emulateForcedColors(null);
  }
});

it('S12 opens without animation under reduced motion', async () => {
  const label = mountLabel(explanation);
  await expect.element(trigger()).toBeVisible();
  try {
    await browserCommands.emulateReducedMotion('reduce');
    await trigger().click();

    await expect.element(dialog()).toBeVisible();
    expect(part(label, 'popover').getAnimations({ subtree: true })).toEqual([]);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

function mountReferenceButton() {
  const reference = document.createElement('ki-button');
  reference.setAttribute('variant', 'secondary');
  reference.setAttribute('tone', 'neutral');
  reference.setAttribute('size', 'xs');
  reference.textContent = 'Reference';
  fixture.append(reference);
  return page.getByRole('button', { name: 'Reference', exact: true });
}

it('S14 matches the small AI mark and trigger to the extra-small button geometry', async () => {
  const label = mountLabel(explanation);
  const reference = mountReferenceButton();
  await expect.element(trigger()).toBeVisible();
  await expect.element(reference).toBeVisible();

  const mark = part(label, 'label');
  expect(mark.getBoundingClientRect().height).toBeCloseTo(
    reference.element().getBoundingClientRect().height,
  );
  expect(getComputedStyle(mark).borderStartStartRadius).toBe(
    getComputedStyle(reference.element()).borderStartStartRadius,
  );
  expect(getComputedStyle(trigger().element()).borderStartStartRadius).toBe(
    getComputedStyle(mark).borderStartStartRadius,
  );
});

function stateLayer(control: Element) {
  return getComputedStyle(control).backgroundImage.replace(/,\s*none$/u, '');
}

it('S15 paints the same hover layer as the filled secondary button', async (test) => {
  if (!matchMedia('(hover: hover)').matches) markBrowserNotApplicable(test, 'requires-hover');
  const label = mountLabel(explanation);
  const reference = mountReferenceButton();
  await expect.element(reference).toBeVisible();
  await expect.element(trigger()).toBeVisible();
  try {
    await browserCommands.emulateReducedMotion('reduce');
    const mark = part(label, 'label');
    const rest = getComputedStyle(mark).backgroundImage;
    await reference.hover();
    const layer = getComputedStyle(reference.element()).backgroundImage;
    expect(layer).toContain('linear-gradient');
    await trigger().hover();
    expect(getComputedStyle(mark).backgroundImage).not.toBe(rest);
    expect(stateLayer(mark)).toBe(layer);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it.each(['no-preference', 'reduce'] as const)(
  'S16 matches the filled secondary button while pressed with motion set to %s',
  async (motion) => {
    const label = mountLabel(explanation);
    const reference = mountReferenceButton();
    await expect.element(reference).toBeVisible();
    await expect.element(trigger()).toBeVisible();
    const button = reference.element();
    const disclosure = trigger().element();
    const durations = () =>
      [button, disclosure].map((control) => getComputedStyle(control).transitionDuration);
    // Prime the style resolvers before WebKit processes the preference change.
    durations();
    try {
      await browserCommands.emulateReducedMotion(motion);
      await expect
        .poll(() => durations().every((duration) => duration === '0s'), mediaPreferencePollOptions)
        .toBe(motion === 'reduce');
      await browserCommands.setMousePressed('ki-button [part="button"]');
      await expect
        .poll(() => settledTransform(button))
        .toBe(motion === 'reduce' ? 'none' : 'matrix(0.98, 0, 0, 0.98, 0, 0)');
      expect(button.matches(':active')).toBe(true);
      const { backgroundImage, transform } = getComputedStyle(button);
      expect(backgroundImage).toContain('linear-gradient');
      await browserCommands.setMousePressed(null);
      await browserCommands.setMousePressed('ki-ai-label [part="trigger"]');
      expect(disclosure.matches(':active')).toBe(true);
      expect(stateLayer(part(label, 'label'))).toBe(backgroundImage);
      await expect.poll(() => settledTransform(disclosure)).toBe(transform);
    } finally {
      await browserCommands.setMousePressed(null);
      await browserCommands.emulateReducedMotion(null);
    }
  },
);

it('paints the keyboard focus glow around the provenance trigger', async () => {
  const host = mountLabel('Generated from the original draft.');
  await expect.element(page.getByRole('button', { name: triggerName })).toBeVisible();
  await userEvent.keyboard('{Tab}');
  const trigger = part(host, 'trigger');
  trigger.focus();
  expectFocusRing(trigger);
});
