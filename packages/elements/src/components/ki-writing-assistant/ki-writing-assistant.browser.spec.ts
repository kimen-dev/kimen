// @spec:231-ki-writing-assistant
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectTokenPaint } from '../../../browser-tests/token-paint';
import { defineCustomElement } from '../../../dist/components/ki-writing-assistant.js';
import { defineCustomElement as defineTextarea } from '../../../dist/components/ki-textarea.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  defineTextarea();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const field = document.createElement('ki-textarea');
  field.id = 'summary-editor';
  field.label = 'Release summary';
  field.value = 'Original text';
  const assistant = document.createElement('ki-writing-assistant');
  assistant.setAttribute('for', field.id);
  fixture.append(field, assistant);
  return { field, assistant };
}

it('S1: commits a rewrite on accept and restores the original on Previous', async () => {
  const { field, assistant } = mount();
  const editor = page.getByRole('textbox', { name: 'Release summary' });
  await expect.element(editor).toHaveValue('Original text');
  const accepted = vi.fn();
  field.addEventListener('input', accepted);
  assistant.suggestion = 'Revised text';
  await page.getByRole('button', { name: 'Accept suggestion' }).click();
  await expect.element(editor).toHaveValue('Revised text');
  await expect.poll(() => editor.element().matches(':focus')).toBe(true);
  await expect.element(page.getByRole('status').getByText('Version 2 of 2')).toBeInTheDocument();
  expect(accepted).toHaveBeenCalledOnce();
  await page.getByRole('button', { name: 'Previous version' }).click();
  await expect.element(editor).toHaveValue('Original text');
});

it('S2: keyboard shortcuts move backwards and forwards in history', async () => {
  const { field, assistant } = mount();
  field.value = 'Next';
  assistant.versions = ['Previous', 'Next'];
  const editor = page.getByRole('textbox', { name: 'Release summary' });
  await expect.element(editor).toHaveValue('Next');
  (editor.element() as HTMLElement).focus();
  await userEvent.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
  await expect.element(editor).toHaveValue('Previous');
  await userEvent.keyboard('{Control>}y{/Control}');
  await expect.element(editor).toHaveValue('Next');
});

it('S3: keyboard selection transfers focus to Stop while busy and restores it afterwards', async () => {
  const { field, assistant } = mount();
  const stopped = vi.fn(() => {
    assistant.loading = false;
  });
  assistant.addEventListener('ki-writing-stop', stopped);
  assistant.addEventListener('ki-writing-action', () => {
    assistant.loading = true;
  });
  const trigger = page.getByRole('button', { name: 'Writing assistant' });
  await expect.element(trigger).toBeEnabled();
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  const action = page.getByRole('menuitem', { name: 'Improve writing' });
  await expect.poll(() => action.element().matches(':focus')).toBe(true);
  await userEvent.keyboard('{Enter}');
  const stop = page.getByRole('button', { name: 'Stop' });
  await expect.poll(() => stop.element().matches(':focus')).toBe(true);
  expect(field.readonly).toBe(true);
  expect(field.getAttribute('aria-busy')).toBe('true');
  await expectAccessible(fixture);
  await userEvent.keyboard('{Enter}');
  expect(stopped).toHaveBeenCalledOnce();
  await expect.poll(() => trigger.element().matches(':focus')).toBe(true);
  expect(field.readonly).toBe(false);
  expect(field.hasAttribute('aria-busy')).toBe(false);
});

