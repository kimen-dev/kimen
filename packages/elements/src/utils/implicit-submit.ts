import { normalizeKiButtonType } from '../components/ki-button/ki-button.form';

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

function blocksImplicitSubmission(field: Element): boolean {
  return field instanceof HTMLInputElement
    ? blockingInputTypes.includes(field.type)
    : blockingKimenFields.includes(field.localName);
}

function ownedControls(form: HTMLFormElement): HTMLFormControlsCollection {
  // A control named "elements" shadows the form's getter.
  return Reflect.get<HTMLFormElement, 'elements'>(HTMLFormElement.prototype, 'elements', form);
}

function defaultSubmitter(form: HTMLFormElement): HTMLElement | null {
  const root = Node.prototype.getRootNode.call(form) as ParentNode;
  // Controls with a form attribute can precede the form itself. The first
  // owned submit action in tree order wins, including disabled actions.
  for (const candidate of root.querySelectorAll(
    'button, input[type="submit" i], input[type="image" i], ki-button',
  )) {
    if (candidate instanceof HTMLButtonElement || candidate instanceof HTMLInputElement) {
      if (candidate.form === form && (candidate.type === 'submit' || candidate.type === 'image')) {
        return candidate;
      }
    } else {
      const button = candidate as HTMLKiButtonElement;
      const command = button.command;
      const invokesDialog =
        button.commandfor &&
        (command === 'show-modal' || command === 'close' || command === 'request-close');
      if (
        normalizeKiButtonType(button.type) === 'submit' &&
        !button.href?.trim() &&
        !button.toggle &&
        !invokesDialog &&
        Array.from(ownedControls(form)).includes(button)
      ) {
        return button;
      }
    }
  }
  return null;
}

function hasMultipleBlockingFields(form: HTMLFormElement): boolean {
  let blockers = 0;
  for (const field of ownedControls(form)) {
    if (blocksImplicitSubmission(field) && ++blockers === 2) return true;
  }
  return false;
}

export function submitImplicitly(form: HTMLFormElement | null, event: KeyboardEvent): void {
  if (!form) return;
  // Managed actions work even in an iframe that blocks native submission.
  if (implicitSubmitHandlers.get(form)?.(event)) return;
  event.preventDefault();
  const submitter = defaultSubmitter(form);
  if (!submitter) {
    if (!hasMultipleBlockingFields(form)) HTMLFormElement.prototype.requestSubmit.call(form);
  } else if (!submitter.matches(':disabled')) {
    // Use the real control for a Kimen action too, so its click handler
    // applies its disabled/loading state and native submitter proxy.
    const control =
      submitter.localName === 'ki-button'
        ? submitter.shadowRoot?.querySelector<HTMLButtonElement>('button[part="button"]')
        : submitter;
    control?.click();
  }
}
