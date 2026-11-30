import {
  Component,
  Event,
  type EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  type KiFormContent,
  type KiFormSchema,
  checkSchemaIntegers,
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
// The native form and consumer controls share a tree so native ownership and reset work.
@Component({ tag: 'ki-form', styleUrl: 'ki-form.css', scoped: true })
export class KiForm {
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

  private form: HTMLFormElement | undefined;
  private initialValues: KiFormContent | undefined;
  private updatingValue = false;

  componentWillLoad(): void {
    this.syncValues();
  }

  componentDidLoad(): void {
    this.syncContent();
  }

  @Watch('value')
  syncValues(): void {
    if (!this.updatingValue) this.initialValues = this.value;
  }

  private syncContent(data = this.form && new FormData(this.form)): void {
    if (!this.schema || !data) return;
    this.updatingValue = true;
    try {
      this.value = schemaContent(this.schema, data);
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
    return Promise.resolve(this.form ? new FormData(this.form) : new FormData());
  }

  private validateFields(focus: boolean): boolean {
    const form = this.form;
    if (!form) return false;
    checkSchemaIntegers(form, this.schema, this.integerLabel);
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
    if (!this.form || event.target !== this.form) return;
    event.preventDefault();
    event.stopPropagation();
    this.announcement = '';
    if (!this.validateFields(true)) return;
    const formData = new FormData(this.form, event instanceof SubmitEvent ? event.submitter : null);
    this.syncContent(formData);
    const content = this.schema ? this.value : undefined;
    this.kiSubmit.emit({ formData });
    if (content) this.kiRespond.emit({ action: 'accept', content });
    this.announcement = this.submittedLabel;
  };

  private respond(action: 'decline' | 'cancel'): void {
    this.errors = [];
    this.kiRespond.emit({ action });
    this.announcement = action === 'decline' ? this.declinedLabel : this.cancelledLabel;
  }

  @Listen('ki-change')
  onFieldChange(): void {
    this.updateFields();
  }

  private updateFields = (): void => {
    this.syncContent();
    const relevant = this.errors.filter(
      (field) => this.form?.contains(field) && field.matches(':invalid'),
    );
    if (relevant.length !== this.errors.length) this.errors = relevant;
  };

  private renderActions() {
    return (
      <div class="form-actions">
        <slot name="actions">
          <ki-button variant="primary" type="submit">
            {this.submitLabel}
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
                {this.declineLabel}
              </ki-button>,
              <ki-button
                variant="quaternary"
                type="button"
                onClick={() => {
                  this.respond('cancel');
                }}
              >
                {this.cancelLabel}
              </ki-button>,
            ]
          ) : (
            <ki-button variant="secondary" type="reset">
              {this.resetLabel}
            </ki-button>
          )}
        </slot>
      </div>
    );
  }

  render() {
    return (
      <form
        class="form"
        noValidate
        aria-label={this.heading}
        ref={(form) => {
          this.form = form;
        }}
        onSubmit={this.submit}
        onReset={this.clearFeedback}
        onInput={this.updateFields}
        onChange={this.updateFields}
      >
        {(Boolean(this.heading) || Boolean(this.message)) && (
          <header class="form-header">
            {this.heading && <h2>{this.heading}</h2>}
            {this.message && <p>{this.message}</p>}
          </header>
        )}
        <div role="alert">
          {this.errors.length > 0 && (
            <ki-alert tone="danger" heading={this.errorsLabel}>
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
                        this.errorsLabel}
                    </ki-button>
                  </li>
                ))}
              </ul>
            </ki-alert>
          )}
        </div>
        <div class={{ 'form-fields': true, 'form-columns': this.fieldGrid }}>
          {this.schema ? (
            Object.entries(this.schema.properties).map(([name, field]) =>
              renderSchemaField(
                name,
                field,
                this.schema?.required?.includes(name) ?? false,
                this.initialValues && Object.hasOwn(this.initialValues, name)
                  ? this.initialValues[name]
                  : field.default,
                this.chooseLabel,
              ),
            )
          ) : (
            <slot />
          )}
        </div>
        {this.showActions && this.renderActions()}
        <span class="form-status" role="status">
          {this.announcement}
        </span>
      </form>
    );
  }
}
