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

function select(editor: HTMLElement, start: number, end = start): void {
  editor.focus();
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  const node = walker.nextNode();
  if (!node) throw new Error('Expected editable text');
  const root = editor.getRootNode() as ShadowRoot & { getSelection?(): Selection };
  const selection = root.getSelection?.() ?? document.getSelection();
  if (!selection) throw new Error('The browser did not provide a selection');
  selection.setBaseAndExtent(node, start, node, end);
}

function paste(editor: HTMLElement, html: string, text = ''): void {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/html', html);
  clipboardData.setData('text/plain', text);
  const event = new ClipboardEvent('paste', {
    clipboardData,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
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
  select(editor, 2);
  await expect.element(button('Bold')).toHaveAttribute('aria-pressed', 'true');
  await userEvent.keyboard('{End}');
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
  await mount({ toolbar: 'bold italic' });
  await expect.element(button('Bold')).toHaveAttribute('tabindex', '0');
  (button('Bold').element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(button('Italic')).toHaveFocus();
  await expect.element(button('Italic')).toHaveAttribute('tabindex', '0');
  await expect.element(button('Bold')).toHaveAttribute('tabindex', '-1');
});

it('S8 blocks an empty required answer and announces its validation message', async () => {
  const { form } = await mount(
    { required: '', 'error-text': 'Write the release notes.' },
    '<p> </p>',
  );
  expect(form.checkValidity()).toBe(false);
  await expect.element(textbox()).toHaveAttribute('aria-invalid', 'true');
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
  const { form, fieldset } = await mount({}, '<p>Draft</p>');
  fieldset.disabled = true;
  await expect.element(textbox()).toHaveAttribute('aria-disabled', 'true');
  await expect.element(button('Bold')).toBeDisabled();
  expect(new FormData(form).has('notes')).toBe(false);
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
