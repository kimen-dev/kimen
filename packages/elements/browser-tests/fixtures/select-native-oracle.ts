export type ValidatingSelect = HTMLElement &
  Pick<HTMLSelectElement, 'value' | 'setCustomValidity' | 'validity' | 'validationMessage'>;

const validationFlags = [
  'badInput',
  'customError',
  'patternMismatch',
  'rangeOverflow',
  'rangeUnderflow',
  'stepMismatch',
  'tooLong',
  'tooShort',
  'typeMismatch',
  'valid',
  'valueMissing',
] as const;

interface SelectFormSnapshot {
  value: string;
  validity: Record<string, boolean>;
  validationMessage: string;
  formData: [string, FormDataEntryValue][];
  selected: string | null;
}

export function selectFormSnapshot(
  field: ValidatingSelect,
  form: HTMLFormElement,
  realm: Pick<typeof globalThis, 'FormData' | 'HTMLSelectElement'>,
): SelectFormSnapshot {
  const selected =
    field instanceof realm.HTMLSelectElement
      ? field.selectedOptions[0]?.textContent
      : field.shadowRoot?.querySelector('[role="option"][aria-selected="true"]')?.textContent;
  return {
    value: field.value,
    validity: Object.fromEntries(validationFlags.map((flag) => [flag, field.validity[flag]])),
    validationMessage: field.validationMessage,
    formData: [...new realm.FormData(form)],
    selected: selected ?? null,
  };
}
