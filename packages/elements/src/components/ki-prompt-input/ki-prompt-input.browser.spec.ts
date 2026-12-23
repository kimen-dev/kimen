// @spec:116-ki-prompt-input
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { mediaPreferencePollOptions } from '../../../browser-tests/media-preference';

interface Composer extends HTMLElement {
  status: 'idle' | 'submitted' | 'streaming';
  value: string;
}

const tokens = document.createElement('style');
const media = commands as unknown as {
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineAllComponents();
  tokens.textContent = tokensCss + material3Css;
  document.head.append(tokens);
});

afterEach(async () => {
  document.body.replaceChildren();
  document.documentElement.style.removeProperty('--ki-surface-s1');
  await parkPointer();
});

afterAll(() => {
  tokens.remove();
});

async function mount(attributes = '', wrapper = '<main>CONTENT</main>'): Promise<Composer> {
  document.body.innerHTML = wrapper.replace(
    'CONTENT',
    `<ki-prompt-input label="Message Kimen Assistant" ${attributes}></ki-prompt-input>`,
  );
  await expect
    .element(page.getByRole('textbox', { name: 'Message Kimen Assistant' }))
    .toBeVisible();
  const host = document.querySelector<Composer>('ki-prompt-input');
  if (!host) throw new Error('Missing composer');
  return host;
}

function requiredElement<K extends keyof HTMLElementTagNameMap>(name: K): HTMLElementTagNameMap[K] {
  const element = document.querySelector(name);
  if (!element) throw new Error(`Missing ${name}`);
  return element;
}

function part(host: Element, name: string): HTMLElement {
  const element = host.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (element === null || element === undefined) throw new Error(`Missing part ${name}`);
  return element;
}

function textbox(host: Composer): HTMLTextAreaElement {
  const control = part(host, 'textarea');
  if (!(control instanceof HTMLTextAreaElement)) throw new Error('Expected a native textarea');
  return control;
}

function file(name = 'incidents.csv', size = 3, type = 'text/csv'): File {
  return new File(['a'.repeat(size)], name, { type });
}

function files(...entries: File[]): DataTransfer {
  const transfer = new DataTransfer();
  for (const entry of entries) transfer.items.add(entry);
  return transfer;
}

function drop(host: Composer, ...entries: File[]): void {
  part(host, 'field').dispatchEvent(
    new DragEvent('drop', { dataTransfer: files(...entries), bubbles: true, cancelable: true }),
  );
}

function paste(host: Composer, clipboardData: DataTransfer): ClipboardEvent {
  const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
  // Firefox can drop files when a drag DataTransfer passes through the clipboard constructor.
  Object.defineProperty(event, 'clipboardData', { value: clipboardData });
  textbox(host).dispatchEvent(event);
  return event;
}

function requests(host: Composer, name: 'ki-submit' | 'ki-stop' = 'ki-submit') {
  const listener = vi.fn<(event: Event) => void>();
  host.addEventListener(name, listener);
  return listener;
}

function expectDraft(event: Event | undefined, text: string, entries: File[] = []): void {
  expect(event).toBeInstanceOf(CustomEvent);
  expect((event as CustomEvent<unknown>).detail).toEqual({ text, files: entries });
}

const removeFile = (name = 'incidents.csv') => page.getByRole('button', { name: `Remove ${name}` });
const sendButton = () => page.getByRole('button', { name: 'Send', exact: true });
const stopButton = () => page.getByRole('button', { name: 'Stop generating' });

it('S1 sends the original text and files, clears the draft and focuses the textarea', async () => {
  const host = await mount('accept=".csv" value=" Summarise the incidents "');
  const attached = file();
  drop(host, attached);
  await expect.element(removeFile()).toBeVisible();
  const sent = requests(host);
  const input = vi.fn(() => host.value);
  host.addEventListener('input', input);
  await userEvent.click(sendButton());
  expect(sent).toHaveBeenCalledTimes(1);
  expectDraft(sent.mock.calls[0]?.[0], ' Summarise the incidents ', [attached]);
  expect(input).toHaveReturnedWith('');
  await expect.poll(() => textbox(host).value).toBe('');
  await expect.poll(() => host.shadowRoot?.activeElement).toBe(textbox(host));
  await expect.element(removeFile()).not.toBeInTheDocument();
});

it('S2 grows for multiple lines and scrolls at the token-backed height cap', async () => {
  const host = await mount('value="Hello"');
  const control = textbox(host);
  const initial = control.getBoundingClientRect().height;
  host.value = 'One\nTwo\nThree\nFour\nFive';
  await expect.poll(() => control.getBoundingClientRect().height).toBeGreaterThan(initial);
  host.style.setProperty('--ki-prompt-input-max-height', '8rem');
  host.value = 'Line of text\n'.repeat(40);
  await expect.poll(() => Math.abs(control.getBoundingClientRect().height - 128)).toBeLessThan(0.5);
  expect(control.scrollHeight).toBeGreaterThan(control.clientHeight);
  control.scrollTop = control.scrollHeight;
  expect(control.scrollTop).toBeGreaterThan(0);
});

