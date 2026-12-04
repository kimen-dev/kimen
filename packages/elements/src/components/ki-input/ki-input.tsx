import {
  AttachInternals,
  Build,
  Component,
  Element,
  Listen,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  applyFieldLengthLimit,
  CountedFieldMessage,
  countedFieldDescription,
} from '../../utils/counted-field-message';
import { fieldCountAnnouncement, normalizeLengthLimit } from '../../utils/field-count';
import { fieldInvalid, fieldText, fieldValidationMessage } from '../../utils/field-message';
import { implicitSubmitHandlers } from '../../utils/implicit-submit';
import { LabelHint } from '../../utils/label-hint';
import { normalizeKiButtonType } from '../ki-button/ki-button.form';
import { normalizeKiInputType } from './ki-input.form';

// Keep the description integration independent of the label's registration.
const aiLabelTag = ['ki', 'ai', 'label'].join('-');
const aiSuggestionId = 'ai-suggestion';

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

// HTML lists these input states as blockers even if the field is disabled or readonly.
const blockingInputTypes = new Set([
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

function hasMultipleBlockingFields(form: HTMLFormElement): boolean {
  let blockers = 0;
  for (const field of ownedControls(form)) {
    if (
      field.localName === 'ki-input' ||
      (field instanceof HTMLInputElement && blockingInputTypes.has(field.type))
    ) {
      if (++blockers === 2) return true;
    }
  }
  return false;
}

export type KiInputSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type KiInputType = 'text' | 'email' | 'password' | 'url' | 'tel' | 'search';

/**
 * A token-styled single-line text field with native input semantics.
 *
 * Like a native field, it answers `checkValidity()`, `reportValidity()`,
 * `setCustomValidity(message)`, `validity`, `validationMessage` and
 * `willValidate` synchronously on a defined custom element.
 *
 * @whenToUse collect one line of free text from a person, always with a
 * visible `label`; choose the `type` and `autocomplete` that match the entry
 * purpose.
 * @whenNotToUse multiline text, predefined choices, boolean state, numeric
 * stepper entry, or placeholder-only labeling.
 *
 * @slot start - Leading icon or text affix inside the field. Follows writing direction.
 * @slot end - Trailing icon or text affix inside the field. Follows writing direction.
 * A directly slotted AI label also describes the field as suggested by AI.
 * @slot action - One small submit action inside the field after the end adornment.
 * Use for one-field forms such as search or subscribe. Place a named
 * `ki-button size="sm" type="submit"` here, or wire a labeled
 * `ki-icon-button size="sm"` to request form submission. The action has its own tab
 * stop. Use the end slot for clear or reveal controls.
 * @part count - Current character count and maximum at the end of the field message row.
 * @part error - Error line shown in place of the help text while the field is invalid
 * after the person answered or submitted; a polite live region, starting with a
 * decorative error symbol.
 * @part field - Enclosure wrapper for background, border, radius and focus ring.
 * @part help - Help line under the field, read as the field's description.
 * @part input - Internal native input that owns entry text, caret and selection.
 * @part label - Native label that provides the accessible name.
 * @part label-hint - The `label-hint` text after the label text, inside the label and
 * part of the accessible name; rendered only while a hint is set.
 * @event change - Re-dispatched by the host as a composed event when the native
 * input commits an edit, for example on blur. The value is current when listeners
 * run. For live edits, listen to the browser's composed `input` event.
 */
@Component({
  tag: 'ki-input',
  styleUrls: [
    '../../utils/field-message.css',
    '../../utils/label-hint.css',
    'ki-input.css',
    '../../utils/field-appearance.css',
    '../../utils/field-count.css',
  ],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiInput {
  // IDs are scoped per shadow root; a static id is unambiguous (review round 1).
  private readonly inputId = 'input';
  private input: HTMLInputElement | undefined;

  @Element() private readonly host!: HTMLKiInputElement;
  @AttachInternals() private readonly internals!: ElementInternals;

  @State() private formDisabled = false;
  @State() private hasAiLabel = false;
  // Mirrors the `user-invalid` custom state, which a render cannot observe.
  @State() private userInvalid = false;
  // The validation message last handed to ElementInternals (D4).
  @State() private message = '';
  @State() private countAnnouncement = '';

  /**
   * Entry kind with native single-line input semantics. Unknown runtime
   * values fall back to `text`; `number` is not a v1 input kind.
   * When NOT to use: use future numeric controls for locale-aware number entry.
   *
   * @default 'text'
   */
  @Prop({ reflect: true }) type: KiInputType = 'text';

  /**
   * Token-backed field size (`--ki-input-{size}-*` tokens): the field box is
   * 24, 32, 40, 48 or 56px tall in onmars, with its padding, radius, text and
   * icon box; the label and help text follow in three steps. An unrecognized
   * value matches no style rule and keeps the medium metrics.
   * When to use: match the size of the buttons and fields around it.
   * When NOT to use: do not pick a smaller size to fit a dense region or a
   * larger one for touch; declare `data-ki-density` on the region instead,
   * which composes with every size.
   *
   * @default 'md'
   */
  @Prop({ reflect: true }) size: KiInputSize = 'md';

  /**
   * Field appearance. `default` uses the current theme, `outlined` draws a
   * full border, and `filled` uses a tinted surface with a theme-defined
   * shape. Material 3 draws a bottom indicator. The label stays above.
   * When to use: choose an outlined or tinted field within a theme.
   *
   * @default 'default'
   */
  @Prop({ reflect: true }) appearance?: 'default' | 'outlined' | 'filled' = 'default';

  /**
   * Native maximum length in UTF-16 code units. The input prevents user entry
   * past this limit.
   * When to use: cap the number of characters people can enter.
   *
   * @minimum 0
   * @maximum 2147483647
   */
  @Prop({ reflect: true }) maxlength?: number;

  /**
   * Native minimum length in UTF-16 code units for a nonempty user edit.
   * When to use: require a minimum number of characters in an answer.
   *
   * @minimum 0
   * @maximum 2147483647
   */
  @Prop({ reflect: true }) minlength?: number;

  /**
   * Shows the current count and maximum next to the help or error text and
   * announces reaching or exceeding the limit. Requires `maxlength`.
   * When to use: give people feedback while writing to a limit.
   *
   * @default false
   */
  @Prop({ reflect: true }) showCount?: boolean = false;

  /**
   * Mandatory label that provides the field's accessible name, even when
   * `label-hidden` is set.
   * When NOT to use: never use `placeholder` as a label substitute.
   */
  @Prop({ reflect: true }) label!: string;

  /**
   * Hides the label visually while keeping it as the field's accessible name.
   * When to use: the layout already identifies the field, such as a table filter.
   *
   * @default false
   */
  @Prop({ reflect: true }) labelHidden = false;

  /**
   * Short text shown after the label and read with it as part of the field's
   * name, so people know before submitting whether to answer: "(optional)" on
   * the few optional fields of a mostly required form, or "(required)" the
   * other way round, in the page's own language. It changes no validation;
   * set `required` for that, and keep the two consistent.
   * When NOT to use: do not put instructions or formats in it (use
   * `help-text`), errors (use `error-text`), or a repeat of the label.
   */
  @Prop({ reflect: true }) labelHint?: string;

  /**
   * Hint shown when the field is empty.
   * When NOT to use: do not use placeholder as the accessible name.
   */
  @Prop({ reflect: true }) placeholder?: string;

  /**
   * Live text value. The attribute declares the initial default; the property
   * is the current value and programmatic assignments are silent.
   * Deviation from native (deliberate, research D2): assigning the ATTRIBUTE
   * programmatically also replaces the displayed value, silently — native
   * inputs would keep the user's dirty value. Form reset restores the
   * attribute's current value.
   * Listen to the native composed `input` event for live edits and the host's
   * composed `change` event for commits. To simulate typing on the inner input
   * in a test, dispatch `input` with `bubbles: true` and `composed: true`.
   *
   * @default ''
   */
  @Prop({ mutable: true }) value = '';

  /**
   * Form-data key for the submitted value.
   * When NOT to use: omit when the field must not contribute named form data.
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * Marks the field as required for native constraint validation.
   * When NOT to use: do not use required on optional fields.
   *
   * @default false
   */
  @Prop({ reflect: true }) required = false;

  /**
   * Makes the value focusable and selectable while rejecting edits.
   * When NOT to use: use `disabled` when the value must be unavailable and
   * excluded from forms.
   *
   * @default false
   */
  @Prop({ reflect: true }) readonly = false;

  /**
   * Prevents editing, removes the field from keyboard reach and exposes the
   * unavailable state through the internal native input.
   * When NOT to use: do not use disabled for readonly reference values.
   *
   * @default false
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Native autocomplete detail token forwarded to the internal input.
   * When NOT to use: omit when no autofill entry purpose is known.
   */
  @Prop({ reflect: true }) autocomplete?: string;

  /**
   * One line of help under the field, read with it as its description: the
   * format expected, or why the answer is asked. While an error shows, the
   * error takes its place.
   * When NOT to use: do not repeat the label, and do not use it for error
   * messages; use `error-text`.
   */
  @Prop({ reflect: true }) helpText?: string;

  /**
   * Localized provenance description read alongside help or an error when
   * the end slot contains an AI label. Use this to translate the description.
   * @default 'Suggested by AI'
   */
  @Prop() aiSuggestionText = 'Suggested by AI';

  /**
   * Message shown in place of the help text once the person's answer fails a
   * constraint (`required`, `type` or a length limit), and the field's `validationMessage`. Say
   * how to fix the answer ("Enter an email address like name@example.com").
   * Without it the browser's own message shows, in the browser's language. An
   * error set with `custom-error` or `setCustomValidity` outranks it.
   * When NOT to use: do not use it for server-side or cross-field errors; set
   * `custom-error` or call `setCustomValidity` for those.
   */
  @Prop({ reflect: true }) errorText?: string;

  /**
   * An error of the application's own, such as a server-side or cross-field
   * verdict on the submitted answer ("Already registered"). While it holds
   * text the field is invalid, blocks its form, shows the text in place of
   * the help text at once and is announced as invalid. It stops counting at
   * the person's next change of the answer, or when the form is reset, so it
   * never blocks the corrected answer. It outranks `error-text` and an error
   * set with `setCustomValidity`.
   * When to use: report a verdict from a declarative spec, a live update or a
   * framework binding. Remove it when a new attempt starts.
   * When NOT to use: do not use it for `required` or other constraints the
   * field enforces itself; `error-text` words those. Setting the same text
   * again while the prop still holds it shows nothing: remove it first, then
   * set it again.
   */
  @Prop({ reflect: true }) customError?: string;

  // The application's own error (setCustomValidity); '' when none. It is
  // reapplied on every validity sync, so the control's own revalidation never
  // drops it.
  private customValidity = '';

  // Whether the person's change or a form reset withdrew `custom-error`.
  private customErrorWithdrawn = false;

  /**
   * Validity of the control, as on a native form control: which constraint
   * fails, if any, including an error set with `setCustomValidity`.
   * When NOT to use: do not read it to style the control; the control shows
   * its own invalid state after a blocked submission.
   */
  get validity(): ValidityState {
    return this.internals.validity;
  }

  /**
   * Validation message for the current validity state: the `custom-error`,
   * else the error set with `setCustomValidity`, else `error-text`, else the
   * browser's. Empty when the control is valid.
   * When NOT to use: do not parse or localize the browser's message in
   * application code.
   */
  get validationMessage(): string {
    return this.internals.validationMessage;
  }

  /**
   * Whether the control takes part in constraint validation: false while it
   * is disabled, directly or through a fieldset.
   * When NOT to use: do not use it to test whether the control is disabled;
   * read `disabled` for that.
   */
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  /**
   * Answers at once whether the control satisfies its constraints, firing
   * `invalid` when it does not, exactly as a native field does.
   * When NOT to use: use `reportValidity()` instead when the user should see
   * the problem.
   */
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  /**
   * Like `checkValidity()`, and when the control is invalid the browser shows
   * its message and moves focus to the control.
   * When NOT to use: do not call it on every keystroke; it interrupts the user.
   */
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  /**
   * Sets an error of the application's own, such as a server-side or
   * cross-field rule. While `message` is not empty the control is invalid,
   * blocks its form and reports that message, and it keeps doing so through
   * the user's edits until `setCustomValidity('')` clears it.
   * When NOT to use: do not use it for `required` or other constraints the
   * control already enforces.
   */
  setCustomValidity(message: string): void {
    this.customValidity = message;
    this.syncValidity();
  }

  componentDidLoad(): void {
    this.syncFormValue();
    this.syncValidity();
  }

  @Watch('value')
  protected valueChanged(value = this.value, previous = value): void {
    if (this.announcementFor(previous, value) !== undefined) {
      this.countAnnouncement = '';
    }
    if (this.input && this.input.value !== this.value) {
      this.input.value = this.value;
    }
    this.syncFormValue();
    this.syncValidity();
  }

  @Watch('showCount')
  @Watch('maxlength')
  protected countSettingsChanged(): void {
    this.countAnnouncement = '';
  }

  @Watch('errorText')
  protected errorTextChanged(): void {
    this.syncValidity();
  }

  @Watch('customError')
  protected customErrorChanged(): void {
    this.customErrorWithdrawn = false;
    this.syncValidity();
  }

  @Watch('maxlength')
  @Watch('minlength')
  @Watch('type')
  @Watch('required')
  @Watch('readonly')
  @Watch('disabled')
  protected validityAffectingPropChanged(): void {
    this.syncFormValue();
    // Mirror the constraint onto the internal input NOW rather than waiting for
    // the next render, so `el.required = true; form.requestSubmit()` in one task
    // blocks the empty field exactly as a native input would (codex review).
    this.applyInputConstraints();
    this.syncValidity();
  }

  formResetCallback(): void {
    this.customErrorWithdrawn = true;
    this.value = this.host.getAttribute('value') ?? '';
    this.clearUserInvalid();
    this.syncFormValue();
    this.applyInputConstraints();
    this.syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncFormValue();
    this.applyInputConstraints();
    this.syncValidity();
  }

  private readonly handleInput = (event: Event): void => {
    const value = (event.target as HTMLInputElement).value;
    const announcement = this.announcementFor(this.value, value);
    this.customErrorWithdrawn = true;
    this.value = value;
    if (announcement !== undefined) {
      this.countAnnouncement = announcement;
    }
    if (this.input?.validity.valid) {
      this.clearUserInvalid();
    }
  };

  private readonly handleChange = (): void => {
    if (this.input && !this.input.validity.valid) {
      this.setUserInvalid();
    }
    this.host.dispatchEvent(
      new Event('change', {
        bubbles: true,
        composed: true,
      }),
    );
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.key !== 'Enter' ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.isComposing
    ) {
      return;
    }
    const form = this.internals.form;
    if (!form) {
      return;
    }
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
  };

  @Listen('invalid')
  protected handleInvalid(): void {
    this.setUserInvalid();
  }

  private get effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private syncFormValue(): void {
    this.internals.setFormValue(this.effectiveDisabled ? null : this.value);
  }

  private syncValidity(): void {
    if (!Build.isBrowser) return;
    const customError = this.customErrorWithdrawn ? '' : fieldText(this.customError);
    const applicationError = customError || this.customValidity;
    this.input?.setCustomValidity(applicationError);
    if (!this.input || this.effectiveDisabled) {
      // Disabled controls are barred from constraint validation; drop any
      // lingering user-invalid affordance so a now-inert field is not styled
      // invalid (codex review).
      this.internals.setValidity({});
      this.message = '';
      this.clearUserInvalid();
      return;
    }

    if (this.input.validity.valid) {
      this.internals.setValidity({});
      this.message = '';
      this.clearUserInvalid();
      return;
    }

    this.internals.setValidity(
      this.input.validity,
      fieldValidationMessage(applicationError, this.errorText, this.input.validationMessage),
      this.input,
    );
    this.message = this.internals.validationMessage;
    // A custom error shows at once, without a commit or a submission (D2).
    if (customError !== '') {
      this.setUserInvalid();
    }
  }

  // Imperatively mirror validity-affecting props onto the internal input so its
  // ValidityState is fresh before the next render commit — a same-task
  // constraint change + submit must see the new state (codex review).
  private applyInputConstraints(): void {
    if (!this.input) {
      return;
    }
    this.input.type = normalizeKiInputType(this.type);
    this.input.required = this.required;
    this.input.readOnly = this.readonly;
    this.input.disabled = this.effectiveDisabled;
    applyFieldLengthLimit(this.input, 'maxlength', this.maxlength);
    applyFieldLengthLimit(this.input, 'minlength', this.minlength);
  }

  private setUserInvalid(): void {
    this.internals.states.add('user-invalid');
    this.userInvalid = true;
  }

  private clearUserInvalid(): void {
    this.internals.states.delete('user-invalid');
    this.userInvalid = false;
  }

  private get countLimit(): number | undefined {
    return this.showCount ? normalizeLengthLimit(this.maxlength) : undefined;
  }

  private lengthOf(value: string | null | undefined): number {
    const singleLine = (value ?? '').replace(/[\r\n]/gu, '');
    const trimsSpaces = this.type === 'email' || this.type === 'url';
    return (trimsSpaces ? singleLine.replace(/^[\t\f ]+|[\t\f ]+$/gu, '') : singleLine).length;
  }

  private announcementFor(previous: string, value: string): string | undefined {
    return fieldCountAnnouncement(this.lengthOf(previous), this.lengthOf(value), this.countLimit);
  }

  private syncAiLabels = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    this.hasAiLabel = slot.assignedElements().some((element) => element.localName === aiLabelTag);
  };

  render() {
    const minimum = normalizeLengthLimit(this.minlength);
    const type = normalizeKiInputType(this.type);
    const maximum = normalizeLengthLimit(this.maxlength);
    let error = this.userInvalid ? this.message : '';
    if (!Build.isBrowser && !this.effectiveDisabled) error = fieldText(this.customError);
    const messages = { help: fieldText(this.helpText), error };

    const suggestion = this.hasAiLabel ? fieldText(this.aiSuggestionText) : '';
    const messageId = countedFieldDescription(messages, this.countLimit);
    const description = [messageId, suggestion && aiSuggestionId].filter(Boolean).join(' ');

    return (
      <div class="root">
        {/* Review round 1 (Critical-1): the label is a SIBLING of the field so
            slotted adornments never join the control's accessible name
            (research D1 anatomy); for/id keeps click-to-focus. */}
        <label
          part="label"
          htmlFor={this.inputId}
          {...(this.labelHidden && { class: 'visually-hidden' })}
        >
          {this.label}
          <LabelHint hint={fieldText(this.labelHint)} />
        </label>
        <div part="field">
          <slot name="start" />
          <input
            ref={(el) => {
              this.input = el;
            }}
            id={this.inputId}
            part="input"
            type={type}
            value={this.value}
            {...(maximum === undefined ? {} : { maxlength: maximum })}
            {...(minimum === undefined ? {} : { minlength: minimum })}
            required={this.required}
            readOnly={this.readonly}
            disabled={this.effectiveDisabled}
            aria-describedby={description || undefined}
            aria-invalid={fieldInvalid(messages)}
            {...(this.name !== undefined ? { name: this.name } : {})}
            {...(this.placeholder !== undefined ? { placeholder: this.placeholder } : {})}
            {...(this.autocomplete !== undefined ? { autocomplete: this.autocomplete } : {})}
            onInput={this.handleInput}
            onChange={this.handleChange}
            onKeyDown={this.handleKeyDown}
          />
          <slot name="end" onSlotchange={this.syncAiLabels} />
          <slot name="action" />
        </div>
        <CountedFieldMessage
          {...messages}
          length={this.lengthOf(this.value)}
          limit={this.countLimit}
          announcement={this.countAnnouncement}
        />
        {suggestion ? (
          <span id={aiSuggestionId} hidden>
            {suggestion}
          </span>
        ) : null}
      </div>
    );
  }
}
