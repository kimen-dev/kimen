import { afterEach, expect, it, vi } from 'vitest';
import { submitImplicitly } from './implicit-submit';

afterEach(() => vi.unstubAllGlobals());

it.each([
  { blockers: [], submits: false },
  { blockers: ['ki-time-input'], submits: true },
  { blockers: ['ki-date-picker', 'ki-search'], submits: false },
  { blockers: ['number', 'ki-time-input'], submits: false },
])(
  'submits a buttonless form only with one blocking field ($blockers)',
  ({ blockers, submits }) => {
    const request = vi.fn();
    class Input {
      constructor(readonly type: string) {}
    }
    class Form {
      get elements() {
        return [...blockers, 'ki-textarea', 'ki-checkbox'].map((field) =>
          field.startsWith('ki-') ? { localName: field } : new Input(field),
        );
      }

      requestSubmit() {
        request();
      }
    }
    class Node {
      getRootNode() {
        return { querySelectorAll: () => [] };
      }
    }
    vi.stubGlobal('HTMLFormElement', Form);
    vi.stubGlobal('HTMLInputElement', Input);
    vi.stubGlobal('Node', Node);
    const form = new Form() as unknown as HTMLFormElement;

    submitImplicitly(form, { preventDefault: vi.fn() } as unknown as KeyboardEvent);

    expect(request).toHaveBeenCalledTimes(submits ? 1 : 0);
  },
);
