// @spec:239-ki-rich-text-editor
import tokensCss from '@kimen/tokens/css?raw';
import pageCss from '@kimen/tokens/css/base?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-rich-text-editor.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const textbox = (name = 'Release notes') => page.getByRole('textbox', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss + '\n' + pageCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  for (const host of fixture.querySelectorAll('ki-rich-text-editor')) {
    (host.shadowRoot?.activeElement as HTMLElement | null)?.blur();
  }
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

async function mount(attributes: Record<string, string> = {}, value?: string) {
  const form = document.createElement('form');
  const fieldset = document.createElement('fieldset');
  fieldset.setAttribute('aria-label', 'Draft');
  const host = document.createElement('ki-rich-text-editor');
  host.setAttribute('label', 'Release notes');
  host.setAttribute('name', 'notes');
  for (const [key, val] of Object.entries(attributes)) host.setAttribute(key, val);
  if (value !== undefined) host.setAttribute('value', value);
  const next = document.createElement('input');
  next.setAttribute('aria-label', 'Next field');
  fieldset.append(host);
  form.append(fieldset, next);
  fixture.append(form);
  await expect.element(textbox()).toBeVisible();
  return { host, form, fieldset, next, editor: textbox().element() as HTMLDivElement };
}

function setSelection(
  editor: HTMLElement,
  anchor: Node,
  start: number,
  focus = anchor,
  end = start,
): void {
  editor.focus();
  const root = editor.getRootNode() as ShadowRoot & { getSelection?(): Selection };
  const selection = root.getSelection?.() ?? document.getSelection();
  if (!selection) throw new Error('The browser did not provide a selection');
  selection.setBaseAndExtent(anchor, start, focus, end);
}

function select(editor: HTMLElement, start: number, end = start): void {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  const node = walker.nextNode();
  if (!node) throw new Error('Expected editable text');
  setSelection(editor, node, start, node, end);
}

function paste(editor: HTMLElement, html: string, text = ''): void {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/html', html);
  clipboardData.setData('text/plain', text);
  const event = new ClipboardEvent('paste', {
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  // Firefox does not deliver the fixture's data through ClipboardEventInit.
  Object.defineProperty(event, 'clipboardData', { value: clipboardData });
  editor.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
}

it('S1 applies bold to the selection and reports the resulting live value', async () => {
  const { host, editor } = await mount({}, '<p>Release notes</p>');
  const edits: string[] = [];
  host.addEventListener('input', () => edits.push(host.value));
  select(editor, 0, 7);
  await button('Bold').click();
  expect(host.value).toBe('<p><strong>Release</strong> notes</p>');
  expect(edits).toEqual([host.value]);
  await expect.element(button('Bold')).toHaveAttribute('aria-pressed', 'true');
});

it('S2 applies italic with a shortcut and honors a caret-only mark for the next text', async () => {
  const { host, editor } = await mount({}, '<p>Release notes</p>');
  select(editor, 0, 7);
  await userEvent.keyboard('{Control>}i{/Control}');
  expect(host.value).toBe('<p><em>Release</em> notes</p>');
  select(editor, 2);
  await userEvent.keyboard('{Control>}b{/Control}x');
  expect(host.value).toBe('<p><em>Re</em><strong><em>x</em></strong><em>lease</em> notes</p>');
});

it('S3 exposes a named multiline textbox and toolbar and tracks the selected mark', async () => {
  const { editor } = await mount({}, '<p><strong>Release</strong> notes</p>');
  await expect.element(textbox()).toHaveAttribute('aria-multiline', 'true');
  await expect.element(page.getByRole('toolbar', { name: 'Formatting' })).toBeVisible();
  select(editor, 6);
  await expect.element(button('Bold')).toHaveAttribute('aria-pressed', 'true');
  // Move into the plain text past the mark boundary on every platform.
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
  await expect.element(button('Bold')).toHaveAttribute('aria-pressed', 'false');
  await expectAccessible(fixture);
});

it('S4 submits a heading as Markdown and converts the draft when the format changes', async () => {
  const { form, host, editor } = await mount({ format: 'markdown' }, '## Release');
  expect(editor.querySelector('h2')?.textContent).toBe('Release');
  const submit = vi.fn();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit(new FormData(form).get('notes'));
  });
  form.requestSubmit();
  expect(submit).toHaveBeenCalledExactlyOnceWith('## Release');
  host.format = 'html';
  expect(new FormData(form).get('notes')).toBe('<h2>Release</h2>');
});