it('S4: rejecting from the keyboard with no actions dismisses the comparison and focuses the draft', async () => {
  const { assistant } = mount();
  assistant.actions = [];
  assistant.suggestion = 'Revised text';
  const rejected = vi.fn();
  assistant.addEventListener('ki-writing-reject', rejected);
  const reject = page.getByRole('button', { name: 'Reject suggestion' });
  await expect.element(reject).toBeEnabled();
  (reject.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  const editor = page.getByRole('textbox', { name: 'Release summary' });
  await expect.element(editor).toHaveValue('Original text');
  await expect.poll(() => editor.element().matches(':focus')).toBe(true);
  await expect
    .element(page.getByRole('region', { name: 'Suggested rewrite' }))
    .not.toBeInTheDocument();
  expect(rejected).toHaveBeenCalledWith(
    expect.objectContaining({ detail: { value: 'Revised text' } }),
  );
});

it('S5: requests a length action with current editor text', async () => {
  const { assistant } = mount();
  const action = vi.fn();
  assistant.addEventListener('ki-writing-action', action);
  await page.getByRole('textbox', { name: 'Release summary' }).fill('Edited draft');
  await page.getByRole('button', { name: 'Writing assistant' }).click();
  await page.getByRole('menuitem', { name: 'Make it shorter' }).click();
  const detail = (action.mock.lastCall?.[0] as CustomEvent<unknown> | undefined)?.detail;
  expect(detail).toMatchObject({ id: 'shorter', value: 'Edited draft' });
});

it('S6: displays both sides as literal text', async () => {
  const { assistant } = mount();
  assistant.suggestion = '<b>Revised text</b>';
  const comparison = page.getByRole('region', { name: 'Suggested rewrite' });
  await expect.element(comparison.getByText('Original', { exact: true })).toBeVisible();
  await expect.element(comparison.getByText('Suggested rewrite', { exact: true })).toBeVisible();
  const original = comparison.getByText('Original', { exact: true }).element();
  const rewrite = comparison.getByText('Suggested rewrite', { exact: true }).element();
  expect(original.parentElement?.textContent).toContain('Original text');
  expect(rewrite.parentElement?.textContent).toContain('<b>Revised text</b>');
  expect(assistant.shadowRoot?.querySelector('[part="comparison"] b')).toBeNull();
});

it('S7: repaints the toolbar from its surface token', async () => {
  const { assistant } = mount();
  await expect.element(page.getByRole('button', { name: 'Writing assistant' })).toBeVisible();
  expectTokenPaint(assistant, 'toolbar', '--ki-writing-assistant-toolbar-bg', 'backgroundColor');
});

it('S5: reports a tone option with its parent action', async () => {
  const { assistant } = mount();
  const action = vi.fn();
  assistant.addEventListener('ki-writing-action', action);
  await page.getByRole('textbox', { name: 'Release summary' }).fill('Edited draft');
  await page.getByRole('button', { name: 'Writing assistant' }).click();
  await page.getByRole('menuitem', { name: 'Change tone' }).click();
  await page.getByRole('menuitem', { name: 'Friendly' }).click();
  const detail = (action.mock.lastCall?.[0] as CustomEvent<unknown> | undefined)?.detail;
  expect(detail).toMatchObject({ id: 'tone', option: 'friendly', value: 'Edited draft' });
});

it.each(['finish', 'disconnect'] as const)(
  'restores an undefined readonly property on %s',
  async (outcome) => {
    const editor = document.createElement('div') as HTMLDivElement & {
      value: string;
      readonly?: boolean | undefined;
    };
    editor.id = 'custom-editor';
    editor.value = 'Custom draft';
    editor.readonly = undefined;
    editor.setAttribute('aria-busy', 'false');
    fixture.append(editor);
    const { assistant, field } = mount();
    assistant.target = editor.id;
    await expect.element(page.getByRole('button', { name: 'Writing assistant' })).toBeEnabled();
    assistant.loading = true;
    await expect.poll(() => editor.readonly).toBe(true);
    expect(field.readonly).toBe(false);
    if (outcome === 'disconnect') assistant.remove();
    else assistant.loading = false;
    await expect.poll(() => editor.readonly).toBeUndefined();
    expect(editor.getAttribute('aria-busy')).toBe('false');
  },
);

it('S8: ignores a late response from an earlier editor and accepts only the new draft’s rewrite', async () => {
  const { assistant, field } = mount();
  const second = document.createElement('ki-textarea');
  second.id = 'second-editor';
  second.label = 'Second editor';
  second.value = 'Second draft';
  fixture.append(second);
  const request = vi.fn();
  assistant.addEventListener('ki-writing-action', request);
  const shorter = async () => {
    await page.getByRole('button', { name: 'Writing assistant' }).click();
    await page.getByRole('menuitem', { name: 'Make it shorter' }).click();
    return (request.mock.lastCall?.[0] as CustomEvent<{ requestId: number }>).detail.requestId;
  };
  const old = await shorter();
  assistant.loading = true;
  assistant.target = second.id;
  assistant.loading = false;
  const current = await shorter();
  assistant.suggestion = 'Old rewrite';
  expect(await assistant.completeSuggestion(old, 'Old rewrite')).toBe(false);
  await expect
    .element(page.getByRole('button', { name: 'Accept suggestion' }))
    .not.toBeInTheDocument();
  expect(await assistant.completeSuggestion(current, 'Second rewrite')).toBe(true);
  await page.getByRole('button', { name: 'Accept suggestion' }).click();
  await expect
    .element(page.getByRole('textbox', { name: 'Second editor' }))
    .toHaveValue('Second rewrite');
  expect(field.value).toBe('Original text');
});

it('invalidates a visible rewrite when the writer changes the requested draft', async () => {
  const { assistant } = mount();
  let requestId = 0;
  assistant.addEventListener('ki-writing-action', (event) => {
    requestId = (event as CustomEvent<{ requestId: number }>).detail.requestId;
  });
  await page.getByRole('button', { name: 'Writing assistant' }).click();
  await page.getByRole('menuitem', { name: 'Make it shorter' }).click();
  expect(await assistant.completeSuggestion(requestId, 'Short rewrite')).toBe(true);
  await expect.element(page.getByRole('button', { name: 'Accept suggestion' })).toBeEnabled();
  await page.getByRole('textbox', { name: 'Release summary' }).fill('Changed draft');
  await expect
    .element(page.getByRole('button', { name: 'Accept suggestion' }))
    .not.toBeInTheDocument();
  expect(await assistant.completeSuggestion(requestId, 'Late rewrite')).toBe(false);
});

it('S9: the open writing suggestions menu has a valid accessible name', async () => {
  mount();
  await page.getByRole('button', { name: 'Writing assistant' }).click();
  await expect.element(page.getByRole('menu', { name: 'Writing assistant' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S10 opens the accepted rewrite provenance using the authored labels', async () => {
  const { assistant } = mount();
  assistant.aiLabel = 'Generated';
  assistant.aiTriggerLabel = 'Generated: about the rewrite';
  assistant.aiPopoverLabel = 'Rewrite provenance';
  await expect
    .element(page.getByRole('textbox', { name: 'Release summary' }))
    .toHaveValue('Original text');
  assistant.suggestion = 'Revised text';
  await page.getByRole('button', { name: 'Accept suggestion' }).click();
  const generated = page.getByRole('button', { name: 'Generated: about the rewrite' });
  await generated.click();
  const panel = page.getByRole('dialog', { name: 'Rewrite provenance' });
  await expect.element(panel).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(generated).toHaveAttribute('aria-expanded', 'false');
  await expect.element(panel).not.toBeInTheDocument();
  await expect.poll(() => generated.element().matches(':focus')).toBe(true);
});

it('keeps the pending suggestion when it moves in the document', async () => {
  const { field, assistant } = mount();
  await expect
    .element(page.getByRole('textbox', { name: 'Release summary' }))
    .toHaveValue('Original text');
  assistant.suggestion = 'Revised text';
  const accept = page.getByRole('button', { name: 'Accept suggestion' });
  await expect.element(accept).toBeVisible();
  assistant.remove();
  await new Promise((resolve) => setTimeout(resolve, 0));
  fixture.append(assistant);
  await expect.element(accept).toBeVisible();
  expect(assistant.suggestion).toBe('Revised text');
  await accept.click();
  expect(field.value).toBe('Revised text');
});

it('drops the pending suggestion when the draft changed while it was out', async () => {
  const { field, assistant } = mount();
  await expect
    .element(page.getByRole('textbox', { name: 'Release summary' }))
    .toHaveValue('Original text');
  assistant.suggestion = 'Revised text';
  const accept = page.getByRole('button', { name: 'Accept suggestion' });
  await expect.element(accept).toBeVisible();
  assistant.remove();
  field.value = 'Typed meanwhile';
  fixture.append(assistant);
  await expect.element(accept).not.toBeInTheDocument();
});

/** The value a query found; a missing element fails the test. */
function found<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected the element to be rendered');
  return value;
}

it('rounds the toolbar like the field it serves', async () => {
  const { field, assistant } = mount();
  const toolbar = () => assistant.shadowRoot?.querySelector<HTMLElement>('[part="toolbar"]');
  await expect.poll(toolbar).toBeTruthy();
  const control = () => field.shadowRoot?.querySelector<HTMLElement>('[part="textarea"], textarea');
  await expect.poll(control).toBeTruthy();
  const bar = getComputedStyle(found(toolbar()));
  const radius = getComputedStyle(
    found(control()?.closest('[part="field"]') ?? control()),
  ).borderStartStartRadius;
  expect(bar.borderStartStartRadius).toBe(radius);
  expect(bar.borderEndEndRadius).toBe(radius);
  expect(bar.borderInlineStartWidth).toBe('1px');
});
