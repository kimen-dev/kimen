/** Form owners that handle Enter without asking the browser to submit. */
export const implicitSubmitHandlers = new WeakMap<
  HTMLFormElement,
  (event: KeyboardEvent) => boolean
>();

// HTML counts these input states even if the field is disabled or readonly.
const blockingInputTypes = [
  'text',
  'search',
  'tel',
  'url',
  'email',
  'password',
  'date',
  'month',
  'week',
  'time',
  'datetime-local',
  'number',
];

// Form-associated Kimen equivalents of the blocking input states.
const blockingKimenFields = [
  'ki-code-input',
  'ki-combobox',
  'ki-date-picker',
  'ki-input',
  'ki-number-input',
  'ki-search',
  'ki-time-input',
];

export function blocksImplicitSubmission(field: Element): boolean {
  return field instanceof HTMLInputElement
    ? blockingInputTypes.includes(field.type)
    : blockingKimenFields.includes(field.localName);
}
