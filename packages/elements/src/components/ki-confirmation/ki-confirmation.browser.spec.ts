import { expectCardSurface } from '../../../browser-tests/design-rules';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:098-ki-confirmation
import tokensCss from '@kimen/tokens/css?raw';
import pageCss from '@kimen/tokens/css/base?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineCheckbox } from '../../../dist/components/ki-checkbox.js';
import { defineCustomElement } from '../../../dist/components/ki-confirmation.js';

const browser = commands as unknown as {
  accessibilityTree: () => Promise<{ role: string; live: unknown; text: string }[] | null>;
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
  installClock: () => Promise<void>;
  fastForwardClock: (milliseconds: number) => Promise<void>;
};

const styles = document.createElement('style');
const fixture = document.createElement('main');
const heading = 'Send this email?';
const rememberLabel = 'Allow this action for the rest of this conversation';
const group = () => page.getByRole('group', { name: heading });
const approve = () => page.getByRole('button', { name: 'Send email' });
const deny = () => page.getByRole('button', { name: "Don't send" });
const remember = () => page.getByRole('checkbox', { name: rememberLabel });

beforeAll(() => {
  defineCustomElement();
  defineCheckbox();
  styles.textContent = tokensCss + pageCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(
  props: Partial<HTMLKiConfirmationElement> = {},
  parent: HTMLElement = fixture,
): HTMLKiConfirmationElement {
  const host = document.createElement('ki-confirmation');
  Object.assign(host, {
    heading,
    action: 'send_email',
    approveLabel: 'Send email',
    denyLabel: "Don't send",
    ...props,
  });
  host.innerHTML = '<dl><dt>Subject</dt><dd>Weekly report</dd></dl>';
  parent.append(host);
  return host;
}

function watchDecisions(host: HTMLKiConfirmationElement) {
  const approved = vi.fn<(event: CustomEvent<{ remember: boolean }>) => void>();
  const denied = vi.fn();
  host.addEventListener('ki-approve', approved);
  host.addEventListener('ki-deny', denied);
  return { approved, denied };
}

it('S1: a destructive request presents its tool, details, warning and decisions', async () => {
  const host = mount({
    heading: 'Delete this report?',
    action: 'delete_report',
    tone: 'danger',
    consequence: 'This report will be permanently removed.',
    approveLabel: 'Delete report',
    denyLabel: 'Keep report',
  });
  const request = page.getByRole('group', { name: 'Delete this report?' });
  await expect.element(request).toBeVisible();
  await expect.element(request.getByText('delete_report')).toBeVisible();
  await expect.element(page.getByText('Weekly report')).toBeVisible();
  await expect.element(request.getByText('This report will be permanently removed.')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Delete report' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Keep report' })).toBeVisible();
  expect(host.shadowRoot?.querySelector('ki-button[variant="primary"]')?.getAttribute('tone')).toBe(
    'danger',
  );
  expect(host.shadowRoot?.querySelector('ki-note')?.getAttribute('tone')).toBe('warning');
});

it.each([false, true])(
  'S2: approval reports remember=%s without resolving the request',
  async (selected) => {
    const host = mount({ remember: true });
    const { approved, denied } = watchDecisions(host);
    if (selected) await remember().click();
    await approve().click();
    expect(approved).toHaveBeenCalledOnce();
    expect(approved.mock.calls[0]?.[0].detail).toEqual({ remember: selected });
    expect(denied).not.toHaveBeenCalled();
    expect(host.state).toBe('pending');
  },
);

it('S3: refusal emits only denial and consumes the enclosing click', async () => {
  const host = mount({ remember: true });
  const { approved, denied } = watchDecisions(host);
  const enclosing = vi.fn();
  fixture.addEventListener('click', enclosing);
  try {
    await page.getByText(rememberLabel, { exact: true }).click();
    await expect.element(remember()).toBeChecked();
    await deny().click();
    expect(denied).toHaveBeenCalledOnce();
    expect(approved).not.toHaveBeenCalled();
    expect(enclosing).not.toHaveBeenCalled();
  } finally {
    fixture.removeEventListener('click', enclosing);
  }
});

