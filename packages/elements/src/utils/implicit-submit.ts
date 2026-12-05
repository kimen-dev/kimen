import { normalizeKiButtonType } from '../components/ki-button/ki-button.form';

/** Form owners that handle Enter without asking the browser to submit. */
export const implicitSubmitHandlers = /* @__PURE__ */ new WeakMap<
  HTMLFormElement,
  (event: KeyboardEvent) => boolean
>();

// HTML counts these input states even if the field is disabled or readonly.
const blockingInputTypes =
  /^(?:text|search|tel|url|email|password|date|month|week|time|datetime-local|number)$/u;

// Form-associated Kimen equivalents of the blocking input states.
const blockingKimenFields =
  /^ki-(?:code-input|combobox|date-picker|input|number-input|search|time-input)$/u;

export function submitImplicitly(form: HTMLFormElement | null, event: KeyboardEvent): void {
  // Managed actions work even in an iframe that blocks native submission.
  if (!form || implicitSubmitHandlers.get(form)?.(event)) return;
  event.preventDefault();

  // Read the collection through its getter in case a named field shadows it.
  const fields = Reflect.get<HTMLFormElement, 'elements'>(
    HTMLFormElement.prototype,
    'elements',
    form,
  );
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
        Array.from(fields).includes(button)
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

  let blockers = 0;
  for (const field of fields) {
    const blocks =
      field instanceof HTMLInputElement
        ? blockingInputTypes.test(field.type)
        : blockingKimenFields.test(field.localName);
    if (blocks && ++blockers > 1) return;
  }
  HTMLFormElement.prototype.requestSubmit.call(form);
}