it.each(['picker', 'drop', 'paste'])('S3 accepts CSV files using %s', async (source) => {
  const host = await mount('accept=".csv" max-size="10"');
  const entry = file();
  if (source === 'picker') {
    const picker = host.shadowRoot?.querySelector<HTMLInputElement>('input[type=file]');
    if (!picker) throw new Error('Missing file picker');
    const open = vi.fn((event: MouseEvent) => {
      event.preventDefault();
    });
    picker.addEventListener('click', open);
    const attach = page.getByRole('button', { name: 'Attach files' });
    await userEvent.click(attach);
    expect(open).toHaveBeenCalledTimes(1);
    expect(picker.accept).toBe('.csv');
    picker.files = files(entry).files;
    picker.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (source === 'drop') {
    drop(host, entry);
  } else {
    expect(paste(host, files(entry)).defaultPrevented).toBe(true);
    const mixed = files(file('notes.csv'));
    mixed.setData('text/plain', 'Preserve ordinary paste');
    expect(paste(host, mixed).defaultPrevented).toBe(false);
    await expect.element(removeFile('notes.csv')).toBeVisible();
  }
  await expect.element(page.getByRole('list', { name: 'Attachments' })).toBeVisible();
  await expect.poll(() => part(host, 'attachments').textContent).toContain(entry.name);
});

it('S4 reports type, byte and count failures while keeping valid files from the same batch', async () => {
  const host = await mount('accept=".csv" max-files="2" max-size="10"');
  drop(host, file());
  await expect.element(removeFile()).toBeVisible();
  drop(
    host,
    file('photo.png', 2, 'image/png'),
    file('oversized.csv', 11),
    file('second.csv'),
    file('third.csv'),
  );
  await expect.element(removeFile('second.csv')).toBeVisible();
  await expect.poll(() => part(host, 'feedback').textContent).toMatch(/photo\.png.*file type/i);
  expect(part(host, 'feedback').textContent).toMatch(/oversized\.csv.*size/i);
  expect(part(host, 'feedback').textContent).toMatch(/third\.csv.*maximum number/i);
  expect(part(host, 'feedback').getAttribute('aria-live')).toBe('polite');
  expect(part(host, 'attachments').querySelectorAll('li')).toHaveLength(2);
});

it('S5 emits Stop while streaming, preserving the next draft', async () => {
  const host = await mount('status="streaming" value="Next message"');
  const stopped = requests(host, 'ki-stop');
  const sent = requests(host);
  await userEvent.click(stopButton());
  expect(stopped).toHaveBeenCalledTimes(1);
  expect(sent).not.toHaveBeenCalled();
  expect(textbox(host).value).toBe('Next message');
  await expect.element(sendButton()).not.toBeInTheDocument();
});

it('S6 prevents repeated sends while submitted', async () => {
  const host = await mount('status="submitted" value="Next message"');
  const sent = requests(host);
  await expect.element(sendButton()).toBeDisabled();
  textbox(host).focus();
  await userEvent.keyboard('{Enter}');
  expect(sent).not.toHaveBeenCalled();
  expect(textbox(host).value).toBe('Next message');
});

it('S7 hides attachment controls when accepted types are empty', async () => {
  const host = await mount();
  drop(host, file());
  await expect.element(page.getByRole('button', { name: 'Attach files' })).not.toBeInTheDocument();
  await expect.element(page.getByRole('list', { name: 'Attachments' })).not.toBeInTheDocument();
});

it('S7 removes selected files when the accept attribute is removed', async () => {
  const host = await mount('accept=".csv"');
  drop(host, file());
  await expect.element(removeFile()).toBeVisible();
  host.removeAttribute('accept');
  await expect.element(page.getByRole('list', { name: 'Attachments' })).not.toBeInTheDocument();
  await expect.element(sendButton()).toBeDisabled();
});

it('supports the tools and attachments slots with caller-owned content', async () => {
  const host = await mount('accept=".csv"');
  host.innerHTML =
    '<button type="button" slot="tools">Model: Standard</button><li slot="attachments">Context.csv</li>';
  await expect.element(page.getByRole('button', { name: 'Model: Standard' })).toBeVisible();
  await expect.element(page.getByRole('list', { name: 'Attachments' })).toBeVisible();
  const attachment = page.getByText('Context.csv', { exact: true });
  await expect.element(attachment).toBeVisible();
  expect(attachment.element().assignedSlot?.parentElement).toBe(part(host, 'attachments'));
});

it('sends attachment-only drafts and disables empty or whitespace-only drafts', async () => {
  const host = await mount('accept=".csv" value=" "');
  const sent = requests(host);
  await expect.element(sendButton()).toBeDisabled();
  const entry = file();
  drop(host, entry);
  await userEvent.click(sendButton());
  expectDraft(sent.mock.calls[0]?.[0], ' ', [entry]);
});

it('S8 Enter sends without adding a newline', async () => {
  const host = await mount('value="Hello"');
  const sent = requests(host);
  textbox(host).focus();
  await userEvent.keyboard('{Enter}');
  expect(sent).toHaveBeenCalledTimes(1);
  expectDraft(sent.mock.calls[0]?.[0], 'Hello');
});

it.each([
  ['enter', '{Shift>}{Enter}{/Shift}'],
  ['mod-enter', '{Enter}'],
  ['mod-enter', '{Shift>}{Enter}{/Shift}'],
])('S9 %s keeps %s as a newline', async (mode, keys) => {
  const host = await mount(`submit-on="${mode}" value="Hello"`);
  const sent = requests(host);
  const control = textbox(host);
  control.focus();
  control.setSelectionRange(5, 5);
  await userEvent.keyboard(keys);
  expect(control.value).toBe('Hello\n');
  expect(host.value).toBe('Hello\n');
  expect(sent).not.toHaveBeenCalled();
});

it.each([
  ['enter', '{Shift>}{Enter>3/}{/Shift}'],
  ['mod-enter', '{Enter>3/}'],
  ['mod-enter', '{Shift>}{Enter>3/}{/Shift}'],
])('S9 %s inserts every newline while %s is held', async (mode, keys) => {
  const host = await mount(`submit-on="${mode}" value="Hello"`);
  const sent = requests(host);
  const control = textbox(host);
  control.focus();
  control.setSelectionRange(5, 5);
  await userEvent.keyboard(keys);
  expect(control.value).toBe('Hello\n\n\n');
  expect(host.value).toBe('Hello\n\n\n');
  expect(sent).not.toHaveBeenCalled();
});

it.each(['Control', 'Meta'])('S10 %s+Enter sends in modifier mode', async (modifier) => {
  const host = await mount('submit-on="mod-enter" value="Hello"');
  const sent = requests(host);
  textbox(host).focus();
  await userEvent.keyboard(`{${modifier}>}{Enter}{/${modifier}}`);
  expect(sent).toHaveBeenCalledTimes(1);
  expectDraft(sent.mock.calls[0]?.[0], 'Hello');
});

it('leaves composition and repeated Enter events to the native editor without submitting', async () => {
  const host = await mount('value="Hello"');
  const sent = requests(host);
  for (const options of [{ isComposing: true }, { repeat: true }]) {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
      ...options,
    });
    textbox(host).dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  }
  expect(sent).not.toHaveBeenCalled();
});

