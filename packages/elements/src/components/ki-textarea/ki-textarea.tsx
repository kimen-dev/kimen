import {
  AttachInternals,
  AttrDeserialize,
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
import {
  fieldCountAnnouncement,
  fieldTextLength,
  normalizeLengthLimit,
} from '../../utils/field-count';
import { fieldInvalid, fieldText } from '../../utils/field-message';
import { LabelHint } from '../../utils/label-hint';
import { changedRange } from '../ki-prompt-input/ki-prompt-input.mentions';
import {
  defaultMaxlengthErrorText,
  fitKiTextareaReplacement,
  normalizeKiTextareaNewlines,
  normalizeKiTextareaRows,
  textareaValidationLanguages,
  textareaValidationMessages,
} from './ki-textarea.form';

export type KiTextareaSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface TextareaPaste {
  before: InputEvent;
  value: string;
  insertion: string;
}

function appliedPasteRange(
  previous: string,
  current: string,
  caret: number,
  clipboard: string,
  data: string | null,
): { start: number; end: number } | undefined {
  // The text after the live caret is the suffix the browser did not replace.
  const end = previous.length - (current.length - caret);
  if (end < 0 || previous.slice(end) !== current.slice(caret)) return undefined;
  const text = normalizeKiTextareaNewlines(clipboard);
  const inserted = data == null ? text : normalizeKiTextareaNewlines(data);
  const start = caret - inserted.length;
  if (
    start >= 0 &&
    start <= end &&
    current.slice(start, caret) === inserted &&
    previous.slice(0, start) === current.slice(0, start)
  ) {
    return { start, end };
  }
  const { start: changedStart } = changedRange(previous, current, Math.min(end, caret), end);
  // The actual insertion may start with the same text as the old selection.
  // Verify a clipboard prefix that ends at the native caret before fitting it.
  const changedText = current.slice(changedStart, caret);
  for (
    let offset = text.indexOf(changedText);
    offset >= 0 && offset <= changedStart;
    offset = text.indexOf(changedText, offset + 1)
  ) {
    const start = changedStart - offset;
    if (text.startsWith(current.slice(start, caret))) return { start, end };
  }
  return undefined;
}

function authoredValidationMessage(text?: string): string | undefined {
  return fieldText(text) ? text : undefined;
}

/**
 * A token-styled multiline text field with native form semantics.
 *
 * Like a native field, it answers `checkValidity()`, `reportValidity()`,
 * `setCustomValidity(message)`, `validity`, `validationMessage` and
 * `willValidate` synchronously on a defined custom element.
 *
 * @whenToUse free-form text longer than one line, such as comments,
 * descriptions, messages, delivery notes, or addresses when paired with a
 * matching `autocomplete` purpose.
 * @whenNotToUse single-line values (`ki-input`), constrained choices,
 * rich or formatted text editing, or search boxes.
 *
 * Agent note: initial text is declared through the `value` attribute; element
 * text content is ignored. Enter inserts a line break and never submits the
 * enclosing form, the inverse of `ki-input`.
 *
 * @part count - Current character count and maximum at the end of the field message row.
 * @part error - Error line shown in place of the help text while the field is invalid
 * after the person answered or submitted; a polite live region, starting with a
 * decorative error symbol.
 * @part field - The enclosure wrapper.
 * @part help - Help line under the field, read as the field's description.
 * @part textarea - Internal native multiline control.
 * @part label - Rendered visible label and accessible-name source.
 * @part label-hint - The `label-hint` text after the label text, inside the label and
 * part of the accessible name; rendered only while a hint is set.
 * @event change - Fired when the user commits an edited value (on blur, with native
 * textarea timing), composed across the shadow boundary; `value` is already
 * current when listeners run. When to use: react to a committed value. When
 * NOT to use: do not use it for per-keystroke updates; the native `input`
 * event carries those.
 */
@Component({
  tag: 'ki-textarea',
  styleUrls: [
    '../../utils/field-message.css',
    '../../utils/label-hint.css',
    'ki-textarea.css',
    '../../utils/field-appearance.css',
    '../../utils/field-count.css',
  ],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiTextarea {
  @Element() private readonly host!: HTMLElement;
  @AttachInternals() private readonly internals!: ElementInternals;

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
   * Maximum length in UTF-16 code units. In soft mode, longer edits are kept
   * and fail form validation with `validity.tooLong`. Assigned values are
   * preserved and validated in both modes.
   *
   * @minimum 0
   * @maximum 2147483647
   */
  @Prop({ reflect: true }) maxlength?: number;

  /**
   * Controls how the maximum applies to user edits. Use `hard` to cap
   * typing and pasting, or `soft` to let users revise longer text.
   */
  @Prop({ reflect: true }) maxlengthMode?: 'soft' | 'hard' = 'soft';

  /**
   * Minimum length in UTF-16 code units for nonempty normalized text,
   * including values assigned by the host.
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
   * Localized message for an over-limit value. `error-text` and
   * `setCustomValidity()` take precedence.
   * When to use: translate the soft maximum message for the page language.
   *
   * @attributeReflects Supplied values
   * @default 'Shorten the text to fit the character limit.'
   */
  @Prop() get maxlengthErrorText(): string | undefined {
    return this.authoredMaximumMessage ?? defaultMaxlengthErrorText;
  }

  set maxlengthErrorText(message: string | undefined) {
    this.readMaximumMessage(message);
    if (message == null) this.host.removeAttribute('maxlength-error-text');
    else if (this.host.getAttribute('maxlength-error-text') !== message)
      this.host.setAttribute('maxlength-error-text', message);
  }

  private authoredMaximumMessage: string | undefined;

  // An authored attribute can match the public default exactly.
  @AttrDeserialize('maxlengthErrorText')
  private readMaximumMessage(message?: string | null): string | undefined {
    const authored = message ?? undefined;
    if (this.authoredMaximumMessage !== authored) {
      this.authoredMaximumMessage = authored;
      this.syncValidity();
    }
    return this.maxlengthErrorText;
  }

  /**
   * Visible label rendered by the component and used as the accessible name.
   * When to use: always provide a concise label for the requested long-form
   * text. When NOT to use: do not substitute placeholder text for the label.
   */
  @Prop({ reflect: true }) label!: string;

  /**
   * Short text shown after the label and read with it as part of the field's
   * name, so people know before submitting whether to answer: "(optional)" on
   * the few optional fields of a mostly required form, or "(required)" the
   * other way round, in the page's own language. It changes no validation;
   * set `required` for that, and keep the two consistent.
   * When NOT to use: do not put instructions or length limits in it (use
   * `help-text`), errors (use `error-text`), or a repeat of the label.
   */
  @Prop({ reflect: true }) labelHint?: string;

  /**
   * Hint shown while the textarea is empty.
   * When to use: add an example or short formatting hint. When NOT to use: do
   * not use placeholder as the accessible name or required instruction.
   */
  @Prop({ reflect: true }) placeholder?: string;

  /**
   * Live current text. The `value` attribute declares the reset default;
   * element text content is ignored. Programmatic assignments replace the
   * display and emit no events.
   * When to use: preload or read free-form text, line breaks included. When
   * NOT to use: do not put initial text between the element tags.
   *
   * @default ''
   */
  @Prop({ mutable: true }) get value(): string {
    return this.text;
  }

  set value(value: string) {
    if (value === this.text) return;
    if (!this.updatingFromInput) {
      const next = normalizeKiTextareaNewlines(value);
      if (next !== normalizeKiTextareaNewlines(this.text)) {
        this.commitBaseline = next;
        this.pendingPaste = undefined;
      }
    }
    this.text = value;
  }

  /**
   * Form-data key used when the textarea submits with a form.
   * When to use: provide for fields whose text must be included in FormData.
   * When NOT to use: omit for display-only or client-only fields.
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * Visible line count. Invalid, non-numeric, zero, or negative values fall
   * back to 2; no auto-grow or user resize handle exists in v1.
   * When to use: set the stable multiline height needed by the layout. When
   * NOT to use: do not use rows as a responsive size axis.
   *
   * @default 2
   */
  @Prop({ reflect: true }) rows = 2;

  /**
   * Token-backed field size (`--ki-textarea-{size}-*` tokens): padding,
   * radius and text; the label and help text follow in three steps. The
   * height stays `rows` lines. An unrecognized value matches no style rule
   * and keeps the medium metrics.
   * When to use: match the size of the fields around it.
   * When NOT to use: do not pick a smaller size to fit a dense region or a
   * larger one for touch; declare `data-ki-density` on the region instead,
   * which composes with every size.
   *
   * @default 'md'
   */
  @Prop({ reflect: true }) size: KiTextareaSize = 'md';

  /**
   * Requires a non-empty value before form submission.
   * When to use: mark mandatory long-form text. When NOT to use: do not pair
   * with `readonly` expecting it to block; readonly fields are validation
   * exempt like native textareas.
   *
   * @default false
   */
  @Prop({ reflect: true }) required = false;

  /**
   * Makes the textarea focusable and selectable while rejecting edits.
   * When to use: show submitted or policy text that should still be included
   * in form data. When NOT to use: do not use readonly to remove a field from
   * submission; use disabled.
   *
   * @default false
   */
  @Prop({ reflect: true }) readonly = false;

  /**
   * Disables editing, focus, validation and form-data contribution.
   * When to use: make a field temporarily unavailable. When NOT to use: do not
   * use disabled for readonly review text that should submit.
   *
   * @default false
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Autofill detail token forwarded to the native textarea.
   * When to use: expose entry purpose such as `street-address` when available.
   * When NOT to use: omit when no valid autofill purpose applies.
   */
  @Prop({ reflect: true }) autocomplete?: string;

  /**
   * One line of help under the field, read with it as its description: what
   * to write, or how long. While an error shows, the error takes its place.
   * When NOT to use: do not repeat the label, and do not use it for error
   * messages; use `error-text`.
   */
  @Prop({ reflect: true }) helpText?: string;

  /**
   * Message shown in place of the help text once the person's answer fails a
   * constraint (`required` or a length limit), and the field's `validationMessage`. Say how to
   * fix the answer. Without it the browser's own message shows, in the
   * browser's language. An error set with `custom-error` or
   * `setCustomValidity` outranks it.
   * When NOT to use: do not use it for server-side or cross-field errors; set
   * `custom-error` or call `setCustomValidity` for those.
   */
  @Prop({ reflect: true }) errorText?: string;

  /**
   * An error of the application's own, such as a server-side verdict on the
   * submitted text ("This title is taken"). While it holds text the field is
   * invalid, blocks its form, shows the text in place of the help text at
   * once and is announced as invalid. It stops counting at the person's next
   * change of the text, or when the form is reset, so it never blocks the
   * corrected answer. It outranks `error-text` and an error set with
   * `setCustomValidity`.
   * When to use: report a verdict from a declarative spec, a live update or a
   * framework binding. Remove it when a new attempt starts.
   * When NOT to use: do not use it for `required` or a length limit the field
   * enforces itself; `error-text` words those. Setting the same text again
   * while the prop still holds it shows nothing: remove it first, then set it
   * again.
   */
  @Prop({ reflect: true }) customError?: string;

  @State() private formDisabled = false;
  // Mirrors the `user-invalid` custom state, which a render cannot observe.
  @State() private userInvalid = false;
  // The validation message last handed to ElementInternals (D4).
  @State() private message = '';
  @State() private countAnnouncement = '';

  private controlId = `ki-textarea-${Math.random().toString(36).slice(2)}`;
  private textarea: HTMLTextAreaElement | undefined;
  private text = '';
  private updatingFromInput = false;
  private commitBaseline = '';
  private clipboardPaste: { event: ClipboardEvent; text: string } | undefined;
  private pendingPaste: TextareaPaste | undefined;

  private get normalizedRows(): number {
    return normalizeKiTextareaRows(this.rows);
  }

  private get effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  @Watch('value')
  protected valueChanged(value = this.value, previous = value): void {
    if (this.announcementFor(previous, value) !== undefined) {
      this.countAnnouncement = '';
    }
    this.syncTextareaValue();
    this.syncFormValue();
    this.syncValidity();
  }

  @Watch('showCount')
  @Watch('maxlength')
  protected countSettingsChanged(): void {
    this.countAnnouncement = '';
  }

  @Watch('errorText')
  @Watch('maxlength')
  @Watch('maxlengthMode')
  @Watch('minlength')
  @Watch('required')
  @Watch('readonly')
  @Watch('disabled')
  protected validityChanged(): void {
    this.syncFormValue();
    this.applyTextareaConstraints();
    this.syncDisabledFocus();
    this.syncValidity();
  }

  @Watch('customError')
  protected customErrorChanged(): void {
    this.customErrorWithdrawn = false;
    this.syncValidity();
  }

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
   * Validation message for the current validity state. Empty when the control
   * is valid.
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
    this.syncTextareaValue();
    this.syncFormValue();
    this.syncValidity();
  }

  componentDidRender(): void {
    this.syncTextareaValue();
    this.syncValidity();
  }

  formResetCallback(): void {
    this.customErrorWithdrawn = true;
    const resetValue = this.host.getAttribute('value') ?? '';
    this.value = resetValue;
    this.commitBaseline = normalizeKiTextareaNewlines(resetValue);
    this.clipboardPaste = undefined;
    this.pendingPaste = undefined;
    this.countAnnouncement = '';
    this.deleteUserInvalidState();
    this.syncTextareaValue();
    this.syncFormValue();
    this.syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncFormValue();
    this.applyTextareaConstraints();
    this.syncDisabledFocus();
    this.syncValidity();
  }

  @Listen('invalid')
  protected handleInvalid(): void {
    this.updateUserInvalidState();
  }

  private readonly handleInput = (event: InputEvent): void => {
    if (!event.isTrusted) return;
    const paste = this.pendingPaste;
    this.pendingPaste = undefined;
    this.clipboardPaste = undefined;
    const control = this.textarea;
    if (paste && control && event.inputType === 'insertFromPaste') {
      this.finishPaste(control, paste, event);
    }
    if (!this.applyInput()) event.stopPropagation();
  };

  private applyInput(): boolean {
    if (!this.textarea?.validity) return false;

    const value = this.textarea.value;
    if (value === normalizeKiTextareaNewlines(this.value)) return false;
    const announcement = this.announcementFor(this.value, value);
    this.customErrorWithdrawn = true;
    this.updatingFromInput = true;
    try {
      this.value = value;
    } finally {
      this.updatingFromInput = false;
    }
    if (announcement !== undefined) {
      this.countAnnouncement = announcement;
    }
    this.syncFormValue();
    this.syncValidity();
    return true;
  }

  private readonly handleBlur = (event: FocusEvent): void => {
    if (!event.isTrusted) return;
    const value = normalizeKiTextareaNewlines(this.value);
    if (value === this.commitBaseline) return;
    this.commitBaseline = value;
    this.updateUserInvalidState();
    this.host.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  private readonly handlePaste = (event: ClipboardEvent): void => {
    if (!event.isTrusted) return;
    const text = event.clipboardData?.getData('text/plain');
    this.clipboardPaste = text ? { event, text } : undefined;
    this.pendingPaste = undefined;
  };

  private readonly handleBeforeInput = (event: InputEvent): void => {
    if (!event.isTrusted) return;
    const clipboard = this.clipboardPaste;
    this.clipboardPaste = undefined;
    this.pendingPaste = undefined;
    const control = this.textarea;
    const insertion = clipboard?.text ?? event.data ?? event.dataTransfer?.getData('text/plain');
    if (
      event.inputType !== 'insertFromPaste' ||
      !control ||
      control.disabled ||
      control.readOnly ||
      event.defaultPrevented ||
      clipboard?.event.defaultPrevented ||
      !insertion
    )
      return;
    const paste = { before: event, value: control.value, insertion };
    this.pendingPaste = paste;
    // An identical native replacement can leave no input event to handle.
    // Wait until the default action and every beforeinput listener have finished.
    setTimeout(() => {
      if (this.pendingPaste !== paste) return;
      this.pendingPaste = undefined;
      if (control.value === paste.value && !control.disabled && !control.readOnly) {
        this.finishPaste(control, paste);
      }
    }, 0);
  };

  private finishPaste(control: HTMLTextAreaElement, paste: TextareaPaste, edit?: InputEvent): void {
    if (paste.before.defaultPrevented) return;
    const { value, insertion } = paste;
    const maximum = this.nativeMaximum;
    if (edit && maximum === undefined) return;
    const range = edit
      ? appliedPasteRange(value, control.value, control.selectionEnd, insertion, edit.data)
      : { start: control.selectionStart, end: control.selectionEnd };
    if (!range) return;
    const { start, end } = range;
    const fitted =
      maximum === undefined
        ? normalizeKiTextareaNewlines(insertion)
        : fitKiTextareaReplacement(value, start, end, insertion, maximum);
    const result = fitted === undefined ? value : value.slice(0, start) + fitted + value.slice(end);
    if (!edit && result !== value) return;
    if (control.value !== result) control.value = result;
    const caret = fitted === undefined ? end : start + fitted.length;
    if (control.selectionStart !== caret || control.selectionEnd !== caret) {
      control.setSelectionRange(caret, caret);
    }
  }

  private syncTextareaValue(): void {
    const value = normalizeKiTextareaNewlines(this.value);
    if (this.textarea && this.textarea.value !== value) {
      this.textarea.value = value;
    }
  }

  private get nativeMaximum(): number | undefined {
    return this.maxlengthMode === 'hard' ? normalizeLengthLimit(this.maxlength) : undefined;
  }

  private applyTextareaConstraints(): void {
    if (!this.textarea) return;
    this.textarea.required = this.required;
    this.textarea.readOnly = this.readonly;
    this.textarea.disabled = this.effectiveDisabled;
    applyFieldLengthLimit(this.textarea, 'minlength', this.minlength);
    applyFieldLengthLimit(this.textarea, 'maxlength', this.nativeMaximum);
  }

  private syncFormValue(): void {
    this.internals.setFormValue(this.effectiveDisabled ? null : this.value);
  }

  private syncValidity(): void {
    if (!this.textarea?.validity) {
      return;
    }

    const customError = this.customErrorWithdrawn
      ? undefined
      : authoredValidationMessage(this.customError);
    const applicationError = customError ?? this.customValidity;
    this.textarea.setCustomValidity(applicationError);
    const { valueMissing, customError: hasCustomError } = this.textarea.validity;
    const length = fieldTextLength(normalizeKiTextareaNewlines(this.textarea.value));
    const minimum = normalizeLengthLimit(this.minlength);
    const tooLong = this.isOverLimit(length);
    const tooShort =
      minimum !== undefined &&
      length > 0 &&
      length < minimum &&
      !this.effectiveDisabled &&
      !this.readonly;
    const nativeMessage = this.textarea.validationMessage;
    let message = nativeMessage;
    if (tooLong || tooShort || valueMissing) {
      const language = textareaValidationLanguages.find((lang) =>
        this.host.matches(`:lang(${lang})`),
      );
      const strings = textareaValidationMessages(language);
      if (tooLong) {
        message = authoredValidationMessage(this.authoredMaximumMessage) ?? strings.tooLong;
      } else if (language || !nativeMessage) {
        message = tooShort ? strings.tooShort(minimum) : strings.required;
      }
    }

    this.internals.setValidity(
      { valueMissing, customError: hasCustomError, tooShort, tooLong },
      applicationError || (authoredValidationMessage(this.errorText) ?? message),
      this.textarea,
    );
    this.message = this.internals.validationMessage;

    if (this.internals.validity.valid) {
      this.deleteUserInvalidState();
    } else if (customError !== undefined && !this.effectiveDisabled) {
      // A custom error shows at once, without a commit or a submission (D2).
      this.addUserInvalidState();
    }
  }

  private updateUserInvalidState(): void {
    if (!this.textarea?.validity) {
      return;
    }

    if (this.internals.validity.valid) {
      this.deleteUserInvalidState();
    } else {
      this.addUserInvalidState();
    }
  }

  private addUserInvalidState(): void {
    this.internals.states.add('user-invalid');
    this.userInvalid = true;
  }

  private deleteUserInvalidState(): void {
    this.internals.states.delete('user-invalid');
    this.userInvalid = false;
  }

  private syncDisabledFocus(): void {
    if (this.effectiveDisabled && this.host.shadowRoot?.activeElement === this.textarea) {
      this.textarea?.blur();
    }
  }

  private get countLimit(): number | undefined {
    return this.showCount ? normalizeLengthLimit(this.maxlength) : undefined;
  }

  private isOverLimit(length: number): boolean {
    const maximum = normalizeLengthLimit(this.maxlength);
    return maximum !== undefined && length > maximum && !this.effectiveDisabled && !this.readonly;
  }

  private announcementFor(previous: string, value: string): string | undefined {
    return fieldCountAnnouncement(
      fieldTextLength(normalizeKiTextareaNewlines(previous)),
      fieldTextLength(normalizeKiTextareaNewlines(value)),
      this.countLimit,
    );
  }

  render() {
    const minimum = normalizeLengthLimit(this.minlength);
    const maximum = this.nativeMaximum;
    const length = fieldTextLength(normalizeKiTextareaNewlines(this.value));
    const messages = {
      help: fieldText(this.helpText),
      error: this.userInvalid && !this.effectiveDisabled ? this.message : '',
    };
    const optionalTextareaAttributes = {
      ...(this.placeholder === undefined ? {} : { placeholder: this.placeholder }),
      ...(this.autocomplete === undefined ? {} : { autocomplete: this.autocomplete }),
    };

    return (
      <div class="root">
        <label part="label" htmlFor={this.controlId}>
          {this.label}
          <LabelHint hint={fieldText(this.labelHint)} />
        </label>
        <div part="field">
          <textarea
            ref={(el) => {
              this.textarea = el;
            }}
            part="textarea"
            id={this.controlId}
            value={this.value}
            rows={this.normalizedRows}
            {...(minimum === undefined ? {} : { minlength: minimum })}
            {...(maximum === undefined ? {} : { maxlength: maximum })}
            required={this.required}
            readOnly={this.readonly}
            disabled={this.effectiveDisabled}
            aria-describedby={countedFieldDescription(messages, this.countLimit)}
            aria-invalid={this.isOverLimit(length) ? 'true' : fieldInvalid(messages)}
            onInput={this.handleInput}
            onPaste={this.handlePaste}
            onBeforeInput={this.handleBeforeInput}
            onBlur={this.handleBlur}
            {...optionalTextareaAttributes}
          />
        </div>
        <CountedFieldMessage
          {...messages}
          length={length}
          limit={this.countLimit}
          announcement={this.countAnnouncement}
        />
      </div>
    );
  }
}