it('S5 allows the editor frame radius to be restyled through its token', async () => {
  const { host } = await mount();
  const frame = host.shadowRoot?.querySelector('[part="field"]');
  if (!frame) throw new Error('Missing editor frame');
  host.style.setProperty('--ki-rich-text-editor-radius', '16px');
  expect(getComputedStyle(frame).borderStartStartRadius).toBe('16px');
});

it('S6 rebuilds formatted paste through the allowlist and inserts plain paste literally', async () => {
  const { host, editor } = await mount();
  editor.focus();
  paste(
    editor,
    '<p><b style="color:red">Release</b> <a href="/guide" target="_blank">Guide</a> <a href="data:text/plain,example">Other</a><img alt="decorative" src="/unused"></p>',
  );
  expect(host.value).toBe('<p><strong>Release</strong> <a href="/guide">Guide</a> Other</p>');
  expect(editor.querySelector('[style], [target], img')).toBeNull();
  paste(editor, '', '<strong>literal</strong>');
  expect(host.value).toContain('&lt;strong&gt;literal&lt;/strong&gt;');
});

it('S7 follows toolbar arrow keys with a single roving tab stop', async () => {
  const { host } = await mount({ toolbar: 'bold italic' });
  const italic = button('Italic');
  await expect.element(button('Bold')).toHaveAttribute('tabindex', '0');
  (button('Bold').element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(() => host.shadowRoot?.activeElement).toBe(italic.element());
  await expect.element(italic).toHaveAttribute('tabindex', '0');
  await expect.element(button('Bold')).toHaveAttribute('tabindex', '-1');
});

it('S8 blocks an empty required answer and announces its validation message', async () => {
  const { form, host, editor } = await mount(
    { required: '', 'error-text': 'Write the release notes.' },
    '<p> </p>',
  );
  const region = host.shadowRoot?.querySelector('[part="error"]');
  expect(region?.getAttribute('aria-live')).toBe('polite');
  expect(region?.getAttribute('aria-atomic')).toBe('true');
  expect(region?.textContent).toBe('');
  const submissions = vi.fn<(event: SubmitEvent) => void>((event) => {
    event.preventDefault();
  });
  form.addEventListener('submit', submissions);
  // Safari's validation UI needs a focusable anchor. The editor remains focusable.
  form.requestSubmit();
  expect(submissions).not.toHaveBeenCalled();
  await expect.element(textbox()).toHaveAttribute('aria-invalid', 'true');
  await expect.poll(() => region?.textContent.trim()).toBe('Write the release notes.');
  expect(host.shadowRoot?.querySelector('[part="error"]')).toBe(region);
  expect(editor.getAttribute('aria-describedby')).toBe(region?.id);
  await expect.element(page.getByText('Write the release notes.')).toBeVisible();
});

it('S9 preserves over-limit edits while making the form invalid', async () => {
  const { form, host, editor } = await mount({ maxlength: '5' });
  editor.focus();
  await userEvent.keyboard('Release');
  expect(host.value).toBe('<p>Release</p>');
  expect((host as typeof host & { validity: ValidityState }).validity.tooLong).toBe(true);
  expect(form.checkValidity()).toBe(false);
});

it('S10 restores the previous block when the writer activates Undo', async () => {
  const { host, editor } = await mount({}, '<p>Release</p>');
  select(editor, 3);
  await button('Quote').click();
  expect(host.value).toBe('<blockquote>Release</blockquote>');
  await button('Undo').click();
  expect(host.value).toBe('<p>Release</p>');
});

it('S11 redoes a block edit after undo', async () => {
  const { host, editor } = await mount({}, '<p>Release</p>');
  select(editor, 3);
  await button('Quote').click();
  await userEvent.keyboard('{Control>}z{/Control}');
  expect(host.value).toBe('<p>Release</p>');
  await button('Redo').click();
  expect(host.value).toBe('<blockquote>Release</blockquote>');
});

it('S12 commits once only when focus leaves the editor and toolbar', async () => {
  const { host, editor, next } = await mount();
  const changes = vi.fn(() => host.value);
  fixture.addEventListener('change', changes);
  try {
    editor.focus();
    await userEvent.keyboard('Release');
    (button('Bold').element() as HTMLElement).focus();
    expect(changes).not.toHaveBeenCalled();
    next.focus();
    expect(changes).toHaveBeenCalledOnce();
    expect(changes).toHaveReturnedWith('<p>Release</p>');
  } finally {
    fixture.removeEventListener('change', changes);
  }
});

it('S13 restores both the editor and form value on reset', async () => {
  const { host, form, editor } = await mount({}, '<p>Draft</p>');
  select(editor, 0, 5);
  await userEvent.keyboard('Final');
  expect(new FormData(form).get('notes')).toBe('<p>Final</p>');
  form.reset();
  expect(new FormData(form).get('notes')).toBe('<p>Draft</p>');
  expect(host.value).toBe('<p>Draft</p>');
  expect(editor.querySelector('p')?.textContent).toBe('Draft');
});

it('S14 submits the readonly value and makes the formatting controls unavailable', async () => {
  const { form, editor } = await mount({ readonly: '', required: '' });
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get('notes')).toBe('');
  await expect.element(textbox()).toHaveAttribute('aria-readonly', 'true');
  await expect.element(button('Bold')).toBeDisabled();
  editor.focus();
  await userEvent.keyboard('Quiet');
  expect(editor.textContent).toBe('');
});

