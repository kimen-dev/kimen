const NATIVE_CONTROLS = 'button,fieldset,input,object,output,select,textarea';
const IMPLICIT_INPUT_TYPES = new Set([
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
]);
const OWNERS = 'form,ki-form,ki-wizard-step';
let nextOwner = 0;

/** Native named controls can hide the form's own methods and properties. */
export function formControls(form: HTMLFormElement): HTMLFormControlsCollection {
  return Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, 'elements')?.get?.call(
    form,
  ) as HTMLFormControlsCollection;
}

/**
 * An authored field stays where the author put it. The hidden form lives in
 * the same tree and owns controls by the HTML form attribute.
 */
export class AuthoredForm {
  readonly element: HTMLFormElement;

  private readonly id: string;
  private readonly associated = new Set<Element>();
  private readonly observer = new MutationObserver(() => {
    this.sync();
  });

  constructor(private readonly host: HTMLElement) {
    const doc = host.ownerDocument;
    const root = host.getRootNode() as Document | ShadowRoot;
    do {
      this.id = `ki-authored-form-${String(++nextOwner)}`;
    } while (root.getElementById(this.id));

    const form = doc.createElement('form');
    form.id = this.id;
    form.hidden = true;
    form.noValidate = true;
    this.element = form;
    host.append(form);
    this.sync();
    this.observer.observe(host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['form'],
    });
  }

  private owns(control: Element): boolean {
    return control.parentElement?.closest(OWNERS) === this.host;
  }

  sync(): void {
    for (const control of this.associated) {
      if (this.owns(control) && control.getAttribute('form') === this.id) continue;
      if (control.getAttribute('form') === this.id) control.removeAttribute('form');
      this.associated.delete(control);
    }
    const registry = this.host.ownerDocument.defaultView?.customElements;
    for (const control of this.host.querySelectorAll('*')) {
      if (control.hasAttribute('form') || !this.owns(control)) continue;
      const definition = registry?.get(control.localName) as
        | (CustomElementConstructor & { formAssociated?: boolean })
        | undefined;
      if (control.matches(NATIVE_CONTROLS) || definition?.formAssociated) {
        this.associated.add(control);
        control.setAttribute('form', this.id);
      }
    }
  }

  disconnect(): void {
    this.observer.disconnect();
    for (const control of this.associated) {
      if (control.getAttribute('form') === this.id) control.removeAttribute('form');
    }
    Element.prototype.remove.call(this.element);
  }
}

/** Match implicit submission from an owned single-line editor, including FACE inputs. */
export function isFieldEnter(event: KeyboardEvent, form: HTMLFormElement): boolean {
  if (
    event.key !== 'Enter' ||
    event.defaultPrevented ||
    event.isComposing ||
    event.repeat ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return false;
  const path = event.composedPath();
  const input = path[0];
  if (!(input instanceof HTMLInputElement) || !IMPLICIT_INPUT_TYPES.has(input.type)) return false;
  if (input.getAttribute('role') === 'combobox') return false;
  const controls = formControls(form);
  return path.some(
    (target) => target instanceof HTMLElement && Array.prototype.includes.call(controls, target),
  );
}