it('S11 removes a file with Space and returns focus to the textarea', async () => {
  const host = await mount('accept=".csv"');
  drop(host, file());
  await expect.element(removeFile()).toBeVisible();
  (removeFile().element() as HTMLButtonElement).focus();
  await userEvent.keyboard(' ');
  await expect.element(removeFile()).not.toBeInTheDocument();
  expect(host.shadowRoot?.activeElement).toBe(textbox(host));
});

it('S12 exposes named controls, a list and a persistent polite live region', async () => {
  const host = await mount('accept=".csv" value="Text"');
  drop(host, file());
  await expect.element(sendButton()).toBeEnabled();
  const live = part(host, 'status');
  expect(live.getAttribute('role')).toBe('status');
  expect(live.getAttribute('aria-live')).toBe('polite');
  expect(live.textContent).toBe('');
  host.status = 'streaming';
  await expect.element(stopButton()).toBeEnabled();
  await expect
    .element(page.getByRole('textbox', { name: 'Message Kimen Assistant' }))
    .toBeVisible();
  await expect.element(page.getByRole('list', { name: 'Attachments' })).toBeVisible();
  await expect.element(removeFile()).toBeEnabled();
  expect(part(host, 'status')).toBe(live);
  expect(live.textContent).toBe('Writing…');
  await expectAccessible(requiredElement('main'));
});

describe('form participation', () => {
  const form = () => requiredElement('form');
  const wrap = '<main><form><fieldset>CONTENT</fieldset></form></main>';

  it('S13 contributes current text under name and Send leaves the enclosing form alone', async () => {
    const host = await mount('name="message" accept=".csv"', wrap);
    await userEvent.fill(page.getByRole('textbox'), 'Edited');
    drop(host, file());
    await expect.element(removeFile()).toBeVisible();
    expect(new FormData(form()).getAll('message')).toEqual(['Edited']);
    const submitted = vi.fn((event: Event) => {
      event.preventDefault();
    });
    form().addEventListener('submit', submitted);
    await userEvent.click(sendButton());
    expect(submitted).not.toHaveBeenCalled();
  });

  it('S14 resets to default text and clears files', async () => {
    const host = await mount('name="message" value="Hello" accept=".csv"', wrap);
    drop(host, file());
    await expect.element(removeFile()).toBeVisible();
    await userEvent.fill(page.getByRole('textbox'), 'Edited');
    form().reset();
    await expect.poll(() => textbox(host).value).toBe('Hello');
    expect(new FormData(form()).get('message')).toBe('Hello');
    await expect.element(removeFile()).not.toBeInTheDocument();
  });

  it('S15 a disabled fieldset disables controls and omits the value', async () => {
    await mount('name="message" value="Hello"', wrap);
    const fieldset = requiredElement('fieldset');
    fieldset.disabled = true;
    await expect.element(page.getByRole('textbox')).toBeDisabled();
    await expect.element(sendButton()).toBeDisabled();
    expect(new FormData(form()).has('message')).toBe(false);
    fieldset.disabled = false;
    await expect.element(sendButton()).toBeEnabled();
  });
});

it('S16 uses the surrounding raised surface token', async () => {
  const host = await mount();
  document.documentElement.style.setProperty('--ki-surface-s1', 'rgb(222, 231, 238)');
  await expect
    .poll(() => getComputedStyle(part(host, 'field')).backgroundColor)
    .toBe('rgb(222, 231, 238)');
});

it('S17 mirrors attachment and send positions in RTL without overflow', async () => {
  const host = await mount('accept=".csv" value="Text"');
  host.style.inlineSize = '220px';
  host.value = 'LongDraft'.repeat(20);
  drop(host, file(`${'LongFilename'.repeat(12)}.csv`));
  await expect.element(page.getByRole('list', { name: 'Attachments' })).toBeVisible();
  const attach = part(host, 'attach');
  const send = part(host, 'send');
  expect(attach.getBoundingClientRect().x).toBeLessThan(send.getBoundingClientRect().x);
  host.dir = 'rtl';
  await expect
    .poll(() => attach.getBoundingClientRect().x > send.getBoundingClientRect().x)
    .toBe(true);
  const field = part(host, 'field');
  expect(getComputedStyle(textbox(host)).direction).toBe('rtl');
  expect(field.scrollWidth - field.clientWidth).toBeLessThanOrEqual(0.5);
});

it('S19 keeps the border and keyboard focus visible in forced colours', async (context) => {
  const host = await mount();
  const field = part(host, 'field');
  const control = textbox(host);
  await userEvent.tab();
  const normal = getComputedStyle(field).outlineColor;
  try {
    await media.emulateForcedColors('active');
    const forcedColors = matchMedia('(forced-colors: active)');
    if (!navigator.userAgent.includes('Chrome/') && !forcedColors.matches) {
      markBrowserNotApplicable(context, 'forced-colors-query');
      return;
    }
    await expect.poll(() => forcedColors.matches).toBe(true);
    expect(host.shadowRoot?.activeElement).toBe(control);
    expect(getComputedStyle(field).borderBlockStartStyle).toBe('solid');
    expect(getComputedStyle(field).outlineStyle).toBe('solid');
    expect(parseFloat(getComputedStyle(field).outlineWidth)).toBeGreaterThan(0);
    expect(getComputedStyle(field).outlineColor).not.toBe(normal);
  } finally {
    await media.emulateForcedColors(null);
  }
});