it('S15 disables the whole field through its fieldset and omits the form value', async () => {
  const { form, fieldset, host, editor, next } = await mount({}, '<p>Draft</p>');
  editor.focus();
  fieldset.disabled = true;
  await expect.element(textbox()).toHaveAttribute('aria-disabled', 'true');
  await expect.element(button('Bold')).toBeDisabled();
  expect(editor.isContentEditable).toBe(false);
  expect(editor.tabIndex).toBe(-1);
  next.focus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(host.shadowRoot?.activeElement).toBeNull();
  paste(editor, '', 'Change');
  expect(editor.textContent).toBe('Draft');
  expect(host.value).toBe('<p>Draft</p>');
  const submitted = vi.fn();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted(new FormData(form).has('notes'));
  });
  form.requestSubmit();
  expect(submitted).toHaveBeenCalledExactlyOnceWith(false);
});

it('S17 edits and removes a link while preserving the original selection', async () => {
  const { host, editor } = await mount({}, '<p>Guide</p>');
  select(editor, 0, 5);
  await button('Link').click();
  await textbox('Link address').fill('data:text/plain,example');
  await button('Apply link').click();
  await expect.element(page.getByText('Enter an allowed link address.')).toBeVisible();
  await textbox('Link address').fill('/guide');
  await button('Apply link').click();
  expect(host.value).toBe('<p><a href="/guide">Guide</a></p>');
  await button('Link').click();
  await button('Remove link').click();
  expect(host.value).toBe('<p>Guide</p>');
});

it('continues a list on Enter and exits it from an empty item', async () => {
  const { host, editor } = await mount({}, '<ul><li>One</li></ul>');
  select(editor, 3);
  await userEvent.keyboard('{Enter}Two{Enter}{Enter}Three');
  expect(host.value).toBe('<ul><li>One</li><li>Two</li></ul><p>Three</p>');
});