it('S4: a conflicting reentrant decision is ignored while the host records approval', async () => {
  const host = mount();
  const { approved, denied } = watchDecisions(host);
  await expect.element(deny()).toBeVisible();
  const refuse = deny().element() as HTMLButtonElement;
  host.addEventListener(
    'ki-approve',
    () => {
      refuse.click();
    },
    { once: true },
  );

  await approve().click();
  expect(approved).toHaveBeenCalledOnce();
  expect(denied).not.toHaveBeenCalled();
  await expect.element(approve()).toBeDisabled();
  await expect.element(deny()).toBeDisabled();
});

it.each([
  ['approved', 'Approved'],
  ['denied', 'Denied'],
  ['expired', 'Expired'],
] as const)(
  'S5: %s shows one summary with outcome, action, actor and time',
  async (state, label) => {
    const host = mount({ remember: true });
    const { approved, denied } = watchDecisions(host);
    await expect.element(approve()).toBeVisible();
    host.resolvedBy = 'Mara';
    host.resolvedAt = '10:32';
    host.state = state;
    await expect
      .poll(() => host.shadowRoot?.querySelector('[role="status"]')?.textContent)
      .toBe(label);
    const summaries = host.shadowRoot?.querySelectorAll('[part="summary"]');
    expect(summaries).toHaveLength(1);
    const summary = summaries?.[0];
    if (!summary) throw new Error('Expected the resolved summary');
    const row = page.elementLocator(summary);
    await expect.element(row.getByText(label, { exact: true })).toBeVisible();
    await expect.element(row.getByText('send_email')).toBeVisible();
    await expect.element(row.getByText('Mara')).toBeVisible();
    await expect.element(row.getByText('10:32')).toBeVisible();
    expect(host.querySelector('dd')?.getClientRects()).toHaveLength(0);
    await expect.element(approve()).not.toBeInTheDocument();
    await expect.element(deny()).not.toBeInTheDocument();
    await expect.element(remember()).not.toBeInTheDocument();
    expect(approved).not.toHaveBeenCalled();
    expect(denied).not.toHaveBeenCalled();
  },
);

it.each(['state', 'action'] as const)(
  'S6: a new request through %s clears permission and unlocks decisions',
  async (change) => {
    const host = mount({ remember: true });
    await remember().click();
    await approve().click();
    if (change === 'state') {
      host.state = 'approved';
      await expect.element(approve()).not.toBeInTheDocument();
      host.state = 'pending';
    } else {
      host.action = 'publish_email';
    }

    await expect.element(approve()).toBeEnabled();
    await expect.element(remember()).not.toBeChecked();
  },
);

it('S6: an old control cannot approve a replacement before it is rendered', async () => {
  const host = mount();
  const { approved } = watchDecisions(host);
  await expect.element(approve()).toBeEnabled();
  const oldControl = approve().element() as HTMLButtonElement;

  host.action = 'replace_email';
  oldControl.click();

  expect(approved).not.toHaveBeenCalled();
  await expect.element(group().getByText('replace_email')).toBeVisible();
  await approve().click();
  expect(approved).toHaveBeenCalledOnce();
});

it('S7: the first decision reached from a destructive question is refusal', async () => {
  const host = mount({ tone: 'danger' });
  const { approved, denied } = watchDecisions(host);
  await expect.element(deny()).toBeVisible();
  expect(await host.focusPrompt()).toBe(true);

  await userEvent.keyboard('{Tab}');
  expect(deny().element().matches(':focus')).toBe(true);
  await userEvent.keyboard('{Enter}');
  expect(denied).toHaveBeenCalledOnce();
  expect(approved).not.toHaveBeenCalled();
  expect(host.shadowRoot?.activeElement).toBe(group().element());
});

