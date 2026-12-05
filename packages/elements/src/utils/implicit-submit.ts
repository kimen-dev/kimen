import { normalizeKiButtonType } from '../components/ki-button/ki-button.form';

/** Built-in actions that live outside the native form they submit. */
export const implicitSubmitHandlers = /* @__PURE__ */ new WeakMap<
  HTMLFormElement,
  (form: HTMLFormElement) => boolean
>();

// HTML counts these input states even if the field is disabled or readonly.
const blockingInputTypes =
  /^(?:text|search|tel|url|email|password|date|month|week|time|datetime-local|number)$/u;

// Form-associated Kimen equivalents of the blocking input states.
const blockingKimenFields =
  /^ki-(?:code-input|combobox|date-picker|input|number-input|search|time-input)$/u;

export function blocksImplicitSubmission(field: Element): boolean {
  return field instanceof HTMLInputElement
    ? blockingInputTypes.test(field.type)
    : blockingKimenFields.test(field.localName);
}

/** Native named controls can hide the form's own methods and properties. */
export function formControls(form: HTMLFormElement): HTMLFormControlsCollection {
  return Reflect.get<HTMLFormElement, 'elements'>(HTMLFormElement.prototype, 'elements', form);
}

export function submitImplicitly(form: HTMLFormElement | null, event: KeyboardEvent): void {
  if (!form || event.defaultPrevented) return;
  event.preventDefault();

  const fields = formControls(form);
  const root = Node.prototype.getRootNode.call(form) as ParentNode;
  // Include image buttons and controls outside the form in tree order.
  for (const control of root.querySelectorAll(
    'button,input[type="submit" i],input[type="image" i],ki-button',
  )) {
    if (control.localName === 'ki-button') {
      const button = control as HTMLKiButtonElement;
      const { command, commandfor, href, toggle, type } = button;
      if (
        normalizeKiButtonType(type) === 'submit' &&
        !toggle &&
        !href?.trim() &&
        !(commandfor && /^(?:show-modal|close|request-close)$/u.test(command ?? '')) &&
        Array.prototype.includes.call(fields, button)
      ) {
        if (!button.matches(':disabled')) {
          button.shadowRoot?.querySelector<HTMLButtonElement>('button[part="button"]')?.click();
        }
        return;
      }
    } else {
      const button = control as HTMLInputElement;
      if (button.form === form && (button.type === 'submit' || button.type === 'image')) {
        button.click();
        return;
      }
    }
  }

  // Managed actions also work in an iframe that blocks native submission.
  if (implicitSubmitHandlers.get(form)?.(form)) return;

  let blockers = 0;
  for (const field of fields) {
    if (blocksImplicitSubmission(field) && ++blockers > 1) return;
  }
  if (blockers === 1) HTMLFormElement.prototype.requestSubmit.call(form);
}