it('reloads combined marks and code breaks in a fresh Markdown editor', async () => {
  const { host, editor } = await mount({ format: 'markdown' }, 'Example');
  select(editor, 2, 4);
  await button('Bold').click();
  await button('Italic').click();
  const formatted = host.value;
  select(editor, 0, 0);
  host.value = '`firstsecond`';
  select(editor, 5);
  await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
  const withBreak = host.value;
  fixture.replaceChildren();
  const reloaded = await mount({ format: 'markdown' }, formatted);
  expect(reloaded.editor.innerHTML).toBe('<p>Ex<strong><em>am</em></strong>ple</p>');
  fixture.replaceChildren();
  const reloadedCode = await mount({ format: 'markdown' }, withBreak);
  expect(reloadedCode.editor.querySelector('code')?.innerHTML).toBe('first<br>second');
});

it('edits the second adjacent link when the caret is at its start', async () => {
  const { host, editor } = await mount({}, '<p><a href="/one">One</a><a href="/two">Two</a></p>');
  const two = editor.querySelectorAll('a')[1]?.firstChild;
  if (!two) throw new Error('Missing second link');
  setSelection(editor, two, 0);
  await button('Link').click();
  await expect.element(textbox('Link address')).toHaveValue('/two');
  await textbox('Link address').fill('/guide');
  await button('Apply link').click();
  expect(host.value).toBe('<p><a href="/one">One</a><a href="/guide">Two</a></p>');
});

it('keeps Bold off at the start of plain text through a history repaint', async () => {
  const { editor } = await mount({}, '<p><strong>Bold</strong>plain</p>');
  const plain = editor.querySelector('p')?.lastChild;
  if (!plain) throw new Error('Missing plain text');
  setSelection(editor, plain, 0);
  await expect.element(button('Bold')).toHaveAttribute('aria-pressed', 'false');
  await button('Quote').click();
  await button('Undo').click();
  await expect.element(button('Bold')).toHaveAttribute('aria-pressed', 'false');
  await userEvent.keyboard('x');
  expect(editor.innerHTML).toBe('<p><strong>Bold</strong>xplain</p>');
});

it('resets to a default set after switching from HTML to Markdown', async () => {
  const { host, form, editor } = await mount({}, '<p>Original</p>');
  host.format = 'markdown';
  host.setAttribute('value', '**New default**');
  // A later format conversion must preserve the format of the reset default.
  host.format = 'html';
  host.value = '<p>Changed</p>';
  form.reset();
  expect(editor.querySelector('strong')?.textContent).toBe('New default');
  expect(new FormData(form).get('notes')).toBe('<p><strong>New default</strong></p>');
});

it('keeps an existing HTML default when switching the live format', async () => {
  const { host, form, editor } = await mount({}, '<h2>Original</h2>');
  host.format = 'markdown';
  host.value = 'Changed';
  form.reset();
  expect(editor.querySelector('h2')?.textContent).toBe('Original');
  expect(new FormData(form).get('notes')).toBe('## Original');
});

it('restores a saved HTML heading into a Markdown editor', async () => {
  const saved = vi.spyOn(ElementInternals.prototype, 'setFormValue');
  try {
    await mount({}, '<h2>Original</h2>');
    const args = saved.mock.lastCall;
    expect(args?.[0]).toBe('<h2>Original</h2>');
    const state = args?.[1] ?? args?.[0];
    fixture.replaceChildren();
    const { host, form, editor } = await mount({ format: 'markdown' });
    // Deliver the recorded state through the same custom-element callback as the browser.
    const restore = host as typeof host & {
      formStateRestoreCallback(state: string | File | FormData | null, mode: 'restore'): void;
    };
    restore.formStateRestoreCallback(state ?? null, 'restore');
    expect(editor.querySelector('h2')?.textContent).toBe('Original');
    expect(new FormData(form).get('notes')).toBe('## Original');
  } finally {
    saved.mockRestore();
  }
});