it('S8: Escape leaves the request pending and reports no decision', async () => {
  const host = mount({ tone: 'danger' });
  const { approved, denied } = watchDecisions(host);
  await expect.element(group()).toBeVisible();
  await host.focusPrompt();
  await userEvent.keyboard('{Escape}');
  expect(approved).not.toHaveBeenCalled();
  expect(denied).not.toHaveBeenCalled();
  await expect.element(approve()).toBeEnabled();
});

it('S8: one hour without a decision never approves the request', {
  timeout: 3_700_000,
}, async () => {
  try {
    await browser.installClock();
  } catch {
    // A sibling spec may already have installed the shared page clock.
  }
  const host = mount({ tone: 'danger' });
  const { approved, denied } = watchDecisions(host);
  await expect.element(approve()).toBeVisible();
  await browser.fastForwardClock(3_600_000);
  expect(approved).not.toHaveBeenCalled();
  expect(denied).not.toHaveBeenCalled();
  expect(host.state).toBe('pending');
  await expect.element(approve()).toBeEnabled();
});

it('S9: the pending group is named, announced politely and passes axe', async () => {
  const host = mount({
    remember: true,
    consequence: 'Recipients will get the message immediately.',
  });
  await expect.element(group()).toBeVisible();
  await expect
    .poll(() => host.shadowRoot?.querySelector('[role="status"]')?.textContent)
    .toBe(heading);
  const tree = await browser.accessibilityTree();
  if (navigator.userAgent.includes('Chrome/')) {
    expect(
      tree?.some(
        (node) => node.role === 'status' && node.live === 'polite' && node.text === heading,
      ),
    ).toBe(true);
  }
  await expectAccessible(fixture);
});

it('S10: the waiting host can focus the group without focusing a decision', async () => {
  const anchor = document.createElement('button');
  anchor.textContent = 'Read conversation';
  fixture.append(anchor);
  anchor.focus();
  const host = mount();
  await expect.element(group()).toBeVisible();
  expect(document.activeElement).toBe(anchor);
  expect(await host.focusPrompt()).toBe(true);
  expect(host.shadowRoot?.activeElement).toBe(group().element());
});

it('S11: arrival and a host focus request preserve an editor in a shadow tree', async () => {
  const shell = document.createElement('div');
  const shadow = shell.attachShadow({ mode: 'open' });
  const editor = document.createElement('textarea');
  editor.setAttribute('aria-label', 'Message draft');
  shadow.append(editor);
  fixture.append(shell);
  editor.focus();
  const host = mount();
  await expect.element(group()).toBeVisible();
  expect(shadow.activeElement).toBe(editor);
  expect(await host.focusPrompt()).toBe(false);
  expect(shadow.activeElement).toBe(editor);
});

it('S12: approval does not submit the enclosing form or contribute data', async () => {
  const form = document.createElement('form');
  fixture.append(form);
  const submit = vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
  form.addEventListener('submit', submit);
  const host = mount({ remember: true }, form);
  const { approved } = watchDecisions(host);
  await remember().click();
  await approve().click();
  expect(approved).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
  expect([...new FormData(form).entries()]).toEqual([]);
});

it('S13: theme overrides paint the background, image, filter and heading font', async () => {
  const host = mount();
  host.style.setProperty('--ki-confirmation-bg', 'rgb(235, 244, 246)');
  host.style.setProperty('--ki-confirmation-bg-image', 'linear-gradient(transparent, transparent)');
  host.style.setProperty('--ki-confirmation-backdrop-filter', 'blur(3px)');
  host.style.setProperty('--ki-confirmation-heading-font-family', 'serif');
  await expect.element(group()).toBeVisible();
  const surface = getComputedStyle(group().element());
  expect(surface.backgroundColor).toBe('rgb(235, 244, 246)');
  expect(surface.backgroundImage).toContain('linear-gradient(');
  expect(surface.backdropFilter).toBe('blur(3px)');
  expect(
    getComputedStyle(group().getByRole('heading', { name: heading }).element()).fontFamily,
  ).toBe('serif');
});

