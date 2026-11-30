import { focusThroughShadow } from '../../utils/shadow-focus';

/** Ask all controls to reveal their own errors without opening native bubbles. */
export function invalidFormFields(form: HTMLFormElement): HTMLElement[] {
  const invalid: HTMLElement[] = [];
  const remember = ({ target }: Event): void => {
    if (target instanceof HTMLElement) invalid.push(target);
  };
  form.addEventListener('invalid', remember, true);
  try {
    form.checkValidity();
  } finally {
    form.removeEventListener('invalid', remember, true);
  }
  return invalid;
}

/** Controllers with slotted editors can own a validity anchor outside their shadow root. */
export function focusInvalidFormField(field: HTMLElement): void {
  focusThroughShadow(field);
  if (
    !field.matches(':focus-within') &&
    'reportValidity' in field &&
    typeof field.reportValidity === 'function'
  ) {
    Reflect.apply(field.reportValidity, field, []);
  }
}
