import { createContext, use, useId, useInsertionEffect, useRef } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import type { KiFormProps } from './generated/ki-form.js';

export type KiNativeFormValues = Parameters<NonNullable<KiFormProps['onKiSubmit']>>[0]['values'];
export type KiNativeFormEntryValue = KiNativeFormValues[string];
export type KiNativeFormValue =
  | Exclude<KiNativeFormEntryValue, readonly unknown[]>
  | Extract<KiNativeFormEntryValue, readonly unknown[]>[number];
export type KiNativeFormFile = Extract<KiNativeFormValue, { uri: string }>;
export type KiNativeFormEntry = readonly [name: string, value: KiNativeFormValue];
export interface KiNativeFormController {
  validate(focus?: boolean): Promise<boolean>;
  getFormData(): Promise<readonly KiNativeFormEntry[]>;
  submit: () => void;
  reset(): void;
}

export interface KiNativeFormField {
  readonly name: string;
  readonly label?: string | undefined;
  readonly value?: KiNativeFormValue | readonly KiNativeFormValue[] | undefined;
  readonly disabled?: boolean | undefined;
  readonly target?: RefObject<ComponentRef<typeof View> | null> | undefined;
  readonly layoutTarget?: KiNativeFormField['target'];
  readonly validate?: (() => string | undefined) | undefined;
  readonly reset?: (() => void) | undefined;
}

interface NativeFormContext {
  readonly controller: KiNativeFormController;
  readonly errors: ReadonlyMap<string, string>;
  readonly refreshLayout: () => void;
  readonly register: (id: string, read: () => KiNativeFormField) => () => void;
}

export const NativeForm = createContext<NativeFormContext | null>(null);

/** A composite can own submission for a specific form controller without changing validation. */
export const FormSubmitRequest = createContext<{
  readonly target: NonNullable<KiFormProps['formRef']>;
  readonly submit: () => void;
} | null>(null);

/** Register an authored native field, including file descriptors from a host picker. */
export function useKiFormField(field: KiNativeFormField): {
  error: string | undefined;
  submit: (() => void) | undefined;
  onLayout: (() => void) | undefined;
} {
  return useRegisteredField(useId(), field);
}

export function useRegisteredField(
  id: string,
  field: KiNativeFormField,
): {
  error: string | undefined;
  submit: (() => void) | undefined;
  onLayout: (() => void) | undefined;
} {
  const context = use(NativeForm);
  const register = context?.register;
  const current = useRef(field);
  useInsertionEffect(() => {
    current.current = field;
  }, [field]);
  useInsertionEffect(() => register?.(id, () => current.current), [id, register]);
  return {
    error: context?.errors.get(id),
    submit: context?.controller.submit,
    onLayout: context?.refreshLayout,
  };
}

/** Access actions from within the native form or its actions slot. */
export function useKiForm(): KiNativeFormController | null {
  return use(NativeForm)?.controller ?? null;
}

function isRepeated(value: KiNativeFormField['value']): value is readonly KiNativeFormValue[] {
  return Array.isArray(value);
}

export function formEntries(fields: readonly KiNativeFormField[]): KiNativeFormEntry[] {
  return fields.flatMap(({ name, value, disabled }) => {
    if (!name || value === undefined || disabled) return [];
    return isRepeated(value) ? value.map((item) => [name, item] as const) : [[name, value]];
  });
}

export function submittedValues(entries: readonly KiNativeFormEntry[]): KiNativeFormValues {
  const byName = new Map<string, KiNativeFormEntryValue>();
  for (const [name, value] of entries) {
    const prior = byName.get(name);
    byName.set(
      name,
      prior === undefined ? value : isRepeated(prior) ? [...prior, value] : [prior, value],
    );
  }
  return Object.fromEntries(byName);
}