it('S20 exposes writing in reduced motion without animating the state change', async () => {
  const host = await mount();
  try {
    // WebKit refreshes the media query on shadow roots present during the change.
    await media.emulateReducedMotion('reduce');
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    await expect
      .poll(
        () => getComputedStyle(part(host, 'send')).transitionDuration,
        mediaPreferencePollOptions,
      )
      .toBe('0s');
    host.status = 'streaming';
    await expect.element(stopButton()).toBeVisible();
    expect(part(host, 'status').textContent).toBe('Writing…');
    expect(part(host, 'field').getAnimations({ subtree: true })).toEqual([]);
    expect((stopButton().element() as HTMLButtonElement).getAnimations()).toEqual([]);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it.each(['click', 'Tab'])(
  'S21 shows one composer ring when the draft gains focus by %s',
  async (method) => {
    const host = await mount();
    const field = part(host, 'field');
    const control = textbox(host);
    expect(getComputedStyle(field).outlineStyle).toBe('none');
    const restBorder = getComputedStyle(field).borderBlockStartColor;
    if (method === 'click') {
      await userEvent.click(page.getByRole('textbox'));
    } else {
      await userEvent.tab();
    }
    expect(host.shadowRoot?.activeElement).toBe(control);
    const focusedField = getComputedStyle(field);
    expect(focusedField.outlineStyle).toBe('solid');
    expect(parseFloat(focusedField.outlineWidth)).toBeGreaterThan(0);
    expect(focusedField.boxShadow).not.toBe('none');
    expect(focusedField.borderBlockStartColor).toBe(restBorder);
    expect(parseFloat(focusedField.borderStartStartRadius)).toBeGreaterThan(0);
    expect(getComputedStyle(control).outlineStyle).toBe('none');
    // No other box, the host included, paints a second indicator.
    expect(getComputedStyle(host).outlineStyle).toBe('none');
    const painted = [...(host.shadowRoot?.querySelectorAll('*') ?? [])].filter((element) => {
      const style = getComputedStyle(element);
      return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
    });
    expect(painted.map((element) => element.getAttribute('part') ?? element.localName)).toEqual([
      'field',
    ]);
  },
);

it('S22 holds the composer width steady in a shrink-to-fit flex row', async () => {
  const host = await mount(
    '',
    '<main style="display:inline-flex;max-inline-size:32rem"><button>Options</button>CONTENT</main>',
  );
  const field = part(host, 'field');
  const control = textbox(host);
  const initialWidth = field.getBoundingClientRect().width;
  const initialHeight = control.clientHeight;
  await userEvent.click(page.getByRole('textbox'));
  for (const word of 'A wider draft that wraps in the composer '.repeat(6).trimEnd().split(' ')) {
    await userEvent.keyboard(`${word} `);
    expect(field.getBoundingClientRect().width).toBe(initialWidth);
  }
  await expect.element(sendButton()).toBeEnabled();
  expect(field.getBoundingClientRect().width).toBe(initialWidth);
  // The draft wrapped inside the composer instead of widening it.
  expect(control.clientHeight).toBeGreaterThan(initialHeight);
});

it('S23 fits each typed word and trailing space until scrolling at the height cap', async () => {
  const host = await mount('value="Start "', '<main style="inline-size:11rem">CONTENT</main>');
  const control = textbox(host);
  control.focus();
  const initialHeight = control.clientHeight;
  const heightCap = Math.round(parseFloat(getComputedStyle(control).maxBlockSize));
  let grewBeforeScrolling = false;

  for (const word of 'Short wording wraps across the composer as the draft grows '
    .repeat(6)
    .trimEnd()
    .split(' ')) {
    const text = `${word} `;
    const end = control.value.length;
    control.setRangeText(text, end, end, 'end');
    control.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        composed: true,
        data: text,
        inputType: 'insertText',
      }),
    );
    if (control.scrollHeight > control.clientHeight) {
      expect(control.clientHeight).toBe(heightCap);
      expect(grewBeforeScrolling).toBe(true);
      return;
    }
    grewBeforeScrolling ||= control.clientHeight > initialHeight;
  }

  expect.fail('Expected the draft to exceed the height cap and scroll');
});

it('S23 grows through a line break that a typed trailing space causes', async () => {
  const host = await mount('', '<main style="inline-size:11rem">CONTENT</main>');
  const control = textbox(host);
  const heightCap = Math.round(parseFloat(getComputedStyle(control).maxBlockSize));
  const overflowBelowCap: string[] = [];
  // Composed input events reach the host after the composer's own handler, before the next frame.
  host.addEventListener('input', () => {
    if (control.scrollHeight > control.clientHeight && control.clientHeight < heightCap) {
      overflowBelowCap.push(JSON.stringify(control.value));
    }
  });
  await userEvent.click(page.getByRole('textbox'));
  const oneLine = control.clientHeight;

  // Fill the first line with the longest run of letters that still fits on it.
  for (let typed = 0; typed < 200 && control.clientHeight === oneLine; typed += 1) {
    await userEvent.keyboard('a');
  }
  expect(control.clientHeight).toBeGreaterThan(oneLine);
  await userEvent.keyboard('{Backspace}');
  expect(control.clientHeight).toBe(oneLine);

  // Trailing spaces then wrap onto the next line, and the editor grows with them.
  for (let typed = 0; typed < 20 && control.clientHeight === oneLine; typed += 1) {
    await userEvent.keyboard(' ');
  }
  expect(control.value).toMatch(/^a+ +$/);
  expect(control.clientHeight).toBeGreaterThan(oneLine);
  expect(control.scrollHeight).toBeLessThanOrEqual(control.clientHeight);

  for (const word of 'Short wording wraps across the composer as the draft grows '
    .repeat(6)
    .trimEnd()
    .split(' ')) {
    await userEvent.keyboard(`${word} `);
    if (control.scrollHeight > control.clientHeight) break;
  }
  expect(control.clientHeight).toBe(heightCap);
  expect(control.scrollHeight).toBeGreaterThan(control.clientHeight);
  expect(overflowBelowCap).toEqual([]);
});

