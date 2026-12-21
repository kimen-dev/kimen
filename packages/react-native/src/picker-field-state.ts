import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { TextInput, View } from 'react-native';
import { fieldHint, useFieldError } from './field-ui.js';
import { useKiFormField } from './form-controller.js';

interface PickerFieldOptions {
  readonly label: string;
  readonly name?: string | undefined;
  readonly disabled: boolean;
  readonly required: boolean;
  readonly value: string;
  readonly provided: { value: boolean };
  readonly customError?: string | undefined;
  readonly errorText?: string | undefined;
  readonly onInput?: ((detail: { value: string }) => void) | undefined;
  readonly onKiChange?: ((detail: { value: string }) => void) | undefined;
  readonly onChange?: ((detail: { value: string }) => void) | undefined;
}

interface PickerCodec {
  readonly parse: (text: string) => string | undefined;
  readonly format: (value: string) => string;
  readonly normalize: (value: string) => string | undefined;
  readonly invalid: string;
}

interface PickerFieldState {
  readonly target: RefObject<ComponentRef<typeof View> | null>;
  readonly editor: RefObject<ComponentRef<typeof TextInput> | null>;
  readonly onLayout: (() => void) | undefined;
  readonly value: string;
  readonly normalized: string | undefined;
  readonly text: string;
  readonly error: string | undefined;
  readonly edit: (text: string) => void;
  commitText(): void;
  commit(value: string): void;
}

export function usePickerField(
  options: PickerFieldOptions,
  codec: PickerCodec,
  onReset: () => void,
): PickerFieldState {
  const controlled = options.provided.value ? options.value : undefined;
  const initial = useRef(options.value);
  const target = useRef<ComponentRef<typeof View>>(null);
  const editor = useRef<ComponentRef<typeof TextInput>>(null);
  const [previous, setPrevious] = useState(controlled);
  const [local, setLocal] = useState(options.value);
  const [draft, setDraft] = useState<string>();
  const [revealed, setRevealed] = useState(false);
  const [notification, setNotification] = useState<{ value: string }>();
  const pending = useRef<{ value: string } | undefined>(undefined);
  const custom = useFieldError(options.customError);
  const value = controlled ?? local;
  if (previous !== controlled) {
    setPrevious(controlled);
    if (controlled === undefined) setLocal(previous ?? initial.current);
    setDraft(undefined);
    setRevealed(false);
  }
  const normalized = codec.normalize(value);
  const canonical = draft === undefined ? normalized : codec.parse(draft);
  const constraint = canonical === undefined || (options.required && canonical === '');
  const invalid = constraint ? (fieldHint(options.errorText) ?? codec.invalid) : undefined;
  const message = custom.error ?? invalid;
  if (!invalid && revealed) setRevealed(false);
  const { onLayout } = useKiFormField({
    name: options.name ?? '',
    label: options.label,
    value: message ? undefined : canonical,
    disabled: options.disabled,
    layoutTarget: target,
    target: editor,
    validate: () => {
      if (invalid) setRevealed(true);
      return message;
    },
    reset: () => {
      custom.withdraw();
      if (controlled === undefined) setLocal(initial.current);
      setDraft(undefined);
      setRevealed(false);
      onReset();
    },
  });
  const error = options.disabled ? undefined : (custom.error ?? (revealed ? invalid : undefined));

  useLayoutEffect(() => {
    if (!notification || pending.current !== notification) return;
    pending.current = undefined;
    options.onChange?.(notification);
    options.onKiChange?.(notification);
  }, [notification, options.onChange, options.onKiChange]);

  function commit(next: string) {
    if (options.disabled) return;
    setDraft(undefined);
    custom.withdraw();
    if (next === value || pending.current?.value === next) return;
    if (controlled === undefined) setLocal(next);
    const detail = { value: next };
    pending.current = detail;
    setNotification(detail);
    options.onInput?.(detail);
  }

  return {
    target,
    editor,
    onLayout,
    value,
    normalized,
    text: draft ?? codec.format(value),
    error,
    edit(text: string) {
      if (options.disabled) return;
      custom.withdraw();
      setDraft(text);
    },
    commitText() {
      if (options.disabled) return;
      if (constraint) setRevealed(true);
      else if (draft !== undefined) commit(canonical);
    },
    commit,
  };
}
