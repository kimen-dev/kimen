import { shadowFocusTarget } from '../../utils/shadow-focus';
import { formControls } from './ki-form.owner';
import { aggregateFormValidity } from './ki-form.validity.js';

/** Reveal all errors and return their fields in native form order. */
export function invalidFormFields(form: HTMLFormElement): HTMLElement[] {
  // Associated light-DOM controls can live outside the form's subtree.
  // Fieldsets reflect their children's invalidity but are never invalid fields.
  const { errors } = aggregateFormValidity(
    Array.from(formControls(form)),
    (field): field is HTMLElement =>
      field instanceof HTMLElement && field.matches(':invalid:not(fieldset)'),
  );
  HTMLFormElement.prototype.checkValidity.call(form);
  return errors;
}

/** Focus the field from the form's visible error summary. */
export function focusInvalidFormField(field: HTMLElement): void {
  const control = shadowFocusTarget(field) ?? field;
  // The summary already describes the error. A native validation bubble can
  // obscure its links, and Firefox can leave a FACE textbox focused on its host.
  // Composite fields can supply a more specific validity anchor than their first stop.
  if (
    field.shadowRoot &&
    !(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) &&
    'reportValidity' in field &&
    typeof field.reportValidity === 'function'
  ) {
    Reflect.apply(field.reportValidity, field, []);
    if (field.matches(':focus-within')) return;
  }
  control.focus();
}
