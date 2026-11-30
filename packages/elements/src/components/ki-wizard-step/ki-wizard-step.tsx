import { Component, Method, Prop, h } from '@stencil/core';
import {
  type KiFormSchema,
  checkSchemaIntegers,
  renderSchemaField,
} from '../ki-form/ki-form.schema';
import { focusInvalidFormField, invalidFormFields } from '../ki-form/ki-form.validation';

let nextHeading = 0;

/**
 * A named form step for a wizard.
 *
 * @whenToUse Place directly inside ki-wizard. Supply a label and either fields or a schema.
 * @whenNotToUse Use ki-form for a standalone form.
 * @slot - Authored fields in this step.
 * @cssprop --ki-wizard-step-gap - Space between the heading, help, and fields.
 */
// A scoped tree keeps slotted fields in the same native form as the step.
@Component({ tag: 'ki-wizard-step', styleUrl: 'ki-wizard-step.css', scoped: true })
export class KiWizardStep {
  /** Stable identifier used by ki-wizard.current. An HTML id is also accepted. */
  @Prop({ reflect: true }) stepId?: string;
  /** Step label and region heading.
   * @catalogRequired
   */
  @Prop({ reflect: true }) label!: string;
  /** Supporting text below the heading. */
  @Prop() description?: string;
  /** Optional schema to use in place of authored fields. */
  @Prop({ attribute: null }) schema?: KiFormSchema;
  /** Visibility managed by the owning wizard. */
  @Prop() active = true;
  /** Placeholder for a schema choice menu. */
  @Prop() chooseLabel = 'Choose';
  /** Error shown when a schema integer contains a fraction. */
  @Prop() integerLabel = 'Enter a whole number.';

  private form: HTMLFormElement | undefined;
  private heading: HTMLElement | undefined;
  private firstInvalid: HTMLElement | undefined;
  private readonly headingId = `ki-wizard-step-heading-${String(++nextHeading)}`;

  /** Check the step and remember its first invalid field. */
  @Method()
  validate(): Promise<boolean> {
    if (!this.form) return Promise.resolve(false);
    checkSchemaIntegers(this.form, this.schema, this.integerLabel);
    this.firstInvalid = invalidFormFields(this.form)[0];
    return Promise.resolve(this.firstInvalid === undefined);
  }

  /** Move focus to the heading or the first invalid field. */
  @Method()
  focusStep(invalid = false): Promise<void> {
    if (invalid && this.firstInvalid) focusInvalidFormField(this.firstInvalid);
    else this.heading?.focus();
    return Promise.resolve();
  }

  /** Get the step's current native form entries. */
  @Method()
  getFormData(): Promise<FormData> {
    return Promise.resolve(this.form ? new FormData(this.form) : new FormData());
  }

  render() {
    return (
      <section hidden={!this.active} aria-labelledby={this.headingId} class="wizard-step">
        <h2
          id={this.headingId}
          tabIndex={-1}
          ref={(heading) => {
            this.heading = heading;
          }}
        >
          {this.label}
        </h2>
        {this.description && <p>{this.description}</p>}
        <form
          class="wizard-step-fields"
          noValidate
          ref={(form) => {
            this.form = form;
          }}
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          {this.schema ? (
            Object.entries(this.schema.properties).map(([name, field]) =>
              renderSchemaField(
                name,
                field,
                this.schema?.required?.includes(name) ?? false,
                field.default,
                this.chooseLabel,
              ),
            )
          ) : (
            <slot />
          )}
        </form>
      </section>
    );
  }
}