it.each([
  ['attach', 'accept=".csv"'],
  ['send', 'value="Ready"'],
  ['stop', 'status="streaming"'],
])('S24 paints an individual focus ring when tabbing to %s', async (action, attributes) => {
  const host = await mount(attributes);
  await userEvent.tab();
  expect(host.shadowRoot?.activeElement).toBe(textbox(host));
  await userEvent.tab();
  const button = part(host, action);
  expect(host.shadowRoot?.activeElement).toBe(button);
  expect(getComputedStyle(button).outlineStyle).toBe('solid');
  expect(parseFloat(getComputedStyle(button).outlineWidth)).toBeGreaterThan(0);
  expect(getComputedStyle(part(host, 'field')).outlineStyle).toBe('none');
});

it('S25 paints the enclosure ring with the large button corner', async () => {
  const host = await mount('', '<main>CONTENT<ki-button size="lg">Reference</ki-button></main>');
  const reference = page.getByRole('button', { name: 'Reference' });
  await expect.element(reference).toBeVisible();
  await userEvent.tab();

  const field = part(host, 'field');
  const draft = textbox(host);
  expect(host.shadowRoot?.activeElement).toBe(draft);
  expect(draft.getBoundingClientRect().height).toBeCloseTo(
    reference.element().getBoundingClientRect().height,
  );
  expect(getComputedStyle(field).borderStartStartRadius).toBe(
    getComputedStyle(reference.element()).borderStartStartRadius,
  );
  expect(getComputedStyle(field).outlineStyle).toBe('solid');
  expect(getComputedStyle(draft).outlineStyle).toBe('none');
});