it('S14: the leading decision sits at the right in RTL', async () => {
  const host = mount({ dir: 'rtl' });
  host.style.inlineSize = '380px';
  await expect.element(approve()).toBeVisible();
  await expect.element(deny()).toBeVisible();
  expect(deny().element().getBoundingClientRect().left).toBeGreaterThan(
    approve().element().getBoundingClientRect().right,
  );
});

it('S15: a forced palette preserves the prompt boundary and controls', async (context) => {
  const original = 'rgb(1, 2, 3)';
  fixture.style.backgroundColor = original;
  await browser.emulateForcedColors('active');
  try {
    const paletteApplies = () =>
      matchMedia('(forced-colors: active)').matches &&
      getComputedStyle(fixture).backgroundColor !== original;
    if (navigator.userAgent.includes('Chrome/')) {
      await expect.poll(paletteApplies).toBe(true);
    } else if (!paletteApplies()) {
      markBrowserNotApplicable(context, 'forced-palette');
    }
    const host = mount({ tone: 'danger' });
    const { denied } = watchDecisions(host);
    await expect.element(group()).toBeVisible();
    const surface = getComputedStyle(group().element());
    expect(Number.parseFloat(surface.borderBlockStartWidth)).toBeGreaterThan(0);
    expect(surface.borderBlockStartColor).not.toBe(surface.backgroundColor);
    expect(surface.color).not.toBe(surface.backgroundColor);
    await expect.element(approve()).toBeEnabled();
    await deny().click();
    expect(denied).toHaveBeenCalledOnce();
  } finally {
    fixture.style.removeProperty('background-color');
    await browser.emulateForcedColors(null);
  }
});

it('S16: question and decisions appear without motion under reduced motion', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    mount();
    await expect.element(group()).toBeVisible();
    await expect.element(approve()).toBeVisible();
    await expect.element(deny()).toBeVisible();
    const surface = group().element();
    expect(surface.getAnimations({ subtree: true })).toEqual([]);
    expect(getComputedStyle(surface).transitionDuration).toBe('0s');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S18: a hastily presented request with no tool cannot be approved', async () => {
  mount({ action: ' ' });
  await expect.element(group()).toBeVisible();
  await expect.element(approve()).not.toBeInTheDocument();
});

