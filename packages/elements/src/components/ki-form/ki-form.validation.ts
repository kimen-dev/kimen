import { focusThroughShadow } from '../../utils/shadow-focus';
import { formControls } from './ki-form.owner';

/** Reveal all errors and return their fields in native form order. */
export function invalidFormFields(form: HTMLFormElement): HTMLElement[] {
  // Associated light-DOM controls can live outside the form's subtree.
  // Fieldsets reflect their children's invalidity but are never invalid fields.
  const invalid = Array.from(formControls(form)).filter(
    (field): field is HTMLElement =>
      field instanceof HTMLElement && field.matches(':invalid:not(fieldset)'),
  );
  HTMLFormElement.prototype.checkValidity.call(form);
  return invalid;
}

/** Let each field's native validity anchor choose where focus belongs. */
export function focusInvalidFormField(field: HTMLElement): void {
  if ('reportValidity' in field && typeof field.reportValidity === 'function') {
    Reflect.apply(field.reportValidity, field, []);
  }
  if (!field.matches(':focus-within')) focusThroughShadow(field);
}