describe('prompt mentions', () => {
  const csv = { id: 'release-csv', kind: 'file', label: 'q3-runs.csv' };
  const editor = () => page.getByRole('textbox', { name: 'Message Kimen Assistant' });
  const listbox = () => page.getByRole('listbox');
  interface Suggest {
    trigger: string;
    query: string;
    respond: (matches: { id: string; kind: string; label: string; group?: string }[]) => void;
  }
  function offer(host: Composer) {
    const listener = vi.fn((event: Event) => {
      const { trigger, respond } = (event as CustomEvent<Suggest>).detail;
      respond(
        trigger === '@'
          ? [csv]
          : [
              { id: 'chart', kind: 'command', label: 'Chart' },
              { id: 'compare', kind: 'command', label: 'Compare' },
            ],
      );
    });
    host.addEventListener('ki-suggest', listener);
    return listener;
  }

  async function insertMention(host: Composer) {
    offer(host);
    await editor().click();
    await userEvent.keyboard('@q');
    await expect.element(listbox()).toBeVisible();
    await userEvent.keyboard('{Enter}');
  }

  it('S26 reports the mention query and offers matching options in a named group', async () => {
    const host = await mount();
    const listener = vi.fn((event: Event) => {
      const { query, respond } = (event as CustomEvent<Suggest>).detail;
      respond(
        [
          { id: 'ana', label: 'Ana', kind: 'person', group: 'People' },
          { id: 'andrew', label: 'Andrew', kind: 'person', group: 'People' },
          { id: 'beatriz', label: 'Beatriz', kind: 'person', group: 'People' },
        ].filter(({ label }) => label.toLowerCase().startsWith(query)),
      );
    });
    host.addEventListener('ki-suggest', listener);
    await editor().click();
    await userEvent.keyboard('@an');
    expect((listener.mock.lastCall?.[0] as CustomEvent<Suggest>).detail).toMatchObject({
      trigger: '@',
      query: 'an',
    });
    const people = page
      .getByRole('listbox', { name: 'Mention' })
      .getByRole('group', { name: 'People' });
    await expect.element(people.getByRole('option', { name: 'Ana' })).toBeVisible();
    expect(people.getByRole('option').all()).toHaveLength(2);
    await userEvent.keyboard('{ArrowDown}');
    const andrew = people.getByRole('option', { name: 'Andrew' });
    await expect.element(andrew).toHaveAttribute('aria-selected', 'true');
    await expect.element(editor()).toHaveAttribute('aria-activedescendant', andrew.element().id);
    await expect.poll(() => host.shadowRoot?.activeElement).toBe(textbox(host));
    expect(page.getByRole('combobox').query()).toBeNull();
    await expectAccessible(requiredElement('main'));
  });

  it('S27 inserts the highlighted command with Enter instead of sending', async () => {
    const host = await mount();
    offer(host);
    const submit = requests(host);
    await editor().click();
    await userEvent.keyboard('/c');
    await expect.element(listbox()).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.element(editor()).toHaveValue('/Compare');
    expect(submit).not.toHaveBeenCalled();
    await sendButton().click();
    expect((submit.mock.lastCall?.[0] as CustomEvent<unknown>).detail).toEqual({
      text: '/Compare',
      files: [],
      tokens: [{ id: 'compare', kind: 'command', label: 'Compare' }],
    });
  });

  it('S28 deletes the entire inserted mention with Backspace', async () => {
    const host = await mount();
    await insertMention(host);
    await userEvent.keyboard('{Backspace}');
    await expect.element(editor()).toHaveValue('');
  });

  it('S29 sends structured tokens with the original plain draft', async () => {
    const host = await mount();
    const submit = requests(host);
    await insertMention(host);
    await sendButton().click();
    expect((submit.mock.lastCall?.[0] as CustomEvent<unknown>).detail).toEqual({
      text: '@q3-runs.csv',
      files: [],
      tokens: [csv],
    });
  });

  it('S30 Escape closes the list and keeps draft focus', async () => {
    const host = await mount();
    offer(host);
    await editor().click();
    await userEvent.keyboard('@an');
    await expect.element(listbox()).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox()).not.toBeInTheDocument();
    await expect.element(editor()).toHaveValue('@an');
    await expect.poll(() => host.shadowRoot?.activeElement).toBe(textbox(host));
  });

  it.each(['Backspace', 'Delete'])(
    'undoes and redoes typing, mention insertion and %s together',
    async (key) => {
      const host = await mount();
      const submit = requests(host);
      await insertMention(host);
      const field = textbox(host);
      const undo = '{Control>}z{/Control}';
      const redo = '{Control>}{Shift>}z{/Shift}{/Control}';
      await userEvent.keyboard(undo);
      expect(field.value).toBe('@q');
      expect(field.selectionStart).toBe(2);
      await userEvent.keyboard(undo);
      expect(field.value).toBe('@');
      await userEvent.keyboard(redo);
      expect(field.value).toBe('@q');
      await userEvent.keyboard(redo);
      expect(field.value).toBe('@q3-runs.csv');
      const edge = key === 'Delete' ? 0 : field.value.length;
      field.setSelectionRange(edge, edge);
      await userEvent.keyboard(`{${key}}`);
      expect(field.value).toBe('');
      await userEvent.keyboard(undo);
      expect(field.value).toBe('@q3-runs.csv');
      expect(field.selectionStart).toBe(edge);
      await userEvent.keyboard(redo);
      expect(field.value).toBe('');
      await userEvent.keyboard(undo);
      await sendButton().click();
      expect((submit.mock.lastCall?.[0] as CustomEvent<unknown>).detail).toMatchObject({
        tokens: [csv],
      });
    },
  );

  it.each(['Look at @an', '@an'])(
    'drops the selected token when pasting plain %s',
    async (paste) => {
      const host = await mount();
      const submit = requests(host);
      host.addEventListener('ki-suggest', (event) => {
        (event as CustomEvent<Suggest>).detail.respond([
          { id: 'ana', label: 'an', kind: 'person' },
        ]);
      });
      await editor().click();
      await userEvent.keyboard('@a{Enter}');
      const field = textbox(host);
      expect(field.value).toBe('@an');
      field.select();
      const allowed = field.dispatchEvent(
        new InputEvent('beforeinput', {
          inputType: 'insertFromPaste',
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
      expect(allowed).toBe(true);
      field.setRangeText(paste, field.selectionStart, field.selectionEnd, 'end');
      field.dispatchEvent(
        new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true, composed: true }),
      );
      await sendButton().click();
      expect((submit.mock.lastCall?.[0] as CustomEvent<unknown>).detail).toEqual({
        text: paste,
        files: [],
      });
    },
  );

  it('keeps composition and repeated Enter away from an open list and dismisses stale results', async () => {
    const host = await mount();
    const listener = offer(host);
    const submit = requests(host);
    await editor().click();
    await userEvent.keyboard('@q');
    await expect.element(listbox()).toBeVisible();
    const respond = (listener.mock.lastCall?.[0] as CustomEvent<Suggest>).detail.respond;
    const field = textbox(host);
    for (const options of [{ isComposing: true }, { keyCode: 229 }, { repeat: true }]) {
      const event = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
        ...options,
      });
      if ('keyCode' in options) Object.defineProperty(event, 'keyCode', { value: options.keyCode });
      field.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(field.value).toBe('@q');
    }
    field.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    respond([csv]);
    await expect.element(listbox()).not.toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
    field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await expect.element(listbox()).toBeVisible();
    expect(field.value).toBe('@q');
  });

  it('preserves punctuation when inserting into the middle of a draft', async () => {
    const host = await mount('value=", thanks"');
    host.addEventListener('ki-suggest', (event) => {
      (event as CustomEvent<Suggest>).detail.respond([{ id: 'ana', label: 'Ana', kind: 'person' }]);
    });
    await editor().click();
    textbox(host).setSelectionRange(0, 0);
    await userEvent.keyboard('@an{Enter}');
    await expect.element(editor()).toHaveValue('@Ana, thanks');
  });

  it('follows native visual movement at a Latin token in an RTL draft', async () => {
    const host = await mount('dir="rtl" value="בדוק compare "');
    offer(host);
    await editor().click();
    const field = textbox(host);
    const prefix = field.value.length;
    field.setSelectionRange(prefix, prefix);
    await userEvent.keyboard('@q{Enter}');
    const draft = 'בדוק compare @q3-runs.csv';
    await expect.element(editor()).toHaveValue(draft);
    const end = draft.length;
    const native = document.createElement('textarea');
    native.dir = 'rtl';
    native.value = draft;
    native.style.inlineSize = getComputedStyle(field).inlineSize;
    requiredElement('main').append(native);

    let entersToken = false;
    try {
      for (const boundary of [prefix, end]) {
        for (const key of ['{ArrowLeft}', '{ArrowRight}']) {
          native.focus();
          native.setSelectionRange(boundary, boundary);
          await userEvent.keyboard(key);
          const position = native.selectionStart;
          const inside = prefix < position && position < end;
          entersToken ||= inside;
          const expected = inside ? (boundary === prefix ? end : prefix) : position;

          field.focus();
          field.setSelectionRange(boundary, boundary);
          await userEvent.keyboard(key);
          await expect.poll(() => field.selectionStart).toBe(expected);
          expect(field.selectionEnd).toBe(expected);
        }
      }
      expect(entersToken).toBe(true);
    } finally {
      native.remove();
    }
  });

  it('S31 keeps native form data text-only', async () => {
    const host = await mount('name="message"', '<main><form>CONTENT</form></main>');
    await insertMention(host);
    expect(new FormData(requiredElement('form')).get('message')).toBe('@q3-runs.csv');
  });
});

const frame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => {
      resolve();
    }),
  );

function shown(element: Element): boolean {
  return element.checkVisibility();
}

