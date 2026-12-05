export interface SelectOptionRecord {
  value: string;
  label: string;
  disabled: boolean;
}

export type SelectState<Identity> = { identity: Identity } | { pending: string } | undefined;

export function optionValue(value: string | null | undefined, label: string): string {
  return value ?? label.trim();
}

export function resolveSelection<T extends SelectOptionRecord>(
  options: readonly T[],
  value: string,
): T | null {
  return options.find((option) => option.value === value) ?? null;
}

/** Record a host write and keep the selected row when its live value already matches. */
export function selectRequest<Identity>(
  value: string | null | undefined,
  selection?: SelectState<Identity>,
  options?: readonly { identity: Identity; value: string }[],
): SelectState<Identity> {
  if (
    selection &&
    'identity' in selection &&
    (value == null ||
      options?.some((option) => option.identity === selection.identity && option.value === value))
  ) {
    return selection;
  }
  return value == null ? undefined : { pending: value };
}

/** Reconcile the current selection against a new roster, using platform row identity. */
export function reconcileSelection<
  Identity,
  Option extends SelectOptionRecord & { identity: Identity },
>(
  options: readonly Option[],
  state: SelectState<Identity>,
  controlledValue?: string,
): { state: SelectState<Identity>; option: Option | null } {
  if (!state) return { state, option: null };
  if ('identity' in state) {
    const option = options.find(({ identity }) => identity === state.identity) ?? null;
    if (option && (controlledValue === undefined || option.value === controlledValue)) {
      return { state, option };
    }
    return controlledValue === undefined
      ? { state: undefined, option: null }
      : matchRequest<Identity, Option>(options, { pending: controlledValue });
  }
  return matchRequest<Identity, Option>(options, state);
}

function matchRequest<Identity, Option extends SelectOptionRecord & { identity: Identity }>(
  options: readonly Option[],
  request: { pending: string },
): { state: SelectState<Identity>; option: Option | null } {
  const option = resolveSelection(options, request.pending);
  return { state: option ? { identity: option.identity } : request, option };
}

export function selectFormValue(option: SelectOptionRecord | null): string | null {
  return option ? option.value : null;
}

export function selectValueMissing(required: boolean, submittedValue: string | null): boolean {
  return required && (submittedValue === null || submittedValue === '');
}

export function committableOption<T extends SelectOptionRecord>(
  options: readonly T[],
  index: number,
): T | undefined {
  const option = options[index];
  return option && !option.disabled ? option : undefined;
}
