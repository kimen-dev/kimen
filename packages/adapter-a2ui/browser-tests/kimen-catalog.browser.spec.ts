// @spec:263-kimen-a2ui-catalog
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { defineCustomElement as defineButton } from '@kimen/elements/ki-button';
import { defineCustomElement as defineConfirmation } from '@kimen/elements/ki-confirmation';
import { type A2uiActionMessage, createA2uiAdapter, KIMEN_A2UI_CATALOG_ID } from '../src/index.js';

/**
 * A native-backed editor exercises real shadow focus and selection through
 * the adapter. The shipped editor's own interactions have component tests.
 */
class BrowserEditor extends HTMLElement {
  readonly control = document.createElement('input');

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(this.control);
  }

  get value(): string {
    return this.control.value;
  }
}
customElements.define('ki-input', BrowserEditor);

const surface = document.createElement('main');
afterEach(() => {
  surface.remove();
  surface.replaceChildren();
});

it('S6 keeps the focused editor and its selection during a bound model update', () => {
  document.body.append(surface);
  const adapter = createA2uiAdapter({ surface });
  expect(
    adapter.apply({
      version: '1.0',
      createSurface: {
        catalogId: KIMEN_A2UI_CATALOG_ID,
        surfaceId: 'draft',
        dataModel: { count: 10 },
        components: [
          { id: 'root', component: 'KiStack', slots: { default: ['destination', 'progress'] } },
          { id: 'destination', component: 'KiInput', props: { label: 'Destination' } },
          {
            id: 'progress',
            component: 'KiProgress',
            props: { label: 'Uploads', value: { '@path': '/count' } },
          },
        ],
      },
    }).ok,
  ).toBe(true);
  const editor = surface.querySelector<BrowserEditor>('ki-input');
  if (editor === null) throw new Error('editor did not render');
  editor.control.focus();
  editor.control.value = 'Draft';
  editor.control.setSelectionRange(1, 4);
  editor.control.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  expect(document.activeElement).toBe(editor);
  expect(editor.shadowRoot?.activeElement).toBe(editor.control);

  expect(
    adapter.apply({
      version: '1.0',
      updateDataModel: { surfaceId: 'draft', path: '/count', value: 85 },
    }).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-progress')?.getAttribute('value')).toBe('85');
  expect(document.activeElement).toBe(editor);
  expect(editor.shadowRoot?.activeElement).toBe(editor.control);
  expect(editor.control.value).toBe('Draft');
  expect([editor.control.selectionStart, editor.control.selectionEnd]).toEqual([1, 4]);
});

it('S5 routes a real confirmation denial to its distinct action', async () => {
  defineConfirmation();
  document.body.append(surface);
  const onAction = vi.fn<(event: A2uiActionMessage) => void>();
  const adapter = createA2uiAdapter({ surface, onAction, actions: ['approve', 'deny'] });
  expect(
    adapter.apply({
      version: '1.0',
      createSurface: {
        catalogId: KIMEN_A2UI_CATALOG_ID,
        surfaceId: 'confirmation',
        components: [
          {
            id: 'root',
            component: 'KiConfirmation',
            props: {
              action: 'ship',
              heading: 'Ship now?',
              approveLabel: 'Ship',
              denyLabel: 'Wait',
            },
            events: {
              kiApprove: { event: { name: 'approve' } },
              kiDeny: { event: { name: 'deny' } },
            },
          },
        ],
      },
    }).ok,
  ).toBe(true);
  await page.getByRole('button', { name: 'Wait' }).click();
  expect(onAction).toHaveBeenCalledOnce();
  expect(onAction.mock.calls[0]?.[0]).toMatchObject({
    action: { name: 'deny', sourceComponentId: 'root' },
  });
});

it('S8 exposes the authored name on the real shadow button and updates it in place', async () => {
  defineButton();
  document.body.append(surface);
  const adapter = createA2uiAdapter({ surface });
  expect(
    adapter.apply({
      version: '1.0',
      createSurface: {
        catalogId: KIMEN_A2UI_CATALOG_ID,
        surfaceId: 'named',
        dataModel: { label: 'Send form' },
        components: [
          {
            id: 'root',
            component: 'KiButton',
            '@accessibility': { label: { '@path': '/label' } },
            slots: { default: [{ text: 'Submit' }] },
          },
        ],
      },
    }).ok,
  ).toBe(true);
  const named = page.getByRole('button', { name: 'Send form', exact: true });
  await expect.element(named).toBeVisible();
  expect(surface.textContent).toBe('Submit');
  const button = named.element();
  expect(
    adapter.apply({
      version: '1.0',
      updateDataModel: { surfaceId: 'named', path: '/label', value: 'Save draft' },
    }).ok,
  ).toBe(true);
  const renamed = page.getByRole('button', { name: 'Save draft', exact: true });
  await expect.element(renamed).toBeVisible();
  expect(renamed.element()).toBe(button);
});
