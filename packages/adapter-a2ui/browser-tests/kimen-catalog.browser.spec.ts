// @spec:263-kimen-a2ui-catalog
import { afterEach, expect, it } from 'vitest';

import { createA2uiAdapter, KIMEN_A2UI_CATALOG_ID } from '../src/index.js';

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
          { id: 'root', component: 'ki-stack', slots: { '': ['destination', 'progress'] } },
          { id: 'destination', component: 'ki-input', props: { label: 'Destination' } },
          {
            id: 'progress',
            component: 'ki-progress',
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
