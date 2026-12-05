// @spec:112-input-variants
import { expect, it, vi } from 'vitest';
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
  const control = {
    value: '',
    validity: { customError: false, valueMissing: false, tooShort: false, tooLong: false },
    validationMessage: '',
    setCustomValidity: vi.fn(),
  };
  const internals = {
    setFormValue: vi.fn(),
    setValidity: vi.fn(),
    validity: { valid: false },
    validationMessage: '',
  };
  Reflect.set(field, 'textarea', control);
  Reflect.set(field, 'internals', internals);
  return { field, control, internals };
}

it('S6 computes minimum validity after a fitted edit and after a normalized host write', () => {
  const { field, control, internals } = textareaFixture();
  field.minlength = 3;
  field.maxlength = 3;
  control.value = 'AB';
  field.handleInput();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
  field.value = 'A\r\nB';
  field.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: false, tooLong: false }),
    '',
    control,
  );
  field.value = 'A\r\n';
  field.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
});