describe('top slot', () => {
  const context = `<ul slot="top" aria-label="Context"><li><ki-chip>In: Part II</ki-chip></li><li>“Quoted passage”</li></ul>`;

  async function mountWithTop(attributes = ''): Promise<Composer> {
    document.body.innerHTML = `<main><ki-prompt-input label="Message Kimen Assistant" ${attributes}>${context}</ki-prompt-input></main>`;
    await expect
      .element(page.getByRole('textbox', { name: 'Message Kimen Assistant' }))
      .toBeVisible();
    const host = document.querySelector<Composer>('ki-prompt-input');
    if (!host) throw new Error('Missing composer');
    return host;
  }

  it('S32 places top content before the attachments and the field inside the enclosure', async () => {
    const host = await mountWithTop('accept=".csv"');
    drop(host, file());
    await expect.element(removeFile()).toBeVisible();
    const top = part(host, 'top');
    const chips = requiredElement('ul');
    expect(shown(top)).toBe(true);
    expect(
      top.compareDocumentPosition(part(host, 'attachments')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      top.compareDocumentPosition(textbox(host)) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const enclosure = part(host, 'field').getBoundingClientRect();
    const inside = chips.getBoundingClientRect();
    expect(inside.top).toBeGreaterThanOrEqual(enclosure.top);
    expect(inside.bottom).toBeLessThanOrEqual(
      part(host, 'attachments').getBoundingClientRect().top,
    );
    expect(inside.bottom).toBeLessThanOrEqual(textbox(host).getBoundingClientRect().top);
    await expectAccessible(requiredElement('main'));
  });

  it('S32 hides an empty top slot so it adds no space', async () => {
    const host = await mount();
    expect(shown(part(host, 'top'))).toBe(false);
  });

  it('S33 still attaches files dropped onto the top content', async () => {
    const host = await mountWithTop('accept=".csv"');
    const entry = file();
    requiredElement('ul').dispatchEvent(
      new DragEvent('drop', { dataTransfer: files(entry), bubbles: true, cancelable: true }),
    );
    await expect.element(removeFile()).toBeVisible();
    expect(part(host, 'attachments').textContent).toContain(entry.name);
  });
});

describe('busy bar', () => {
  async function mountBar(attributes = ''): Promise<Composer> {
    document.body.innerHTML = `<main><ki-prompt-input label="Message Kimen Assistant" busy-layout="bar" accept=".csv" value="Next message" ${attributes}>
      <button slot="tools" type="button">Model</button></ki-prompt-input></main>`;
    await expect
      .element(page.getByRole('textbox', { name: 'Message Kimen Assistant' }))
      .toBeVisible();
    const host = document.querySelector<Composer>('ki-prompt-input');
    if (!host) throw new Error('Missing composer');
    return host;
  }

  it.each(['submitted', 'streaming'] as const)(
    'S34 replaces the field with the status and Stop while %s',
    async (status) => {
      const host = await mountBar();
      drop(host, file());
      await expect.element(removeFile()).toBeVisible();
      host.status = status;
      await expect.element(stopButton()).toBeVisible();
      expect(shown(textbox(host))).toBe(false);
      expect(shown(part(host, 'attachments'))).toBe(false);
      expect(shown(part(host, 'attach'))).toBe(false);
      expect(shown(part(host, 'tools'))).toBe(false);
      expect(part(host, 'status').textContent).toBe('Thinking…');
      expect(shown(part(host, 'status'))).toBe(true);
      expect(part(host, 'busy')).toBe(part(host, 'actions'));
      expect(textbox(host).value).toBe('Next message');
      await expectAccessible(requiredElement('main'));
      host.status = 'idle';
      await expect.element(sendButton()).toBeEnabled();
      expect(shown(textbox(host))).toBe(true);
      expect(textbox(host).value).toBe('Next message');
      expect(part(host, 'attachments').textContent).toContain('incidents.csv');
    },
  );

  it('S35 moves focus to Stop when the focused field gives way to the bar', async () => {
    const host = await mountBar();
    textbox(host).focus();
    host.status = 'submitted';
    await expect.poll(() => host.shadowRoot?.activeElement?.getAttribute('part')).toBe('stop');
  });

  it('S35 leaves focus alone when it was outside the composer', async () => {
    const host = await mountBar();
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    host.status = 'submitted';
    await expect.element(stopButton()).toBeVisible();
    expect(document.activeElement).toBe(outside);
  });

  it('S36 returns focus to the field with its draft when the response ends', async () => {
    const host = await mountBar();
    textbox(host).focus();
    host.status = 'streaming';
    await expect.poll(() => host.shadowRoot?.activeElement?.getAttribute('part')).toBe('stop');
    host.status = 'idle';
    await expect.poll(() => host.shadowRoot?.activeElement).toBe(textbox(host));
    expect(textbox(host).value).toBe('Next message');
  });

  it('S36 does not take focus back from elsewhere', async () => {
    const host = await mountBar();
    textbox(host).focus();
    host.status = 'streaming';
    await expect.poll(() => host.shadowRoot?.activeElement?.getAttribute('part')).toBe('stop');
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    host.status = 'idle';
    await expect.element(sendButton()).toBeVisible();
    expect(document.activeElement).toBe(outside);
  });

  it('S37 keeps the field and the writing status in the default layout', async () => {
    const host = await mount('value="Next message"');
    host.status = 'streaming';
    await expect.element(stopButton()).toBeVisible();
    expect(shown(textbox(host))).toBe(true);
    expect(part(host, 'status').textContent).toBe('Writing…');
    expect(part(host, 'actions').getAttribute('part')).toBe('actions');
  });

  it('S38 keeps one polite status that is not rewritten between submitted and streaming', async () => {
    const host = await mountBar();
    host.status = 'submitted';
    await expect.element(stopButton()).toBeVisible();
    const live = part(host, 'status');
    expect(live.textContent).toBe('Thinking…');
    expect(host.shadowRoot?.querySelectorAll('[part~="status"][aria-live="polite"]')).toHaveLength(
      1,
    );
    const changes = vi.fn();
    const observer = new MutationObserver(changes);
    observer.observe(live, { childList: true, characterData: true, subtree: true });
    host.status = 'streaming';
    await frame();
    await frame();
    await frame();
    observer.disconnect();
    expect(changes).not.toHaveBeenCalled();
    expect(part(host, 'status')).toBe(live);
    expect(live.textContent).toBe('Thinking…');
  });

  it('S39 stops from the keyboard and preserves the draft', async () => {
    const host = await mountBar();
    const stopped = requests(host, 'ki-stop');
    textbox(host).focus();
    host.status = 'submitted';
    await expect.poll(() => host.shadowRoot?.activeElement?.getAttribute('part')).toBe('stop');
    await userEvent.keyboard('{Enter}');
    expect(stopped).toHaveBeenCalledTimes(1);
    expect(textbox(host).value).toBe('Next message');
  });

  it('S34 ignores files dropped while the bar is shown', async () => {
    const host = await mountBar();
    host.status = 'streaming';
    await expect.element(stopButton()).toBeVisible();
    drop(host, file());
    await frame();
    host.status = 'idle';
    await expect.element(sendButton()).toBeEnabled();
    expect(part(host, 'attachments').querySelectorAll('li')).toHaveLength(0);
  });
});

it('uses 13px for typed drafts and matches the neutral toolbar tool ink', async () => {
  document.body.innerHTML = `<ki-prompt-input label="Message" accept=".csv">
    <ki-icon-button slot="tools" label="Add context" variant="quaternary" size="sm">
      <ki-icon name="plus"></ki-icon>
    </ki-icon-button>
  </ki-prompt-input>`;
  const draft = page.getByRole('textbox', { name: 'Message' });
  await draft.fill('Ready');
  expect(getComputedStyle(draft.element()).fontSize).toBe('13px');
  const attach = page.getByRole('button', { name: 'Attach files' });
  const tool = page.getByRole('button', { name: 'Add context' });
  await expect.element(tool).toBeVisible();
  expect(getComputedStyle(attach.element()).color).toBe(getComputedStyle(tool.element()).color);
});

it('S7 follows quaternary Button overrides on an ancestor for the attachment action', async () => {
  const host = await mount(
    'accept=".txt"',
    '<main style="--ki-button-quaternary-neutral-rest-fg: rgb(18, 52, 86)">CONTENT</main>',
  );
  expect(getComputedStyle(part(host, 'attach')).color).toBe('rgb(18, 52, 86)');
});

it.each(['light', 'dark'] as const)(
  'S7 keeps the Material 3 attachment action unoutlined in %s',
  async (scheme) => {
    const host = await mount(
      'accept=".txt"',
      `<main data-ki-theme="material3" data-ki-color-scheme="${scheme}">CONTENT</main>`,
    );
    expect(getComputedStyle(part(host, 'attach')).borderBlockStartColor).toBe('rgba(0, 0, 0, 0)');
  },
);

it('S16 S18 reads independent Send and Stop action paint from the composer tokens', async () => {
  const host = await mount('value="Hello"');
  await parkPointer();
  host.style.setProperty('--ki-prompt-input-send-rest-bg', 'rgb(25, 30, 35)');
  host.style.setProperty('--ki-prompt-input-send-rest-fg', 'rgb(240, 241, 242)');
  host.style.setProperty('--ki-prompt-input-send-rest-border', 'rgb(55, 60, 65)');
  host.style.setProperty('--ki-prompt-input-action-radius', '11px');
  const send = part(host, 'send');
  await expect.poll(() => getComputedStyle(send).backgroundColor).toBe('rgb(25, 30, 35)');
  await expect.poll(() => getComputedStyle(send).color).toBe('rgb(240, 241, 242)');
  expect(getComputedStyle(send).borderBlockStartColor).toBe('rgb(55, 60, 65)');
  expect(getComputedStyle(send).borderStartStartRadius).toBe('11px');
  host.style.setProperty('--ki-prompt-input-stop-rest-bg', 'rgb(85, 90, 95)');
  host.style.setProperty('--ki-prompt-input-stop-rest-fg', 'rgb(248, 249, 250)');
  host.status = 'streaming';
  await expect.element(page.getByRole('button', { name: 'Stop generating' })).toBeVisible();
  await expect
    .poll(() => getComputedStyle(part(host, 'stop')).backgroundColor)
    .toBe('rgb(85, 90, 95)');
  await expect.poll(() => getComputedStyle(part(host, 'stop')).color).toBe('rgb(248, 249, 250)');
});

/** The value a query found; a missing element fails the test. */
function found<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected the element to be rendered');
  return value;
}

describe('composer review 0.15', () => {
  it('highlights an accented suggestion for an unaccented mention query', async () => {
    const host = await mount();
    host.addEventListener('ki-suggest', (event) => {
      (event as CustomEvent<{ respond: (items: unknown[]) => void }>).detail.respond([
        { id: 'ana', kind: 'person', label: 'Ángel Málaga' },
      ]);
    });
    await page.getByRole('textbox', { name: 'Message Kimen Assistant' }).fill('@angel');
    await expect
      .poll(() => host.shadowRoot?.querySelector('[part="suggestion"] strong')?.textContent)
      .toBe('Ángel');
  });

  it('paints a disabled composer as a disabled field, tools included', async () => {
    const host = await mount('accept="image/*"');
    host.innerHTML = '<button slot="tools" type="button">Model</button>';
    const field = found(host.shadowRoot?.querySelector<HTMLElement>('[part="field"]'));
    const tools = found(host.shadowRoot?.querySelector<HTMLElement>('[part="tools"]'));
    const enabled = getComputedStyle(field).backgroundColor;
    const probe = document.createElement('div');
    probe.style.cssText =
      'background-color: var(--ki-input-disabled-bg); color: var(--ki-input-disabled-fg)';
    document.body.append(probe);
    host.setAttribute('disabled', '');
    await expect.poll(() => host.shadowRoot?.querySelector('textarea')?.disabled).toBe(true);
    await expect
      .poll(() => getComputedStyle(field).backgroundColor)
      .toBe(getComputedStyle(probe).backgroundColor);
    expect(getComputedStyle(field).color).toBe(getComputedStyle(probe).color);
    expect(Number(getComputedStyle(tools).opacity)).toBeLessThan(1);
    host.removeAttribute('disabled');
    await expect.poll(() => getComputedStyle(field).backgroundColor).toBe(enabled);
    expect(getComputedStyle(tools).opacity).toBe('1');
  });
});
