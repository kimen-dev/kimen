// @spec:012-ki-dialog
import { createDocument, MockDocument, MockElement } from '@stencil/core/mock-doc';
import { afterEach, expect, it, vi } from 'vitest';

import { connectDialogInvokers } from './dialog-invoker';

function trackObserver() {
  const deliver = vi.fn<(records: readonly Partial<MutationRecord>[]) => void>();
  const observe = vi.fn<MutationObserver['observe']>();
  vi.stubGlobal('Document', MockDocument);
  vi.stubGlobal('Element', MockElement);
  vi.stubGlobal(
    'MutationObserver',
    class {
      observe = observe;
      disconnect = vi.fn<MutationObserver['disconnect']>();
      constructor(callback: typeof deliver) {
        deliver.mockImplementation(callback);
      }
    },
  );
  return { deliver, observe };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('S1 writes the open trigger state once across dialog and footer updates', () => {
  const { deliver } = trackObserver();
  const doc = createDocument(`
    <ki-button command="show-modal" commandfor="confirm">Open</ki-button>
    <ki-dialog id="confirm">
      <ki-button slot="footer" command="close" commandfor="confirm">Cancel</ki-button>
    </ki-dialog>
  `);
  const dialog = doc.querySelector<HTMLElement>('ki-dialog');
  const invoker = doc.querySelector<HTMLElement>('ki-button');
  const footer = dialog?.querySelector<HTMLElement>('[slot="footer"]');
  if (!dialog || !invoker || !footer) throw new Error('Expected the dialog and its invokers');
  const control = doc.createElement('button');
  control.setAttribute('part', 'button');
  invoker.attachShadow({ mode: 'open' }).append(control);
  const writes = vi.spyOn(control, 'setAttribute');
  const disconnect = connectDialogInvokers(dialog);
  try {
    expect(writes.mock.calls).toEqual([
      ['aria-haspopup', 'dialog'],
      ['aria-expanded', 'false'],
    ]);
    writes.mockClear();

    dialog.setAttribute('open', '');
    deliver([{ target: dialog, attributeName: 'open' }]);
    // A reflected open write and a footer render can deliver separate batches.
    deliver([{ target: dialog, attributeName: 'open' }]);
    footer.classList.add('app-action');
    footer.append(doc.createElement('span'));
    deliver([
      { target: footer, attributeName: 'class' },
      { target: footer, attributeName: null },
    ]);

    expect(writes.mock.calls).toEqual([['aria-expanded', 'true']]);
    expect(control.getAttribute('aria-expanded')).toBe('true');
  } finally {
    disconnect?.();
  }
});

it('S1 an id-less dialog leaves document-wide invoker observation idle', () => {
  const { observe, deliver } = trackObserver();
  const doc = createDocument('<ki-dialog><ki-button slot="footer">OK</ki-button></ki-dialog>');
  const dialog = doc.querySelector<HTMLElement>('ki-dialog');
  if (!dialog) throw new Error('Expected the dialog');
  const disconnect = connectDialogInvokers(dialog);
  try {
    expect(observe).toHaveBeenCalledExactlyOnceWith(dialog, { attributeFilter: ['id', 'open'] });

    dialog.id = 'confirm';
    deliver([{ target: dialog, attributeName: 'id' }]);
    expect(observe).toHaveBeenLastCalledWith(doc, {
      childList: true,
      subtree: true,
      attributeFilter: ['class', 'command', 'commandfor', 'id'],
    });
  } finally {
    disconnect?.();
  }
});
