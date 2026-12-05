// @spec:112-input-variants
// @spec:004-ki-textarea
// @spec:156-field-custom-error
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

const trustedEvent = { isTrusted: true };

function textareaFixture() {
  const field = new KiTextarea();
  const handlers = field as unknown as {
    handleInput(event: Pick<Event, 'isTrusted'>): void;
    handlePaste(event: ClipboardEvent): void;
    handleBlur(event: Pick<FocusEvent, 'isTrusted'>): void;
    valueChanged(): void;
    customErrorChanged(): void;
  };
  const host = { dispatchEvent: vi.fn() };
  const control = {
    value: '',
    selectionStart: 0,
    selectionEnd: 0,
    setRangeText(value: string) {
      this.value = value;
    },
    dispatchEvent: vi.fn((event: Event) => {
      handlers.handleInput(event);
    }),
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

it('S9 ignores a paste dispatched by a script', () => {
  const { field, handlers, host, control } = textareaFixture();
  vi.stubGlobal('InputEvent', Event);
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  handlers.handlePaste(pasteEvent('ABCD', false));
  expect(control.value).toBe('');
  expect(field.value).toBe('');
  expect(control.dispatchEvent).not.toHaveBeenCalled();
  handlers.handleBlur(trustedEvent);
  expect(host.dispatchEvent).not.toHaveBeenCalled();
});

it('S2 S6 preserves the custom error when a fitted paste leaves the value unchanged', () => {
  const { field, handlers, control } = textareaFixture();
  vi.stubGlobal('InputEvent', Event);
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  field.value = 'ABC';
  handlers.valueChanged();
  field.customError = 'Server rejected ABC';
  handlers.customErrorChanged();
  control.selectionEnd = 3;

  handlers.handlePaste(pasteEvent('ABCD'));

  expect(control.value).toBe('ABC');
  expect(control.setCustomValidity).toHaveBeenLastCalledWith('Server rejected ABC');
  expect(control.dispatchEvent).not.toHaveBeenCalled();
});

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
  handlers.handleBlur({ isTrusted: false });
  expect(host.dispatchEvent).not.toHaveBeenCalled();
  handlers.handleBlur(trustedEvent);
  handlers.handleBlur(trustedEvent);
  expect(host.dispatchEvent).toHaveBeenCalledTimes(commits);
});

it('S6 computes minimum validity after a fitted edit and after a normalized host write', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.minlength = 3;
  field.maxlength = 3;
  control.value = 'AB';
  handlers.handleInput(trustedEvent);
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

it('S6 preserves the browser minimum message and honors a localized host override', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.minlength = 3;
  control.value = 'AB';
  control.validity.tooShort = true;
  control.validationMessage = 'Escribe al menos 3 caracteres.';
  handlers.handleInput(trustedEvent);
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    control.validationMessage,
    control,
  );
  field.errorText = 'Añade más texto.';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    field.errorText,
    control,
  );
});
