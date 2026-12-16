import {
  AttrDeserialize,
  Build,
  Component,
  Element,
  Event,
  type EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { submitImplicitly } from '../../utils/implicit-submit';
import { localizer, watchLocale } from '../../utils/locale';
import { AuthoredForm, formControls, isFieldEnter } from './ki-form.owner';
import {
  type KiFormContent,
  type KiFormSchema,
  checkSchemaFields,
  renderSchemaField,
  schemaContent,
} from './ki-form.schema';
import { focusInvalidFormField, invalidFormFields } from './ki-form.validation';

export type KiFormResponse =
  | { action: 'accept'; content: KiFormContent }
  | { action: 'decline' | 'cancel' };

export interface KiFormSubmission {
  formData: FormData;
}

/**
 * A native form with a field grid, accessible errors, and optional schema-driven fields.
 *
 * @whenToUse Group authored controls or request a small set of typed answers.
 * @whenNotToUse Use ki-wizard for a sequence of separately validated steps.
 * @catalogAction ki-submit
 * @slot - Form fields and fieldsets in document order.
 * @slot actions - Custom actions that replace the built-in footer.
 * @cssprop --ki-form-gap - Space between fields and sections.
 * @cssprop --ki-form-field-min - Minimum column width in a multi-column grid.
 */
@Component({ tag: 'ki-form', styleUrl: 'ki-form.css', shadow: true })
export class KiForm {
  @Element() private host!: HTMLElement;
  /** Optional form heading. */
  @Prop() heading?: string;
  /** Supporting text above the fields. */
  @Prop() message?: string;
  /** Field definitions used in schema mode. */
  @Prop({ attribute: null }) schema?: KiFormSchema;
  /** Current schema answers. Assign an object to override the field defaults. */
  @Prop({ attribute: null, mutable: true }) value?: KiFormContent;
  /** Arrange fields in columns when space permits. */
  @Prop() fieldGrid = false;
  /** Show the form footer and its actions. */
  @Prop() showActions = true;

  @AttrDeserialize('showActions')
  protected deserializeShowActions(value: string | null): boolean {
    return value !== 'false';
  }
  /** Label for the submit action. */
  @Prop() submitLabel = 'Submit';
  /** Label for the authored-form reset action. */
  @Prop() resetLabel = 'Reset';
  /** Label for the schema-form decline action. */
  @Prop() declineLabel = 'Decline';
  /** Label for the schema-form cancel action. */
  @Prop() cancelLabel = 'Cancel';
  /** Placeholder for a schema choice menu. */
  @Prop() chooseLabel = 'Choose';
  /** Error shown when a schema integer contains a fraction. */
  @Prop() integerLabel = 'Enter a whole number.';
  /** Error for a schema answer shorter than the {limit} character minimum. */
  @Prop() minLengthLabel = 'Enter at least {limit} characters.';
  /** Error for a schema answer longer than the {limit} character maximum. */
  @Prop() maxLengthLabel = 'Enter no more than {limit} characters.';
  /** Error summary heading. */
  @Prop() errorsLabel = 'Check the following fields';
  /** Announcement after a successful submission. */
  @Prop() submittedLabel = 'Form submitted';
  /** Announcement after declining the request. */
  @Prop() declinedLabel = 'Request declined';
  /** Announcement after cancelling the request. */
  @Prop() cancelledLabel = 'Request cancelled';

  /** Valid submission with native data, including repeated names and files. */
  @Event({ eventName: 'ki-submit', bubbles: true, composed: true, cancelable: false })
  kiSubmit!: EventEmitter<KiFormSubmission>;

  /** Schema form outcome. Only an accepted response carries answers. */
  @Event({ eventName: 'ki-respond', bubbles: true, composed: true, cancelable: false })
  kiRespond!: EventEmitter<KiFormResponse>;

  @State() private errors: HTMLElement[] = [];
  @State() private announcement = '';

  private schemaForm: HTMLFormElement | undefined;
  private unwatchLocale: (() => void) | undefined;
  private authoredForm: AuthoredForm | undefined;

  private get form(): HTMLFormElement | undefined {
    if (this.schema) return this.schemaForm;
    this.authoredForm?.sync();
    return this.authoredForm?.element;
  }

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.syncFormOwner();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.releaseAuthoredForm();
  }

  private releaseAuthoredForm(): void {
    this.authoredForm?.disconnect();
    this.authoredForm = undefined;
  }

  private text(key: string, value: string): string {
    return localizer(this.host, 'ki-form')(key, value);
  }

  // The schema checks read the error templates through this object.
  private get errorLabels() {
    return {
      integerLabel: this.text('integerLabel', this.integerLabel),
      minLengthLabel: this.text('minLengthLabel', this.minLengthLabel),
      maxLengthLabel: this.text('maxLengthLabel', this.maxLengthLabel),
    };
  }

  @Watch('schema')
  syncFormOwner(): void {
    if (!Build.isBrowser) return;
    if (this.schema) {
      this.releaseAuthoredForm();
    } else if (this.host.isConnected && !this.authoredForm) {
      this.authoredForm = new AuthoredForm(this.host);
      const form = this.authoredForm.element;
      EventTarget.prototype.addEventListener.call(form, 'submit', this.submit);
      EventTarget.prototype.addEventListener.call(form, 'reset', this.clearFeedback);
    }
  }
  private initialValues: KiFormContent | undefined;
  private updatingValue = false;

  componentWillLoad(): void {
    this.syncValues();
  }

  componentDidLoad(): void {
    this.syncContent();
  }

  componentDidRender(): void {
    this.syncDefaultSubmitter();
  }

  @Watch('value')
  syncValues(): void {
    if (!this.updatingValue) this.initialValues = this.value;
  }

  private syncContent(data?: FormData): void {
    if (!Build.isBrowser || !this.schema || !this.schemaForm) return;
    this.updatingValue = true;
    try {
      this.value = schemaContent(this.schema, data ?? new FormData(this.schemaForm));
    } finally {
      this.updatingValue = false;
    }
  }

  /** Check every control and show the summary. Focus the first error by default. */
  @Method()
  validate(focus = true): Promise<boolean> {
    return Promise.resolve(this.validateFields(focus));
  }

  /** Snapshot of the native form's current successful controls. */
  @Method()
  getFormData(): Promise<FormData> {
    return Promise.resolve(new FormData(this.form));
  }

  private validateFields(focus: boolean, form = this.form): boolean {
    if (!form) return false;
    checkSchemaFields(form, this.schema, this.errorLabels);
    const invalid = invalidFormFields(form);
    this.errors = invalid;
    const first = invalid[0];
    if (focus && first) focusInvalidFormField(first);
    return invalid.length === 0;
  }

  private clearFeedback = (): void => {
    this.errors = [];
    this.announcement = '';
    queueMicrotask(() => {
      this.syncContent();
    });
  };

  private submit = (event: Event): void => {
    const form = this.form;
    if (!form || event.target !== form) return;
    event.preventDefault();
    event.stopPropagation();
    this.submitData(form, event instanceof SubmitEvent ? event.submitter : null);
  };

  private submitBuiltIn = (): void => {
    const form = this.form;
    if (form) this.submitData(form);
  };

  @Listen('keydown')
  implicitSubmit(event: KeyboardEvent): void {
    // When the author supplies actions, the browser owns implicit submission.
    if (event.key !== 'Enter' || !this.hasBuiltInActions) return;
    const form = this.form;
    if (form && isFieldEnter(event, form)) submitImplicitly(form, event);
  }

  private get hasBuiltInActions(): boolean {
    return this.showActions && !this.actions?.assignedElements().length;
  }

  private defaultSubmitter: HTMLButtonElement | undefined;
  private readonly syncDefaultSubmitter = (): void => {
    const form = this.form;
    if (!form || !this.hasBuiltInActions) {
      this.defaultSubmitter?.remove();
      return;
    }
    if (!this.defaultSubmitter) {
      const button = this.host.ownerDocument.createElement('button');
      button.type = 'submit';
      button.hidden = true;
      // The visible footer lives in the shadow tree. Its native submitter
      // also activates the built-in action in frames that block form submission.
      button.addEventListener('click', (event) => {
        event.preventDefault();
        this.submitBuiltIn();
      });
      this.defaultSubmitter = button;
    }
    if (this.defaultSubmitter.parentNode !== form) {
      globalThis.Element.prototype.prepend.call(form, this.defaultSubmitter);
    }
  };

  private actions: HTMLSlotElement | undefined;

  private resetBuiltIn = (): void => {
    const form = this.form;
    if (form) HTMLFormElement.prototype.reset.call(form);
  };

  private submitData(form: HTMLFormElement, submitter?: HTMLElement | null): void {
    this.announcement = '';
    if (!this.validateFields(true, form)) return;
    const formData = new FormData(form, submitter);
    this.syncContent(formData);
    const content = this.schema ? this.value : undefined;
    this.kiSubmit.emit({ formData });
    if (content) this.kiRespond.emit({ action: 'accept', content });
    this.announcement = this.text('submittedLabel', this.submittedLabel);
  }

  private respond(action: 'decline' | 'cancel'): void {
    this.errors = [];
    this.kiRespond.emit({ action });
    this.announcement =
      action === 'decline'
        ? this.text('declinedLabel', this.declinedLabel)
        : this.text('cancelledLabel', this.cancelledLabel);
  }

  @Listen('ki-change')
  onFieldChange(): void {
    this.updateFields();
  }

  private updateFields = (): void => {
    this.syncContent();
    if (this.errors.length === 0) return;
    const form = this.form;
    if (!form) return;
    checkSchemaFields(form, this.schema, this.errorLabels);
    const controls = formControls(form);
    const relevant = this.errors.filter(
      (field) => field.matches(':invalid') && Array.prototype.includes.call(controls, field),
    );
    if (relevant.length !== this.errors.length) this.errors = relevant;
  };

  private renderActions() {
    return (
      <div class="form-actions">
        <slot
          name="actions"
          onSlotchange={this.syncDefaultSubmitter}
          ref={(slot) => {
            this.actions = slot;
          }}
        >
          <ki-button variant="primary" type="button" onClick={this.submitBuiltIn}>
            {this.text('submitLabel', this.submitLabel)}
          </ki-button>
          {this.schema ? (
            [
              <ki-button
                variant="secondary"
                type="button"
                onClick={() => {
                  this.respond('decline');
                }}
              >
                {this.text('declineLabel', this.declineLabel)}
              </ki-button>,
              <ki-button
                variant="quaternary"
                type="button"
                onClick={() => {
                  this.respond('cancel');
                }}
              >
                {this.text('cancelLabel', this.cancelLabel)}
              </ki-button>,
            ]
          ) : (
            <ki-button variant="secondary" type="button" onClick={this.resetBuiltIn}>
              {this.text('resetLabel', this.resetLabel)}
            </ki-button>
          )}
        </slot>
      </div>
    );
  }

  render() {
    const fieldsClass = { 'form-fields': true, 'form-columns': this.fieldGrid };
    return (
      <div
        class="form"
        {...(this.heading ? { role: 'form', 'aria-label': this.heading } : {})}
        onInput={this.updateFields}
        onChange={this.updateFields}
      >
        {(Boolean(this.heading) || Boolean(this.message)) && (
          <div class="form-header">
            {this.heading && <h2>{this.heading}</h2>}
            {this.message && <p>{this.message}</p>}
          </div>
        )}
        <div class="form-errors">
          {this.errors.length > 0 && (
            <ki-alert tone="danger" heading={this.text('errorsLabel', this.errorsLabel)}>
              <ul>
                {this.errors.map((field) => (
                  <li>
                    <ki-button
                      variant="quaternary"
                      type="button"
                      onClick={() => {
                        focusInvalidFormField(field);
                      }}
                    >
                      {field.getAttribute('label') ??
                        field.getAttribute('aria-label') ??
                        field.getAttribute('name') ??
                        this.text('errorsLabel', this.errorsLabel)}
                    </ki-button>
                  </li>
                ))}
              </ul>
            </ki-alert>
          )}
        </div>
        {this.schema ? (
          <form
            class={fieldsClass}
            noValidate
            ref={(form) => {
              this.schemaForm = form;
            }}
            onSubmit={this.submit}
            onReset={this.clearFeedback}
          >
            {Object.entries(this.schema.properties).map(([name, field]) =>
              renderSchemaField(
                name,
                field,
                this.schema?.required?.includes(name) ?? false,
                this.initialValues && Object.hasOwn(this.initialValues, name)
                  ? this.initialValues[name]
                  : field.default,
                this.text('chooseLabel', this.chooseLabel),
              ),
            )}
          </form>
        ) : (
          <div class={fieldsClass}>
            <slot />
          </div>
        )}
        {this.showActions && this.renderActions()}
        <span class="form-status" role="status">
          {this.announcement}
        </span>
      </div>
    );
  }
}
