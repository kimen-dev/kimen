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

interface RegisteredField {
  readonly error: string | undefined;
  readonly submit: (() => void) | undefined;
  readonly onLayout: (() => void) | undefined;
  readonly submitOnEditing: (() => Promise<void> | undefined) | undefined;
  readonly clearError: () => void;
}

type FormTarget = ComponentRef<typeof View>;

interface FormPosition {
  readonly slot: number;
  readonly target?: FormTarget | null | undefined;
}

export interface FormSubmitter extends FormPosition {
  activate(): Promise<void> | undefined;
}

export interface FormFieldRegistration {
  readonly field: KiNativeFormField;
  readonly slot: number;
}

export function compareFormPosition(left: FormPosition, right: FormPosition): number {
  if (left.slot !== right.slot) return left.slot - right.slot;
  if (!left.target || !right.target) return 0;
  // Fabric exposes the standard Node bitmask. Test renderers can omit the method.
  const target: { compareDocumentPosition?: FormTarget['compareDocumentPosition'] } = left.target;
  const position = target.compareDocumentPosition?.(right.target) ?? 0;
  if (position & 1) return 0; // DOCUMENT_POSITION_DISCONNECTED
  if (position & 4) return -1; // DOCUMENT_POSITION_FOLLOWING
  return position & 2 ? 1 : 0; // DOCUMENT_POSITION_PRECEDING
}

interface NativeFormContext {
  readonly controller: KiNativeFormController;
  readonly errors: ReadonlyMap<string, string>;
  readonly requiredFieldLabel: string;
  readonly clearError: (id: string) => void;
  readonly submitFrom: (entry: KiNativeFormEntry | undefined) => Promise<void>;
  readonly submitOnEditing: () => Promise<void> | undefined;
  readonly registerSubmitter: (id: string, read: () => FormSubmitter) => () => void;
  readonly refreshLayout: () => void;
  readonly register: (id: string, read: () => FormFieldRegistration) => () => void;
}

export const NativeForm = createContext<NativeFormContext | null>(null);
/** The current index of a keyed field or actions slot child. */
export const FormOrder = createContext(0);
export const DisabledFormFieldset = createContext(false);

export function useFormDisabled(disabled = false): boolean {
  const inherited = use(DisabledFormFieldset);
  return disabled || inherited;
}

export function useFormAction(
  type: 'button' | 'submit' | 'reset' | undefined,
  blocked: boolean,
  onClick: (() => void) | undefined,
  name?: string,
  value?: string,
): { activate: FormSubmitter['activate']; target: RefObject<FormTarget | null> } | undefined {
  const form = use(NativeForm);
  const slot = use(FormOrder);
  const target = useRef<FormTarget>(null);
  const register = type === 'submit' ? form?.registerSubmitter : undefined;
  const id = useId();
  function activate() {
    if (!form || blocked) return;
    onClick?.();
    if (type === 'reset') form.controller.reset();
    if (type === 'submit') return form.submitFrom(name ? [name, value ?? ''] : undefined);
  }
  const action = useRef({ activate, slot });
  useInsertionEffect(() => {
    action.current = { activate, slot };
  });
  useInsertionEffect(
    () => register?.(id, () => ({ ...action.current, target: target.current })),
    [id, register],
  );
  return form && (type === 'reset' || type === 'submit') ? { activate, target } : undefined;
}

/** A composite can own submission for a specific form controller without changing validation. */
export const FormSubmitRequest = createContext<{
  readonly target: NonNullable<KiFormProps['formRef']>;
  readonly submit: () => Promise<void>;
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
  participates = true,
): RegisteredField {
  const context = use(NativeForm);
  const inheritedDisabled = useFormDisabled();
  const slot = use(FormOrder);
  const register = participates ? context?.register : undefined;
  const current = useRef<FormFieldRegistration>({ field, slot });
  useInsertionEffect(() => {
    current.current = {
      slot,
      field: inheritedDisabled
        ? {
            name: field.name,
            disabled: true,
            reset: field.reset,
            target: field.target,
            layoutTarget: field.layoutTarget,
          }
        : field,
    };
  }, [field, inheritedDisabled, slot]);
  useInsertionEffect(() => register?.(id, () => current.current), [id, register]);
  return {
    error: context?.errors.get(id),
    submit: context?.controller.submit,
    onLayout: register ? context?.refreshLayout : undefined,
    submitOnEditing: context?.submitOnEditing,
    clearError: () => {
      context?.clearError(id);
    },
  };
}

export function useAuthoredField(
  field: Omit<KiNativeFormField, 'name' | 'validate'> & {
    name: string | undefined;
    invalid?: boolean | string | undefined;
  },
  participates = true,
): RegisteredField {
  const context = use(NativeForm);
  const { invalid, name, ...entry } = field;
  return useRegisteredField(
    useId(),
    {
      ...entry,
      name: name ?? '',
      validate: () =>
        typeof invalid === 'string'
          ? invalid.trim() || context?.requiredFieldLabel
          : invalid
            ? context?.requiredFieldLabel
            : undefined,
    },
    participates,
  );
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
