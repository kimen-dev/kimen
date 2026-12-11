import '../../../icons/check.js';
import '../../../icons/clock.js';
import {
  AttachInternals,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import { isOutsideOverlay, setOverlayOpen } from '../../utils/anchored-overlay';
import {
  FieldMessage,
  fieldDescribedBy,
  fieldInvalid,
  fieldText,
  fieldValidationMessage,
} from '../../utils/field-message';
import { submitImplicitly } from '../../utils/implicit-submit';
import {
  committedTime,
  createTimeLocale,
  parseCanonicalTime,
  timeBounds,
  timeConstraint,
  timeHighlight,
  timeSlots,
} from './ki-time-input.time';

export interface KiTimeInputChangeDetail {
  value: string;
}

const inputId = 'time';
const listId = 'suggestions';
const invalidTimeMessage = 'Enter a valid time within the allowed range.';
const slotId = (minutes: number): string => `slot-${String(minutes)}`;
const stopChange = (event: globalThis.Event): void => {
  event.stopPropagation();
};
const keepListFocus = (event: MouseEvent): void => {
  event.preventDefault();
};

/**
 * A time-of-day field with locale-aware typing and suggested slots. The shadow
 * root keeps the combobox and listbox in the same accessibility ID scope.
 * The host owns native form participation.
 *
 * @whenToUse collect an exact time of day or offer regular appointment slots.
 * Provide a visible label and set bounding times when the schedule is limited.
 * @whenNotToUse durations, dates or timestamps. Pair with a date field when
 * the day matters. Timezone conversion belongs to the application.
 * @slot start - Optional leading adornment, outside the input's accessible name.
 * @part label - Visible label naming the editable combobox.
 * @part field - Field enclosure and anchor for the suggestions.
 * @part input - Editable text combobox.
 * @part trigger - Button that opens suggested times.
 * @part listbox - Scrollable list of suggested times.
 * @part option - Individual suggested time.
 * @part help - Help and timezone describing the field.
 * @part error - Polite validation message that replaces help.
 * @event change - Native-style composed event for a changed user commit.
 */
@Component({
  tag: 'ki-time-input',
  styleUrls: ['../../utils/field-message.css', 'ki-time-input.css', '../../utils/label-hidden.css'],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiTimeInput {
  @Element() private readonly host!: HTMLKiTimeInputElement;
  @AttachInternals() private readonly internals!: ElementInternals;

  /** Visible text naming the time field. Provide it for every use. */
  @Prop({ reflect: true }) label!: string;

  /**
   * Hides the label visually while keeping it as the field's accessible name.
   * When to use: the layout already identifies the field, such as a table filter.
   *
   * @default false
   */
  @Prop({ reflect: true }) labelHidden?: boolean = false;

  /** Guidance read with the field until a validation error replaces it. */
  @Prop({ reflect: true }) helpText?: string;

  /** Validation message to show after blur or a blocked form submission. A `custom-error` outranks it. */
  @Prop({ reflect: true }) errorText?: string;

  /**
   * An error of the application's own, such as a server-side verdict on the
   * submitted time ("That slot was just booked"). While it holds text the
   * field is invalid, blocks its form, shows the text in place of the help
   * text at once and is announced as invalid. It stops counting at the
   * person's next edit or pick of a time, or when the form is reset, so it
   * never blocks the corrected answer. It outranks `error-text` and an error
   * set with `setCustomValidity`.
   * When to use: report a verdict from a declarative spec, a live update or a
   * framework binding. Remove it when a new attempt starts.
   * When NOT to use: do not use it for `required`, the bounds or unreadable
   * text, which the field reports itself; `error-text` words those. Setting
   * the same text again while the prop still holds it shows nothing: remove
   * it first, then set it again.
   */
  @Prop({ reflect: true }) customError?: string;

  /** Name under which the canonical time is submitted. */
  @Prop({ reflect: true }) name?: string;

  /** Empty values block form submission when true. */
  @Prop({ reflect: true }) required = false;

  /** Disables typing, suggestions and form participation. */
  @Prop({ reflect: true }) disabled = false;

  /** Committed wall-clock time in HH:mm, or empty. The attribute sets the form reset value. */
  @Prop({ mutable: true }) value = '';

  /** Suggested slot interval in whole minutes. Typed times keep their exact minutes. */
  @Prop({ reflect: true }) step = 30;

  /** Earliest allowed wall-clock time in HH:mm, inclusive. */
  @Prop({ reflect: true }) min?: string;

  /** Latest allowed wall-clock time in HH:mm, inclusive. */
  @Prop({ reflect: true }) max?: string;

  /** IANA timezone shown alongside help. Does not change wall-clock values. */
  @Prop({ reflect: true }) timeZone?: string;

  /** Accessible name of the button that opens suggestions. */
  @Prop({ reflect: true }) pickerLabel = 'Choose time';

  /** Accessible name of the suggestion listbox. */
  @Prop({ reflect: true }) listLabel = 'Suggested times';

  /** Fallback validation message for invalid time syntax or bounds. */
  @Prop({ reflect: true }) invalidTimeText = invalidTimeMessage;

  /** Emitted when a person commits a different canonical time or clears it. */
  @Event({ eventName: 'ki-change', bubbles: true, composed: true, cancelable: false })
  kiChange!: EventEmitter<KiTimeInputChangeDetail>;

  @State() private draft = '';
  @State() private shownError = '';
  @State() private formDisabled = false;
  @State() private expanded = false;
  @State() private slots: number[] = [];
  @State() private activeIndex = 0;
  #input: HTMLInputElement | undefined;
  #list: HTMLDivElement | undefined;
  #draftMinutes: number | undefined;
  // The application's own error (setCustomValidity); '' when none.
  #customValidity = '';
  // Whether the person's edit or a form reset withdrew `custom-error`.
  #customErrorWithdrawn = false;
  #lastScrolledSlot: number | undefined;
  #locale!: ReturnType<typeof createTimeLocale>;

  /** Current form validation flags. Available on the custom-elements build. */
  get validity(): ValidityState {
    return this.internals.validity;
  }

  /** Current form validation message. Available on the custom-elements build. */
  get validationMessage(): string {
    return this.internals.validationMessage;
  }

  /** Whether this field participates in validation on the custom-elements build. */
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  /** Checks native form validity and fires invalid on failure. */
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  /** Reports a validation failure and focuses the field when the browser allows it. */
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  /** Adds a form error from the application. An empty string clears it. */
  setCustomValidity(message: string): void {
    this.#customValidity = message;
    this.#syncForm();
  }

  @Watch('customError')
  protected customErrorChanged(): void {
    this.#customErrorWithdrawn = false;
    this.#syncForm();
  }

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    // The validity message is written outside render: write it again.
    this.unwatchLocale = watchLocale(this.host, () => {
      this.#syncForm();
    });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.#closeList();
  }

  componentWillLoad(): void {
    this.configureLocale();
  }

  componentDidLoad(): void {
    this.#syncForm();
  }

  componentDidRender(): void {
    if (!this.expanded || !this.#list) {
      return;
    }
    setOverlayOpen(this.#list, true);
    const active = this.slots[this.activeIndex];
    if (active !== undefined && active !== this.#lastScrolledSlot) {
      this.#list.querySelector(`#${slotId(active)}`)?.scrollIntoView({ block: 'nearest' });
      this.#lastScrolledSlot = active;
    }
  }

  @Watch('lang')
  protected configureLocale(): void {
    let node: Element | null = this.host;
    while (node && !node.hasAttribute('lang')) {
      const root = node.getRootNode();
      node = node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    }
    const fallback = this.host.ownerDocument.defaultView?.navigator.language;
    this.#locale = createTimeLocale(node?.getAttribute('lang') ?? undefined, fallback);
    this.valueChanged();
  }

  @Watch('value')
  protected valueChanged(): void {
    const minutes = parseCanonicalTime(this.value);
    this.#draftMinutes = minutes;
    this.#setDraft(minutes === undefined ? this.value : this.#locale.format(minutes));
    this.#syncForm();
  }

  @Watch('required')
  @Watch('disabled')
  @Watch('errorText')
  @Watch('invalidTimeText')
  protected constraintsChanged(): void {
    const disabled = this.#effectiveDisabled;
    const input = this.#input;
    if (input) {
      input.required = this.required;
      input.disabled = disabled;
    }
    if (disabled) {
      this.#closeList();
    }
    this.#syncForm();
  }

  @Watch('min')
  @Watch('max')
  @Watch('step')
  protected rangeChanged(): void {
    if (this.expanded) {
      this.#openList();
    }
    this.#syncForm();
  }

  formResetCallback(): void {
    this.#customErrorWithdrawn = true;
    this.shownError = '';
    this.value = this.host.getAttribute('value') ?? '';
    this.valueChanged();
    this.#closeList();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.constraintsChanged();
  }

  @Listen('invalid')
  protected handleInvalid(): void {
    this.#syncForm(true);
  }

  @Listen('pointerdown', { target: 'document' })
  protected dismissOutside(event: PointerEvent): void {
    if (this.expanded && isOutsideOverlay(event, this.host)) {
      this.#closeList();
    }
  }

  get #effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  #setDraft(text: string): void {
    this.draft = text;
    const input = this.#input;
    if (input && input.value !== text) input.value = text;
  }

  #syncForm(reveal = false): string | null {
    const disabled = this.#effectiveDisabled;
    const issue = disabled
      ? undefined
      : timeConstraint(this.draft, this.#draftMinutes, this.required, this.min, this.max);
    const flags: ValidityStateFlags = {};
    if (issue) flags[issue] = true;
    const customError = this.#customErrorWithdrawn ? '' : fieldText(this.customError);
    const applicationError = customError || this.#customValidity;
    if (!disabled && applicationError) flags.customError = true;
    const invalid = !!(issue ?? flags.customError);
    const canonical = committedTime(this.#draftMinutes);
    this.internals.setFormValue(invalid || disabled ? null : canonical);
    const browserMessage = issue === 'valueMissing' ? (this.#input?.validationMessage ?? '') : '';
    const text = localizer(this.host, 'ki-time-input');
    const fallback =
      browserMessage ||
      fieldText(text('invalidTimeText', this.invalidTimeText)) ||
      invalidTimeMessage;
    const message = invalid
      ? fieldValidationMessage(applicationError, this.errorText, fallback)
      : '';
    this.internals.setValidity(flags, message, this.#input);
    // A custom error shows at once, without a blur or a submission (D2).
    this.shownError = reveal || this.shownError || customError ? message : '';
    if (this.shownError) {
      this.internals.states.add('user-invalid');
    } else {
      this.internals.states.delete('user-invalid');
    }
    return issue || disabled ? null : canonical;
  }

  #commit(value: string): void {
    if (this.value === value) {
      this.valueChanged();
      return;
    }
    this.value = value;
    this.host.dispatchEvent(new globalThis.Event('change', { bubbles: true, composed: true }));
    this.kiChange.emit({ value });
  }

  #handleInput = (event: InputEvent): void => {
    stopChange(event);
    const text = (event.target as HTMLInputElement).value;
    this.#customErrorWithdrawn = true;
    this.#draftMinutes = this.#locale.parse(text);
    this.#setDraft(text);
    this.#syncForm();
  };

  #handleBlur = (): void => {
    if (!this.host.isConnected) {
      return;
    }
    this.#closeList();
    const value = this.#syncForm(true);
    if (value !== null) {
      this.#commit(value);
    }
  };

  #openList(fromEnd = false): void {
    this.slots = timeSlots(timeBounds(this.min, this.max), this.step);
    if (this.slots.length === 0) {
      this.#closeList();
      return;
    }
    this.activeIndex = timeHighlight(this.slots, this.#draftMinutes, fromEnd);
    this.expanded = true;
  }

  #closeList(): void {
    this.expanded = false;
    this.#lastScrolledSlot = undefined;
    setOverlayOpen(this.#list, false);
  }

  #selectSlot(minutes: number): void {
    this.#customErrorWithdrawn = true;
    this.#closeList();
    this.#commit(committedTime(minutes));
    this.#input?.focus();
  }

  #handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        const down = event.key === 'ArrowDown';
        event.preventDefault();
        if (event.altKey && !down) {
          this.#closeList();
        } else if (!this.expanded) {
          this.#openList(!down);
        } else if (!event.altKey) {
          const next = this.activeIndex + (down ? 1 : -1);
          this.activeIndex = Math.max(0, Math.min(this.slots.length - 1, next));
        }
        break;
      }
      case 'Escape':
        if (this.expanded) {
          event.preventDefault();
          event.stopPropagation();
          this.#closeList();
        }
        break;
      case 'Enter': {
        if (event.altKey || consumeRepeatedEnter(event)) {
          return;
        }
        const selection = this.expanded ? this.slots[this.activeIndex] : undefined;
        if (selection !== undefined) {
          event.preventDefault();
          this.#selectSlot(selection);
        } else {
          this.#handleBlur();
          const form = this.internals.form;
          if (form) submitImplicitly(form, event);
          else event.preventDefault();
        }
        break;
      }
    }
  };

  #toggleSuggestions = (): void => {
    if (this.#effectiveDisabled) {
      return;
    }
    if (this.expanded) {
      this.#closeList();
    } else {
      this.#input?.focus();
      this.#openList();
    }
  };

  render() {
    const text = localizer(this.host, 'ki-time-input');
    const messages = {
      help: [fieldText(this.helpText), fieldText(this.timeZone)].filter(Boolean).join(' · '),
      error: this.shownError,
    };
    const active = this.slots[this.activeIndex];
    const selected = parseCanonicalTime(this.value);
    return (
      <div class="root">
        <label
          part="label"
          htmlFor={inputId}
          {...(this.labelHidden && { class: 'visually-hidden' })}
        >
          {this.label}
        </label>
        <div part="field">
          <slot name="start" />
          <input
            id={inputId}
            part="input"
            role="combobox"
            type="text"
            autocomplete="off"
            ref={(element) => {
              this.#input = element;
            }}
            value={this.draft}
            required={this.required}
            disabled={this.#effectiveDisabled}
            aria-controls={listId}
            aria-expanded={this.expanded ? 'true' : 'false'}
            aria-activedescendant={
              this.expanded && active !== undefined ? slotId(active) : undefined
            }
            aria-describedby={fieldDescribedBy(messages)}
            aria-invalid={fieldInvalid(messages)}
            onInput={this.#handleInput}
            onChange={stopChange}
            onBlur={this.#handleBlur}
            onKeyDown={this.#handleKeyDown}
          />
          <button
            type="button"
            part="trigger"
            tabindex="-1"
            aria-label={text('pickerLabel', this.pickerLabel)}
            aria-haspopup="listbox"
            aria-expanded={String(this.expanded)}
            disabled={this.#effectiveDisabled}
            onMouseDown={keepListFocus}
            onClick={this.#toggleSuggestions}
          >
            <ki-icon name="clock" />
          </button>
        </div>
        <FieldMessage {...messages} />
        <div
          id={listId}
          part="listbox"
          role="listbox"
          tabindex="-1"
          popover="manual"
          hidden={!this.expanded}
          ref={(element) => {
            this.#list = element;
          }}
          aria-label={text('listLabel', this.listLabel)}
          onMouseDown={keepListFocus}
        >
          {this.expanded &&
            this.slots.map((time, index) => (
              // Keyboard selection is handled by the combobox through aria-activedescendant.
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <div
                key={time}
                id={slotId(time)}
                part="option"
                role="option"
                tabindex="-1"
                aria-selected={time === selected ? 'true' : 'false'}
                data-highlighted={index === this.activeIndex ? 'true' : 'false'}
                onClick={() => {
                  this.#selectSlot(time);
                }}
              >
                {this.#locale.format(time)}
                {time === selected && <ki-icon name="check" size="sm" />}
              </div>
            ))}
        </div>
      </div>
    );
  }
}