it('S21: the page stylesheet aligns slotted facts and lets the host theme them', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const host = mount();
    const list = host.querySelector('dl');
    if (!list) throw new Error('Expected the slotted description list');
    list.insertAdjacentHTML('beforeend', '<dt>To</dt><dd>Ana Rivera</dd>');
    await expect.element(group()).toBeVisible();
    await expect.element(page.getByText('Weekly report')).toBeVisible();
    const [subjectLabel, recipientLabel] = list.querySelectorAll('dt');
    const [subject, recipient] = list.querySelectorAll('dd');
    if (!subjectLabel || !recipientLabel || !subject || !recipient) {
      throw new Error('Expected two description list rows');
    }
    expect(subjectLabel.getBoundingClientRect().top).toBe(subject.getBoundingClientRect().top);
    expect(recipientLabel.getBoundingClientRect().top).toBe(recipient.getBoundingClientRect().top);
    expect(subject.getBoundingClientRect().left).toBe(recipient.getBoundingClientRect().left);
    expect(getComputedStyle(list).rowGap).toBe('4px');
    expect(getComputedStyle(subject).marginInlineStart).toBe('0px');

    host.style.setProperty('--ki-confirmation-details-row-gap', '6px');
    host.style.setProperty('--ki-confirmation-details-column-gap', '16px');
    host.style.setProperty('--ki-confirmation-supporting-fg', 'rgb(31, 43, 51)');
    host.style.setProperty('--ki-confirmation-fg', 'rgb(10, 21, 32)');
    expect(getComputedStyle(list).rowGap).toBe('6px');
    expect(getComputedStyle(list).columnGap).toBe('16px');
    expect(getComputedStyle(subjectLabel).color).toBe('rgb(31, 43, 51)');
    expect(getComputedStyle(subject).color).toBe('rgb(10, 21, 32)');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S22: the inline tool identifier uses a tighter gap than the five sections', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const host = mount({ consequence: 'The recipients will see the report.', remember: true });
    await expect.element(group()).toBeVisible();
    const surface = group().element();
    const header = surface.querySelector('.confirmation-heading');
    const action = header?.querySelector('code');
    if (!header || !action) throw new Error('Expected an inline tool identifier in the header');
    expect(header.querySelector('h3')?.textContent).toBe(heading);
    expect(action.textContent).toBe('send_email');
    expect(getComputedStyle(action).display).toBe('inline');
    expect(getComputedStyle(header).rowGap).toBe('4px');
    expect(getComputedStyle(surface).rowGap).toBe('12px');
    // Beneath the question, 4px below it and start-aligned, at caption size.
    const question = header.querySelector('h3')?.getBoundingClientRect();
    const identifier = action.closest('.confirmation-heading > *')?.getBoundingClientRect();
    if (!question || !identifier) throw new Error('Expected the question and its identifier');
    expect(identifier.top - question.bottom).toBeCloseTo(4);
    expect(identifier.left).toBeCloseTo(question.left);
    expect(getComputedStyle(action).fontSize).toBe('12px');
    expect(getComputedStyle(action).lineHeight).toBe('16px');

    const sections = [
      header,
      host.querySelector('dl'),
      surface.querySelector('ki-note'),
      surface.querySelector('[part="remember"]'),
      surface.querySelector('[part="decisions"]'),
    ].map((section) => {
      if (!section) throw new Error('Expected all five prompt sections');
      return section.getBoundingClientRect();
    });
    let previous: DOMRect | undefined;
    for (const section of sections) {
      if (previous) expect(section.top - previous.bottom).toBeCloseTo(12);
      previous = section;
    }

    host.style.setProperty('--ki-confirmation-supporting-fg', 'rgb(31, 43, 51)');
    host.style.setProperty('--ki-markdown-inline-code-bg', 'rgb(216, 235, 244)');
    expect(getComputedStyle(action).color).toBe('rgb(31, 43, 51)');
    expect(getComputedStyle(action).backgroundColor).toBe('rgb(216, 235, 244)');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S23: Space selects the themed conversation preference without dispatching a decision', async () => {
  await browser.emulateReducedMotion('reduce');
  const enclosing = vi.fn();
  fixture.addEventListener('click', enclosing);
  fixture.addEventListener('change', enclosing);
  try {
    const host = mount({ remember: true });
    const { approved, denied } = watchDecisions(host);
    host.style.setProperty('--ki-checkbox-control-size', '22px');
    host.style.setProperty('--ki-checkbox-gap', '12px');
    await expect.element(remember()).toBeVisible();
    await expect.element(remember()).not.toBeChecked();
    const label = host.shadowRoot?.querySelector('label[part="remember"]');
    const box = label?.querySelector('.remember-box');
    const mark = box?.querySelector('path');
    if (!label || !box || !mark) throw new Error('Expected the checkbox label, box and mark');
    expect(getComputedStyle(box).inlineSize).toBe('22px');
    expect(getComputedStyle(label).columnGap).toBe('12px');
    expect(getComputedStyle(mark).visibility).toBe('hidden');

    expect(await host.focusPrompt()).toBe(true);
    await userEvent.keyboard('{Tab}');
    expect(remember().element().matches(':focus')).toBe(true);
    await userEvent.keyboard(' ');
    await expect.element(remember()).toBeChecked();
    expect(getComputedStyle(mark).visibility).toBe('visible');
    host.style.setProperty('--ki-checkbox-checked-rest-bg', 'initial');
    host.style.setProperty('--ki-surface-primary-med-em', 'rgb(31, 43, 51)');
    expect(getComputedStyle(box).backgroundColor).toBe('rgb(31, 43, 51)');
    expect(approved).not.toHaveBeenCalled();
    expect(denied).not.toHaveBeenCalled();
    expect(enclosing).not.toHaveBeenCalled();
    await approve().click();
    await expect.element(remember()).toBeDisabled();
  } finally {
    fixture.removeEventListener('click', enclosing);
    fixture.removeEventListener('change', enclosing);
    await browser.emulateReducedMotion(null);
  }
});