it('inserts a pasted list between the surrounding paragraph fragments', async () => {
  const { host, editor } = await mount({}, '<p>Before after</p>');
  select(editor, 7);
  paste(editor, '<ul><li>One</li><li>Two</li></ul>');
  expect(host.value).toBe('<p>Before </p><ul><li>One</li><li>Two</li></ul><p>after</p>');
});

it.each(['ul', 'blockquote'])('Enter deletes a selection starting in an empty %s', async (kind) => {
  const block = kind === 'ul' ? '<ul><li></li></ul>' : '<blockquote></blockquote>';
  const { host, editor } = await mount({}, block + '<p>remove rest</p>');
  const start = editor.querySelector('li, blockquote');
  const end = editor.querySelector('p')?.firstChild;
  if (!start || !end) throw new Error('Missing selection endpoints');
  setSelection(editor, start, 0, end, 7);
  await userEvent.keyboard('{Enter}');
  expect(editor.textContent).toBe('rest');
  expect(host.value).not.toContain('remove');
});

it('undoes typing after a caret-only mark toggle as a separate group', async () => {
  const { host, editor } = await mount();
  vi.spyOn(Date, 'now').mockReturnValue(1000);
  try {
    editor.focus();
    await userEvent.keyboard('a{Control>}b{/Control}b');
    expect(host.value).toBe('<p>a<strong>b</strong></p>');
    await userEvent.keyboard('{Control>}z{/Control}');
    expect(host.value).toBe('<p>a</p>');
  } finally {
    vi.restoreAllMocks();
  }
});

it('lets Tab reach a readonly link and Enter follow its fragment', async () => {
  const { host, editor } = await mount(
    { readonly: '' },
    '<p><a href="#editor-target">Guide</a></p>',
  );
  const target = document.createElement('div');
  target.id = 'editor-target';
  fixture.append(target);
  const url = window.location.href;
  try {
    editor.focus();
    await userEvent.keyboard('{Tab}');
    expect(host.shadowRoot?.activeElement).toBe(editor.querySelector('a'));
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => window.location.hash).toBe('#editor-target');
  } finally {
    history.replaceState(history.state, '', url);
  }
});

it('S6 safely reparses exported HTML after paste and later property and attribute writes', async () => {
  const { host, editor } = await mount();
  const source =
    '<p><b id="strip" style="color:red">&lt;b&gt;Literal&lt;/b&gt;</b> ' +
    '<a href="/guide?q=&quot;one&quot;&amp;b=2" target="_blank" title="strip">Guide</a> ' +
    '<a href="d&#97;ta:text/plain,notes">Blocked</a><!--comment--></p>' +
    '<template><p>Template</p></template>' +
    '<svg><foreignObject><p>Foreign</p></foreignObject></svg>' +
    '<math><mtext><span>Math</span></mtext></math>';
  const expected =
    '<p><strong>&lt;b&gt;Literal&lt;/b&gt;</strong> <a href="/guide?q=&quot;one&quot;&amp;b=2">Guide</a> Blocked</p>';
  const template = document.createElement('template');
  const verify = () => {
    template.innerHTML = host.value;
    expect(template.innerHTML).toBe(expected);
    expect(host.value).toBe(expected);
    expect(editor.textContent).toBe('<b>Literal</b> Guide Blocked');
    for (const root of [template.content, editor]) {
      expect(
        [...root.querySelectorAll('*')].map((node) => [node.localName, node.getAttributeNames()]),
      ).toEqual([
        ['p', []],
        ['strong', []],
        ['a', root === editor ? ['href', 'tabindex'] : ['href']],
      ]);
      expect(root.querySelector('a')?.getAttribute('href')).toBe('/guide?q="one"&b=2');
      expect(document.createTreeWalker(root, NodeFilter.SHOW_COMMENT).nextNode()).toBeNull();
    }
  };
  editor.focus();
  paste(editor, source);
  verify();
  for (const update of [
    () => {
      host.value = source;
    },
    () => {
      host.setAttribute('value', source);
    },
  ]) {
    host.value = '<p>Intermediate</p>';
    update();
    verify();
  }
});
