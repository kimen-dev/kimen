import {
  AttrDeserialize,
  Build,
  Component,
  Element,
  Listen,
  Method,
  Prop,
  Watch,
  h,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { implicitSubmitHandlers } from '../../utils/implicit-submit';
import { type KiFormSchema, checkSchemaFields, renderSchemaField } from '../ki-form/ki-form.schema';
import { AuthoredForm, isFieldEnter } from '../ki-form/ki-form.owner';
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
@Component({ tag: 'ki-wizard-step', styleUrl: 'ki-wizard-step.css', shadow: true })
export class KiWizardStep {
  @Element() private host!: HTMLElement;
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

  @AttrDeserialize('active')
  protected deserializeActive(value: string | null): boolean {
    return value !== 'false';
  }
  /** Placeholder for a schema choice menu. */
  @Prop() chooseLabel = 'Choose';
  /** Error shown when a schema integer contains a fraction. */
  @Prop() integerLabel = 'Enter a whole number.';
  /** Error for a schema answer shorter than the {limit} character minimum. */
  @Prop() minLengthLabel = 'Enter at least {limit} characters.';
  /** Error for a schema answer longer than the {limit} character maximum. */
  @Prop() maxLengthLabel = 'Enter no more than {limit} characters.';

  private schemaForm: HTMLFormElement | undefined;
  private authoredForm: AuthoredForm | undefined;
  private heading: HTMLElement | undefined;
  private firstInvalid: HTMLElement | undefined;
  private pendingFocus: boolean | undefined;
  private section: HTMLElement | undefined;
  private readonly headingId = `ki-wizard-step-heading-${String(++nextHeading)}`;

  private get form(): HTMLFormElement | undefined {
    if (this.schema) return this.schemaForm;
    this.authoredForm?.sync();
    return this.authoredForm?.element;
  }

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.syncFormOwner();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.authoredForm?.disconnect();
    this.authoredForm = undefined;
  }

  @Watch('schema')
  syncFormOwner(): void {
    if (!Build.isBrowser) return;
    if (this.schema) {
      this.disconnectedCallback();
    } else if (this.host.isConnected && !this.authoredForm) {
      this.authoredForm = new AuthoredForm(this.host);
      const form = this.authoredForm.element;
      implicitSubmitHandlers.set(form, this.submitOnEnter);
      EventTarget.prototype.addEventListener.call(form, 'submit', this.submit);
    }
  }

  private submit = (event: Event): void => {
    if (event.target !== this.form) return;
    event.preventDefault();
    event.stopPropagation();
    this.requestNext();
  };

  @Listen('keydown')
  implicitSubmit(event: KeyboardEvent): void {
    if (event.key !== 'Enter') return;
    const form = this.form;
    if (!form || !isFieldEnter(event, form)) return;
    event.preventDefault();
    this.requestNext();
  }

  private readonly submitOnEnter = (): boolean => {
    this.requestNext();
    return true;
  };

  private requestNext(): void {
    this.host.dispatchEvent(new Event('ki-wizard-step-submit', { bubbles: true, composed: true }));
  }

  /** Check the step and remember its first invalid field. */
  @Method()
  validate(): Promise<boolean> {
    const form = this.form;
    if (!form) return Promise.resolve(false);
    const text = localizer(this.host, 'ki-wizard-step');
    checkSchemaFields(form, this.schema, {
      integerLabel: text('integerLabel', this.integerLabel),
      minLengthLabel: text('minLengthLabel', this.minLengthLabel),
      maxLengthLabel: text('maxLengthLabel', this.maxLengthLabel),
    });
    this.firstInvalid = invalidFormFields(form)[0];
    return Promise.resolve(this.firstInvalid === undefined);
  }

  componentDidRender(): void {
    if (!this.active || this.pendingFocus === undefined) return;
    this.moveFocus(this.pendingFocus);
    this.pendingFocus = undefined;
  }

  /** Move focus to the heading or the first invalid field of the visible step. */
  @Method()
  focusStep(invalid = false): Promise<void> {
    if (this.active) {
      if (this.section?.hidden === false) this.moveFocus(invalid);
      else this.pendingFocus = invalid;
    }
    return Promise.resolve();
  }

  private moveFocus(invalid: boolean): void {
    if (invalid && this.firstInvalid) focusInvalidFormField(this.firstInvalid);
    else this.heading?.focus();
  }

  /** Get the step's current native form entries. */
  @Method()
  getFormData(): Promise<FormData> {
    return Promise.resolve(new FormData(this.form));
  }

  render() {
    const text = localizer(this.host, 'ki-wizard-step');
    return (
      <section
        hidden={!this.active}
        aria-labelledby={this.headingId}
        class="wizard-step"
        ref={(section) => {
          this.section = section;
        }}
      >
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
        {this.schema ? (
          <form
            class="wizard-step-fields"
            noValidate
            ref={(form) => {
              this.schemaForm = form;
              if (form) implicitSubmitHandlers.set(form, this.submitOnEnter);
            }}
            onSubmit={this.submit}
          >
            {Object.entries(this.schema.properties).map(([name, field]) =>
              renderSchemaField(
                name,
                field,
                this.schema?.required?.includes(name) ?? false,
                field.default,
                text('chooseLabel', this.chooseLabel),
              ),
            )}
          </form>
        ) : (
          <div class="wizard-step-fields">
            <slot />
          </div>
        )}
      </section>
    );
  }
}