it('S23: the conversation preference paints the box, mark and label gap of ki-checkbox', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const host = mount({ remember: true });
    const reference = document.createElement('ki-checkbox') as HTMLElement & { checked: boolean };
    reference.textContent = 'Reference preference';
    fixture.append(reference);
    const referenceControl = page.getByRole('checkbox', { name: 'Reference preference' });
    await expect.element(remember()).toBeVisible();
    await expect.element(referenceControl).toBeVisible();
    const label = host.shadowRoot?.querySelector('label[part="remember"]');
    const box = label?.querySelector('.remember-box');
    const text = label?.querySelector('span');
    const mark = box?.querySelector('path');
    const referenceRoot = reference.shadowRoot;
    const referenceLabel = referenceRoot?.querySelector('label');
    const referenceBox = referenceRoot?.querySelector('[part="control"]');
    const referenceText = referenceRoot?.querySelector('[part="label"]');
    const referenceMark = referenceRoot?.querySelector('.mark-check path');
    if (!label || !box || !text || !mark) throw new Error('Expected the preference drawing');
    if (!referenceLabel || !referenceBox || !referenceText || !referenceMark) {
      throw new Error('Expected the reference checkbox drawing');
    }
    // The painted box, its position on the label's first line and the gap to
    // the label text, as ki-checkbox draws them from the same tokens.
    const drawing = (row: Element, control: Element, caption: Element) => {
      const style = getComputedStyle(control);
      const rowStyle = getComputedStyle(row);
      const controlRect = control.getBoundingClientRect();
      return {
        size: `${style.inlineSize} x ${style.blockSize}`,
        border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
        radius: style.borderStartStartRadius,
        background: `${style.backgroundColor} ${style.backgroundImage}`,
        shadow: style.boxShadow,
        lineOffset: controlRect.top - row.getBoundingClientRect().top,
        labelGap: caption.getBoundingClientRect().left - controlRect.right,
        label: `${rowStyle.fontSize}/${rowStyle.lineHeight} ${rowStyle.fontWeight} ${rowStyle.color}`,
      };
    };
    expect(drawing(label, box, text)).toEqual(drawing(referenceLabel, referenceBox, referenceText));
    expect(getComputedStyle(mark).visibility).toBe('hidden');

    expect(await host.focusPrompt()).toBe(true);
    await userEvent.keyboard('{Tab}');
    await userEvent.keyboard(' ');
    await expect.element(remember()).toBeChecked();
    // Compare the checked paint without the focus ring the reference lacks.
    (remember().element() as HTMLInputElement).blur();
    reference.checked = true;
    await expect.element(referenceControl).toBeChecked();
    // The reference paints its checked state from the reflected attribute.
    await expect.poll(() => reference.hasAttribute('checked')).toBe(true);
    expect(drawing(label, box, text)).toEqual(drawing(referenceLabel, referenceBox, referenceText));
    expect(getComputedStyle(mark).visibility).toBe('visible');
    expect(getComputedStyle(referenceMark.parentElement as Element).opacity).toBe('1');
    expect(getComputedStyle(mark).stroke).toBe(getComputedStyle(referenceMark).stroke);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('paints a flat onmars card surface', async () => {
  mount();
  const surface = () =>
    fixture.querySelector('ki-confirmation')?.shadowRoot?.querySelector('[part="group"]');
  await expect.poll(surface).toBeTruthy();
  const part = surface();
  if (!part) throw new Error('Missing card surface');
  expectCardSurface(part);
});
