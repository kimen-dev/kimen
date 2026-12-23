import {
  Build,
  AttachInternals,
  Component,
  Element,
  Event,
  type EventEmitter,
  Listen,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';

import { dispatchFormChange } from '../../utils/native-form-events';
import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import {
  FieldMessage,
  fieldDescribedBy,
  fieldInvalid,
  fieldText,
  fieldValidationMessage,
} from '../../utils/field-message';
import { submitImplicitly } from '../../utils/implicit-submit';
import { normalizeCode, normalizeCodeInputLength } from './ki-code-input.value';

export type KiCodeInputType = 'numeric' | 'alphanumeric';

export interface KiCodeInputDetail {
  value: string;
}

/**
 * A form-associated verification field with one native text input and a visual box per character.
 *
 * @whenToUse Collect a one-time code of four to eight characters for sign-in or verification.
 * @whenNotToUse Use ki-input for passwords, long codes or free text.
 * @part label - Visible label supplying the native input's accessible name.
 * @part field - Enclosure of the native input and its visual boxes.
 * @part input - Single native text input, responsible for editing and autofill.
 * @event input - Native input after a live edit to the code.
 * @event change - Composed change when the user commits an edited code.
 * @part cell - Decorative box for one code character.
 * @part help - Delivery and validity instructions read with the field.
 * @part error - Polite validation message that replaces the instructions.
 */
// The label and native input share their own shadow root. ElementInternals
// associates the host with the enclosing form.
@Component({
  tag: 'ki-code-input',
  styleUrls: ['../../utils/field-message.css', 'ki-code-input.css'],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiCodeInput {
  @Element() private readonly host!: HTMLKiCodeInputElement;
  @AttachInternals() private readonly internals!: ElementInternals;

  @State() private formDisabled = false;
  @State() private shownError = '';
  @State() private selectionStart = 0;
  @State() private selectionEnd = 0;

  private input: HTMLInputElement | undefined;
  private composing = false;
  private committedCode = '';
  private applyingUserCode = false;
  private userInvalid = false;
  private customValidity = '';
  // Whether the person's edit or a form reset withdrew `custom-error`.
  private customErrorWithdrawn = false;

  /** Visible accessible name. Supply a label in the language of the form. */
  @Prop({ reflect: true }) label!: string;

  /** Instructions saying where the code was sent and how long it is valid. */
  @Prop({ reflect: true }) helpText?: string;

  /** Message for a failing code constraint. Omit to use the browser's message. A `custom-error` outranks it. */
  @Prop({ reflect: true }) errorText?: string;

  /**
   * An error of the application's own, such as a server-side verdict on the
   * submitted code ("This code has expired"). While it holds text the field
   * is invalid, blocks its form, shows the text in place of the help text at
   * once and is announced as invalid. It stops counting at the person's next
   * edit of the code, or when the form is reset, so it never blocks the
   * corrected answer. It outranks `error-text` and an error set with
   * `setCustomValidity`.
   * When to use: report a verdict from a declarative spec, a live update or a
   * framework binding. Remove it when a new attempt starts.
   * When NOT to use: do not use it for an incomplete code, which the field
   * reports itself; `error-text` words that. Setting the same text again
   * while the prop still holds it shows nothing: remove it first, then set it
   * again.
   */
  @Prop({ reflect: true }) customError?: string;

  /** Key for the single value submitted to the enclosing form. */
  @Prop({ reflect: true }) name?: string;

  /** Require a complete code before submitting. An optional field may be empty. */
  @Prop({ reflect: true }) required = false;

  /** Disable editing, sequential focus and form participation. */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Number of cells and maximum code length. Unsupported lengths fall back to six.
   * @minimum 4
   * @maximum 8
   */
  @Prop({ reflect: true }) length = 6;

  /** Allowed characters and keyboard hint. Alphanumeric mode preserves ASCII letter case. */
  @Prop({ reflect: true }) type: KiCodeInputType = 'numeric';

  /** Medium or small cells. The form region's density adjusts both sizes. */
  @Prop({ reflect: true }) size: 'sm' | 'md' = 'md';

  /**
   * The current code, including leading zeros. Use the attribute to declare
   * the reset value. Programmatic assignments are normalized and silent.
   */
  @Prop({ mutable: true }) value = '';

  /** Emitted when a user edit changes the code. */
  @Event({ eventName: 'ki-input', bubbles: true, composed: true, cancelable: false })
  kiInput!: EventEmitter<KiCodeInputDetail>;

  /** Emitted after the input event when the edited code fills all the cells. */
  @Event({ eventName: 'ki-complete', bubbles: true, composed: true, cancelable: false })
  kiComplete!: EventEmitter<KiCodeInputDetail>;

  /** Native validity flags, available on the custom-elements build. */
  get validity(): ValidityState {
    this.acceptInput();
    return this.internals.validity;
  }

  /** The active validation message, available on the custom-elements build. */
  get validationMessage(): string {
    this.acceptInput();
    return this.internals.validationMessage;
  }

  /** Whether this field participates in constraint validation on the custom-elements build. */
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  /** Check validity and dispatch an invalid event when appropriate on the custom-elements build. */
  checkValidity(): boolean {
    this.acceptInput();
    return this.internals.checkValidity();
  }

  /** Report validity and focus an invalid field on the custom-elements build. */
  reportValidity(): boolean {
    this.acceptInput();
    return this.internals.reportValidity();
  }

  /** Set or clear an application error on the custom-elements build. */
  setCustomValidity(message: string): void {
    this.acceptInput();
    this.customValidity = message;
    this.syncValidity();
  }

  componentWillLoad(): void {
    this.value = normalizeCode(this.value, this.type, this.codeLength);
  }

  componentDidLoad(): void {
    this.syncValue();
  }

  @Watch('value')
  protected syncValue(): void {
    const code = normalizeCode(this.value, this.type, this.codeLength);
    if (this.value !== code) {
      this.value = code;
      return;
    }
    if (!this.applyingUserCode) this.committedCode = code;
    // An accepted native edit keeps its existing value and undo history.
    if (this.input && this.input.value !== code) {
      this.input.value = code;
    }
    this.syncSelection();
    this.syncFormState();
  }

  @Watch('type')
  @Watch('length')
  @Watch('required')
  @Watch('disabled')
  protected syncConstraints(): void {
    if (this.input) {
      this.input.maxLength = this.codeLength;
      this.input.pattern = this.codePattern;
      this.input.required = this.required;
      this.input.disabled = this.effectiveDisabled;
    }
    this.syncValue();
  }

  @Watch('customError')
  protected customErrorChanged(): void {
    this.customErrorWithdrawn = false;
    this.syncValidity();
  }

  @Watch('errorText')
  protected syncValidity(): void {
    if (!Build.isBrowser) return;
    const input = this.input;
    if (!input || this.effectiveDisabled) {
      this.internals.setValidity({});
      this.clearError();
      return;
    }

    const customError = this.customErrorWithdrawn ? '' : fieldText(this.customError);
    const applicationError = customError || this.customValidity;
    input.setCustomValidity(applicationError);
    // The committed code already satisfies the character constraint. Determine
    // completeness from that snapshot and use the browser's messages on errors.
    const complete = this.value.length === this.codeLength;
    if (applicationError === '' && (complete || (!this.required && this.value === ''))) {
      this.internals.setValidity({});
      this.clearError();
      return;
    }

    const message = fieldValidationMessage(
      applicationError,
      this.errorText,
      input.validationMessage,
    );
    this.internals.setValidity(input.validity, message, input);
    // A custom error shows at once, without a commit or a submission (D2).
    if (customError !== '') {
      this.userInvalid = true;
    }
    this.shownError = this.userInvalid ? message : '';
  }

  formResetCallback(): void {
    this.customErrorWithdrawn = true;
    this.clearError();
    this.value = this.host.getAttribute('value') ?? '';
    this.syncValue();
    this.committedCode = this.value;
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncConstraints();
  }

  formStateRestoreCallback(
    state: string | File | FormData | null,
    mode: 'restore' | 'autocomplete',
  ): void {
    if (typeof state !== 'string') return;
    if (mode === 'autocomplete') {
      this.applyUserCode(normalizeCode(state, this.type, this.codeLength));
    } else {
      this.value = state;
    }
  }

  @Listen('invalid')
  protected handleInvalid(): void {
    this.acceptInput();
    if (this.effectiveDisabled || this.internals.validity.valid) return;
    this.userInvalid = true;
    this.shownError = this.internals.validationMessage;
  }

  @Listen('beforeinput')
  protected handleBeforeInput(event: InputEvent): void {
    const character = event.data;
    if (
      event.inputType === 'insertText' &&
      !this.composing &&
      character?.length === 1 &&
      normalizeCode(character, this.type, this.codeLength) === ''
    ) {
      event.preventDefault();
    }
  }

  private get codeLength(): number {
    return normalizeCodeInputLength(this.length);
  }

  private get codePattern(): string {
    const characters = this.type === 'alphanumeric' ? '[A-Za-z0-9]' : '[0-9]';
    return `${characters}{${String(this.codeLength)}}`;
  }

  private get effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private clearError(): void {
    this.userInvalid = false;
    this.shownError = '';
  }

  private readonly bindInput = (input: HTMLInputElement | undefined): void => {
    this.input = input;
    // Preserve the content attribute even when the IDL getter normalizes it.
    input?.setAttribute('autocomplete', 'one-time-code');
  };

  private readonly syncSelection = (): void => {
    this.selectionStart = this.input?.selectionStart ?? 0;
    this.selectionEnd = this.input?.selectionEnd ?? 0;
  };

  private syncFormState(): void {
    this.internals.setFormValue(this.effectiveDisabled ? null : this.value);
    this.syncValidity();
  }

  private applyUserCode(code: string): void {
    if (this.effectiveDisabled) return;
    if (code === this.value) {
      this.syncFormState();
      return;
    }
    this.customErrorWithdrawn = true;
    this.applyingUserCode = true;
    this.value = code;
    this.applyingUserCode = false;
    const complete = code.length === this.codeLength;
    this.kiInput.emit({ value: code });
    if (complete) {
      this.kiComplete.emit({ value: code });
    }
  }

  private readonly acceptInput = (): void => {
    const input = this.input;
    if (!input || this.effectiveDisabled || this.composing) return;

    const raw = input.value;
    const code = normalizeCode(raw, this.type, this.codeLength);
    if (raw !== code) {
      const start = normalizeCode(
        raw.slice(0, input.selectionStart ?? 0),
        this.type,
        this.codeLength,
      );
      const end = normalizeCode(raw.slice(0, input.selectionEnd ?? 0), this.type, this.codeLength);
      input.value = code;
      input.setSelectionRange(start.length, end.length);
    }
    this.syncSelection();
    this.applyUserCode(code);
  };

  private readonly handleCompositionStart = (): void => {
    this.composing = true;
  };

  private readonly handleCompositionEnd = (): void => {
    this.composing = false;
    this.acceptInput();
  };

  private readonly handleChange = (event?: globalThis.Event): void => {
    if (event?.type === 'change') event.stopPropagation();
    if (this.effectiveDisabled || this.composing) return;
    this.acceptInput();
    if (this.committedCode === this.value) return;
    this.handleInvalid();
    this.committedCode = this.value;
    dispatchFormChange(this.host);
  };

  private readonly handlePaste = (event: ClipboardEvent): void => {
    const input = this.input;
    const text = event.clipboardData?.getData('text/plain');
    if (!input || !text || this.effectiveDisabled || event.defaultPrevented) return;

    const filtered = normalizeCode(text, this.type, text.length);
    if (text === filtered) return;

    event.preventDefault();
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? start;
    const available = Math.max(0, this.codeLength - (input.value.length - (end - start)));
    const replacement = filtered.slice(0, available);
    if (replacement === '') return;

    // The native clipboard transaction handles plain codes and their undo.
    // A formatted paste inserts the cleaned text into the current selection.
    input.setRangeText(replacement, start, end, 'end');
    this.acceptInput();
    // Notify native input listeners, including framework form bindings.
    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        composed: true,
        inputType: 'insertFromPaste',
        data: replacement,
      }),
    );
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const form = this.internals.form;
    if (
      event.key !== 'Enter' ||
      event.defaultPrevented ||
      this.composing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      consumeRepeatedEnter(event)
    )
      return;

    this.handleChange();
    if (form) submitImplicitly(form, event);
  };

  render() {
    const length = this.codeLength;
    const messages = {
      help: fieldText(this.helpText),
      error: Build.isBrowser
        ? this.shownError
        : this.effectiveDisabled
          ? ''
          : fieldText(this.customError),
    };
    const active = Math.min(this.selectionStart, length - 1);

    // Stable local keys keep this field independent of Stencil's build-wide JSX key counter.
    return (
      <div key="root" class="root">
        <label key="label" part="label" htmlFor="input">
          {this.label}
        </label>
        <div
          key="field"
          part="field"
          dir="ltr"
          style={{ '--_length': String(length) }}
          data-invalid={messages.error ? 'true' : null}
        >
          <input
            key="input"
            ref={this.bindInput}
            id="input"
            part="input"
            type="text"
            {...(this.name !== undefined ? { name: this.name } : {})}
            autoCapitalize="none"
            spellcheck="false"
            inputMode={this.type === 'alphanumeric' ? 'text' : 'numeric'}
            maxLength={length}
            pattern={this.codePattern}
            required={this.required}
            disabled={this.effectiveDisabled}
            aria-describedby={fieldDescribedBy(messages)}
            aria-invalid={fieldInvalid(messages)}
            onInput={this.acceptInput}
            onCompositionstart={this.handleCompositionStart}
            onCompositionend={this.handleCompositionEnd}
            onChange={this.handleChange}
            onBlur={this.handleChange}
            onPaste={this.handlePaste}
            onFocus={this.syncSelection}
            onClick={this.syncSelection}
            onSelect={this.syncSelection}
            onKeyUp={this.syncSelection}
            onKeyDown={this.handleKeyDown}
          />
          <div
            key="cells"
            class="cells"
            aria-hidden="true"
            // The digits of a disabled code are exempt from text contrast.
            aria-disabled={this.effectiveDisabled ? 'true' : undefined}
          >
            {Array.from({ length }, (_, index) => (
              <span
                key={index}
                part="cell"
                data-active={index === active ? 'true' : null}
                data-selected={
                  index >= this.selectionStart && index < this.selectionEnd ? 'true' : null
                }
              >
                {this.value[index] ?? ''}
              </span>
            ))}
          </div>
        </div>
        {h(FieldMessage, messages)}
      </div>
    );
  }
}
