// @spec:112-input-variants
// @spec:004-ki-textarea
import { afterEach, expect, it, vi } from 'vitest';
import { KiTextarea } from './ki-textarea';

vi.mock('@stencil/core', () => ({
  AttachInternals: () => vi.fn(),
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Listen: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
  Watch: () => vi.fn(),
}));

function textareaFixture() {
  const field = new KiTextarea();
  const handlers = field as unknown as {
    handleInput(): void;
    handlePaste(event: ClipboardEvent): void;
    handleBlur(): void;
    valueChanged(): void;
  };
  const host = { dispatchEvent: vi.fn() };
  const control = {
    value: '',
    selectionStart: 0,
    selectionEnd: 0,
    setRangeText(value: string) {
      this.value = value;
    },
    dispatchEvent: vi.fn(() => { handlers.handleInput(); }),
    validity: { customError: false, valueMissing: false, tooShort: false, tooLong: false },
    validationMessage: '',
    setCustomValidity: vi.fn(),
  };
  const internals = {
    setFormValue: vi.fn(),
    setValidity: vi.fn(),
    validity: { valid: false },
    validationMessage: '',
    states: { add: vi.fn(), delete: vi.fn() },
  };
  Reflect.set(field, 'host', host);
  Reflect.set(field, 'textarea', control);
  Reflect.set(field, 'internals', internals);
  return { field, handlers, host, control, internals };
}

afterEach(() => vi.unstubAllGlobals());

function pasteEvent(text: string, isTrusted = true): ClipboardEvent {
  return {
    isTrusted,
    clipboardData: { getData: () => text },
    cancelable: true,
    preventDefault: vi.fn(),
  } as unknown as ClipboardEvent;
}

it.for([
  ['user paste', undefined, 1],
  ['host replacement', 'XYZ', 0],
  ['host write of the current text', 'ABC', 0],
] as const)('S20 blur commits against the baseline after %s', ([, assigned, commits]) => {
  const { field, handlers, host, control } = textareaFixture();
  vi.stubGlobal('InputEvent', Event);
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  handlers.handlePaste(pasteEvent('ABCD'));
  expect(control.value).toBe('ABC');
  if (assigned !== undefined) {
    field.value = assigned;
    handlers.valueChanged();
    expect(control.value).toBe(assigned);
  }
  handlers.handleBlur();
  handlers.handleBlur();
  expect(host.dispatchEvent).toHaveBeenCalledTimes(commits);
});

it('S6 computes minimum validity after a fitted edit and after a normalized host write', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.minlength = 3;
  field.maxlength = 3;
  control.value = 'AB';
  handlers.handleInput();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
  field.value = 'A\r\nB';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: false, tooLong: false }),
    '',
    control,
  );
  field.value = 'A\r\n';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
});
