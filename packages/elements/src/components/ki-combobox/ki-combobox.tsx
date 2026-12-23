import { dispatchFormCommit } from '../../utils/native-form-events';
import {
  Build,
  AttachInternals,
  Component,
  Element,
  Event,
  type EventEmitter,
  Host,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';

import '../../../icons/x.js';
import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import { setOverlayOpen } from '../../utils/anchored-overlay';
import { childDisabled, childValue } from '../../utils/child-props';
import { FieldMessage } from '../../utils/field-message';
import { submitImplicitly } from '../../utils/implicit-submit';
import {
  type ComboboxFilter,
  namedChoice,
  normalizedValues,
  sameSelection,
} from './ki-combobox.options';

import { chooseComboboxValue, comboboxChoices } from './ki-combobox.selection.js';
import { localizer, watchLocale } from '../../utils/locale';

interface Option {
  id: string;
  value: string;
  label: string;
  disabled?: boolean;
  description?: string | undefined;
  start?: Element[];
}

type Choice = Option & { match?: readonly [number, number] };

const OPTION_TAG = ['ki', 'option'].join('-');

type ComboboxText =
  | 'addLabel'
  | 'emptyLabel'
  | 'loadingLabel'
  | 'removeLabel'
  | 'resultCountLabel'
  | 'resultOneLabel';

/**
 * An editable, form-associated combobox with local or remote filtering,
 * single or multiple selection, and optional free entry.
 *
 * @whenToUse choose from a long list of options, let people search an option
 * source, or allow multiple selections that remain visible as tags.
 * @whenNotToUse use a select-only control for a short closed set or a plain
 * text field for unrestricted input with no choices.
 * @slot - Declarative ki-option children. Supply unique values and a human-readable label.
 * @part label - Visible label of the field and its listbox.
 * @part field - Container for the text input and selected tags.
 * @part input - Native text input with the combobox role.
 * @part listbox - Floating listbox surface.
 * @part option - A mirrored choice row.
 * @part description - An option's secondary text.
 * @part tag - A selected value in multiple mode.
 * @part remove - A native button that removes a selected tag.
 * @part help - Help below the field.
 * @part error - Polite error message shown after failed validation.
 * @event input - Composed input when the user changes the committed selection.
 * @event change - Composed event after a user changes the committed selection.
 * Read the committed value from the host.
 * @catalogAction change
 */
@Component({
  tag: 'ki-combobox',
  styleUrls: ['../../utils/field-message.css', 'ki-combobox.css', '../../utils/label-hidden.css'],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiCombobox {
  @Element() private readonly host!: HTMLElement;
  @AttachInternals() private readonly internals!: ElementInternals;

  /** Visible label and accessible name. Supply it even when placeholder text is also set. */
  @Prop() label!: string;

  /**
   * Hides the label visually while keeping it as the field's accessible name.
   * When to use: the layout already identifies the field, such as a table filter.
   *
   * @default false
   */
  @Prop({ reflect: true }) labelHidden?: boolean = false;

  /** Hint shown in the text input when it is empty. */
  @Prop() placeholder = '';

  /** Guidance shown below the field and read as its description. */
  @Prop() helpText?: string;

  /** Message used when a required selection is missing, in place of the browser's message. A `custom-error` outranks it. */
  @Prop() errorText?: string;

  /**
   * An error of the application's own, such as a server-side verdict on the
   * submitted choice ("Ana is on leave this week"). While it holds text the
   * field is invalid, blocks its form, shows the text in place of the help
   * text at once and is announced as invalid. It stops counting when the
   * person commits another selection (choosing, removing or clearing a
   * choice; typing filter text is not a change), or when the form is reset,
   * so it never blocks the corrected answer. It outranks `error-text`.
   * When to use: report a verdict from a declarative spec, a live update or a
   * framework binding. Remove it when a new attempt starts.
   * When NOT to use: do not use it for a `required` field left without a
   * choice; `error-text` words that. Setting the same text again while the
   * prop still holds it shows nothing: remove it first, then set it again.
   */
  @Prop() customError?: string;

  /** Form-data key. Multiple choices contribute one entry each under this name. */
  @Prop({ reflect: true }) name?: string;

  /**
   * Committed value. Use a string for single selection and an array of strings
   * for multiple selection. In HTML and catalog specs, encode multiple values
   * as a JSON array string in the value attribute, or supply one literal value.
   * Assign a new array to change multiple selections programmatically.
   */
  @Prop({ mutable: true }) value: string | string[] = '';

  /** Enables ordered multiple selection and renders selected values as tags. */
  @Prop({ reflect: true }) multiple = false;

  /** Offers to add trimmed query text when no known or selected choice already matches it. */
  @Prop({ reflect: true }) allowCustom = false;

  /** Filters by label. Set to none when the application provides results from a remote search. */
  @Prop() filter: ComboboxFilter = 'contains';

  /** Replaces visible options with a loading indicator while a search is pending. */
  @Prop({ reflect: true }) loading = false;

  /** Requires a committed choice to submit the form. */
  @Prop({ reflect: true }) required = false;

  /** Disables editing, navigation and form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Localizable free-entry offer. {text} is replaced by the trimmed query. */
  @Prop() addLabel = 'Add “{text}”';

  /** Localizable removal button label. {label} is replaced by the selected label. */
  @Prop() removeLabel = 'Remove {label}';

  /** Localizable status while waiting for a result set. */
  @Prop() loadingLabel = 'Loading results';

  /** Localizable status when there are no choices to display. */
  @Prop() emptyLabel = 'No results';

  /** Localizable status for one available choice. */
  @Prop() resultOneLabel = '1 result';

  /** Localizable status for several choices. {count} is replaced by the result count. */
  @Prop() resultCountLabel = '{count} results';

  /** Reports a raw text edit in `detail.value`. Listen to it to request remote results. */
  @Event({ eventName: 'ki-input', bubbles: true, composed: true, cancelable: false })
  queryInput!: EventEmitter<{ value: string }>;

  @State() private options: Option[] = [];
  @State() private query: string | undefined;
  @State() private open = false;
  @State() private activeId: string | undefined;
  @State() private formDisabled = false;
  @State() private userInvalid = false;

  private input: HTMLInputElement | undefined;
  private listbox: HTMLElement | undefined;
  private initialValue: string | string[] = '';
  private selectedLabels = new Map<string, string>();
  private observer?: MutationObserver;
  private requiredMessage?: string;
  // Whether the person's committed selection or a form reset withdrew `custom-error`.
  private customErrorWithdrawn = false;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.observer = new MutationObserver(() => {
      this.readOptions();
    });
    this.observer.observe(this.host, {
      childList: true,
      characterData: true,
      attributes: true,
      subtree: true,
    });
    this.readOptions();
  }

  componentWillLoad(): void {
    this.initialValue = Array.isArray(this.value) ? [...this.value] : this.value;
    this.syncForm();
  }

  componentDidLoad(): void {
    this.syncForm();
  }

  componentDidRender(): void {
    setOverlayOpen(this.listbox, this.open);
    if (this.activeId) {
      this.host.shadowRoot?.getElementById(this.activeId)?.scrollIntoView({ block: 'nearest' });
    }
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.dismiss();
  }

  private get unavailable(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get selected(): string[] {
    return Array.isArray(this.value) ? this.value : normalizedValues(this.value, this.multiple);
  }

  private get committedText(): string {
    if (this.multiple) return '';
    const [value] = this.selected;
    return value === undefined ? '' : this.labelFor(value);
  }

  private get choices(): Choice[] {
    return comboboxChoices(
      this.options,
      this.query ?? '',
      this.filter,
      this.selected,
      this.allowCustom ? this.t('addLabel') : undefined,
      this.loading,
    );
  }

  private labelFor(value: string): string {
    return this.selectedLabels.get(value) ?? value;
  }

  private readOptions(): void {
    const options: Option[] = [];
    const values = new Set<string>();
    for (const child of Array.from(this.host.children)) {
      if (child.localName !== OPTION_TAG) continue;
      const start: Element[] = [];
      let text = '';
      for (const node of child.childNodes) {
        if (node instanceof globalThis.Element && node.slot) {
          if (node.slot === 'start') start.push(node);
        } else if (node.nodeType !== Node.COMMENT_NODE) {
          text += node.textContent ?? '';
        }
      }
      const label = text.trim();
      const value = childValue(child) ?? label;
      if (values.has(value)) continue;
      values.add(value);
      const description =
        (child as { description?: string }).description ?? child.getAttribute('description');
      options.push({
        id: `choice-${String(options.length)}`,
        label: label || value,
        value,
        description: description?.trim(),
        disabled: childDisabled(child),
        start,
      });
    }
    this.options = options;
    this.activeId = undefined;
    this.rememberLabels();
  }

  private rememberLabels(): void {
    const prior = this.selectedLabels;
    const selected = this.selected;
    this.selectedLabels = new Map(
      selected.map((value) => [
        value,
        this.options.find((option) => option.value === value)?.label ?? prior.get(value) ?? value,
      ]),
    );
  }

  @Watch('multiple')
  @Watch('value')
  @Watch('name')
  @Watch('required')
  @Watch('disabled')
  @Watch('errorText')
  protected syncForm(): void {
    const values = normalizedValues(this.value, this.multiple);
    const next = this.multiple ? values : (values[0] ?? '');
    const current = this.value;
    const changed = Array.isArray(next)
      ? !Array.isArray(current) || !sameSelection(next, current)
      : next !== current;
    if (changed) {
      this.value = next;
      return;
    }
    this.rememberLabels();

    if (this.unavailable) {
      this.dismiss();
      this.internals.setFormValue(null);
      this.internals.setValidity({});
      return;
    }

    let submitted: string | FormData | null = values[0] ?? null;
    if (this.multiple) {
      submitted = new FormData();
      if (this.name) {
        for (const value of values) submitted.append(this.name, value);
      }
    }
    this.internals.setFormValue(submitted);

    const valueMissing = this.required && values.length === 0;
    if (valueMissing && this.requiredMessage === undefined) {
      const donor = this.host.ownerDocument.createElement('input');
      donor.required = true;
      this.requiredMessage = donor.validationMessage;
    }
    const errorText = this.errorText?.trim() ?? '';
    const customError = this.customErrorWithdrawn ? '' : (this.customError?.trim() ?? '');
    const message = customError || (valueMissing ? errorText || (this.requiredMessage ?? '') : '');
    this.internals.setValidity(
      { valueMissing, customError: customError !== '' },
      message,
      this.input,
    );
    // A custom error shows at once, without a submission (D2).
    if (customError !== '') this.userInvalid = true;
  }

  @Watch('customError')
  protected customErrorChanged(): void {
    this.customErrorWithdrawn = false;
    this.syncForm();
  }

  /**
   * Validity of the field, as on a native form control: which constraint
   * fails, if any.
   * When NOT to use: do not read it to style the field; the field shows its
   * own invalid state after a blocked submission.
   */
  get validity(): ValidityState {
    return this.internals.validity;
  }

  /**
   * Validation message for the current validity state. Empty when the field
   * is valid.
   * When NOT to use: do not parse or localize the browser's message in
   * application code.
   */
  get validationMessage(): string {
    return this.internals.validationMessage;
  }

  /**
   * Whether the field takes part in constraint validation: false while it
   * is disabled, directly or through a fieldset.
   * When NOT to use: do not use it to test whether the field is disabled;
   * read `disabled` for that.
   */
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  /**
   * Answers at once whether the field satisfies `required` and carries no
   * `custom-error`, firing `invalid` when it does not, as a native field
   * does.
   * When NOT to use: use `reportValidity()` instead when the person should
   * see the problem.
   */
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  /**
   * Like `checkValidity()`, and when the field is invalid it shows its
   * message and the browser moves focus to it.
   * When NOT to use: do not call it on every keystroke; it interrupts the
   * person.
   */
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncForm();
  }

  formResetCallback(): void {
    this.customErrorWithdrawn = true;
    this.dismiss();
    this.userInvalid = false;
    this.value = normalizedValues(this.initialValue, this.multiple);
    this.syncForm();
  }

  @Listen('invalid')
  protected onInvalid(): void {
    this.userInvalid = true;
  }

  private dismiss(): void {
    this.open = false;
    this.activeId = undefined;
    this.query = undefined;
  }

  private openChoices(): void {
    if (!this.unavailable) this.open = true;
  }

  private commit(value: string[]): void {
    const previous = this.selected;
    this.value = this.multiple ? value : (value[0] ?? '');
    if (sameSelection(previous, this.selected)) {
      return;
    }
    this.customErrorWithdrawn = true;
    this.syncForm();
    dispatchFormCommit(this.host);
  }

  private choose(choice: Choice): void {
    if (this.unavailable || this.loading || choice.disabled) return;
    this.commit(chooseComboboxValue(this.selected, choice.value, this.multiple));
    if (this.multiple) {
      this.query = undefined;
      this.activeId = undefined;
    } else {
      this.dismiss();
    }
    this.input?.focus();
  }

  private remove(value: string): void {
    if (this.unavailable) return;
    this.commit(this.selected.filter((selection) => selection !== value));
    this.input?.focus();
  }

  private moveActive(direction: 1 | -1): void {
    const choices = this.choices.filter((choice) => !choice.disabled);
    const current = this.open ? choices.findIndex((choice) => choice.id === this.activeId) : -1;
    const next =
      current < 0
        ? direction > 0
          ? 0
          : choices.length - 1
        : Math.min(choices.length - 1, Math.max(0, current + direction));
    this.activeId = choices[next]?.id;
    this.openChoices();
  }

  /** Deleting the text of a single choice empties the field on leaving it. */
  private commitDeletion(): boolean {
    if (this.unavailable || this.multiple || this.query?.trim() !== '') return false;
    this.dismiss();
    this.commit([]);
    return true;
  }

  private resolveQuery(): void {
    if (this.query === undefined || this.commitDeletion()) return;
    const text = this.query.trim();
    const choices = text ? this.choices.filter(({ disabled }) => !disabled) : [];
    const known = choices.filter(({ id }) => id !== 'custom');
    const option =
      namedChoice(text, known, ({ label }) => label, !this.allowCustom) ??
      (this.filter === 'none'
        ? namedChoice(text, known, ({ value }) => value, false)
        : undefined) ??
      choices.find(({ id }) => id === 'custom');
    const selected = this.selected;
    this.dismiss();

    if (option && !selected.includes(option.value)) {
      this.commit(chooseComboboxValue(selected, option.value, this.multiple));
    }
  }

  private onEnter(event: KeyboardEvent): void {
    if (consumeRepeatedEnter(event)) return;
    // Before anything else reads the field: an implicit submission sends it.
    if (!this.activeId && this.commitDeletion() && this.input) this.input.value = '';
    if (this.loading && this.query !== undefined) {
      event.preventDefault();
      return;
    }
    const active = this.open && this.choices.find((choice) => choice.id === this.activeId);
    if (active) {
      event.preventDefault();
      this.choose(active);
      return;
    }

    const form = this.internals.form;
    if (
      form &&
      (!this.open || this.query !== undefined) &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      this.resolveQuery();
      // Submission handlers may inspect the editor before the next render.
      if (this.input) this.input.value = this.committedText;
      submitImplicitly(form, event);
    } else if (this.open) {
      event.preventDefault();
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.unavailable || event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Tab') {
      this.commitDeletion();
      this.dismiss();
    } else if (
      (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      event.preventDefault();
      this.moveActive(event.key === 'ArrowDown' ? 1 : -1);
    } else if (
      event.key === 'Escape' &&
      (this.open || this.query || (!this.multiple && this.value !== ''))
    ) {
      event.preventDefault();
      event.stopPropagation();
      if (this.open) {
        this.open = false;
        this.activeId = undefined;
      } else if (this.query) {
        this.query = '';
      } else {
        this.commit([]);
        this.query = undefined;
      }
    } else if (event.key === 'Enter') {
      this.onEnter(event);
    } else if (event.key === 'Backspace' && this.multiple && !this.input?.value) {
      const selected = this.selected;
      if (selected.length) {
        event.preventDefault();
        this.commit(selected.slice(0, -1));
      }
    }
  }

  private onInput(event: globalThis.Event): void {
    event.stopPropagation();
    if (this.unavailable || !(event.target instanceof HTMLInputElement)) return;
    this.query = event.target.value;
    this.activeId = undefined;
    this.openChoices();
    this.queryInput.emit({ value: this.query });
  }

  private renderOption(choice: Choice, selected: string[]) {
    const [start, end] = choice.match ?? [0, 0];
    const descriptionId = choice.description ? `${choice.id}-description` : undefined;
    const isSelected = selected.includes(choice.value);
    return (
      // DOM focus stays on the combobox. Its keyboard handler activates the active option.
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events
      <div
        key={choice.id}
        id={choice.id}
        part="option"
        role="option"
        tabindex="-1"
        aria-selected={String(isSelected)}
        aria-disabled={choice.disabled ? 'true' : undefined}
        aria-describedby={descriptionId}
        data-active={!choice.disabled && this.activeId === choice.id ? '' : undefined}
        onClick={() => {
          this.choose(choice);
        }}
      >
        {choice.start && choice.start.length > 0 ? (
          <span
            aria-hidden="true"
            inert
            ref={(element) => {
              const startContent = choice.start;
              if (element && startContent) {
                element.replaceChildren(...startContent.map((node) => node.cloneNode(true)));
              }
            }}
          />
        ) : null}
        <span class="choice-text">
          <span>
            {end > start
              ? [
                  choice.label.slice(0, start),
                  <mark>{choice.label.slice(start, end)}</mark>,
                  choice.label.slice(end),
                ]
              : choice.label}
          </span>
          {descriptionId && (
            <span id={descriptionId} part="description" aria-hidden="true">
              {choice.description}
            </span>
          )}
        </span>
      </div>
    );
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: ComboboxText): string {
    this.localized ??= localizer(this.host, 'ki-combobox');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-combobox');
    const selected = this.selected;
    const display = this.query ?? this.committedText;
    const choices = this.open ? this.choices : [];
    const active = choices.find((choice) => choice.id === this.activeId && !choice.disabled);
    const error = Build.isBrowser
      ? this.userInvalid
        ? this.internals.validationMessage
        : ''
      : this.unavailable
        ? ''
        : (this.customError?.trim() ?? '');
    const help = error ? '' : this.helpText?.trim();
    const count = choices.length;
    let status = '';
    if (this.open) {
      if (this.loading) status = this.t('loadingLabel');
      else if (count === 0) status = this.t('emptyLabel');
      else if (count === 1) status = this.t('resultOneLabel');
      else status = this.t('resultCountLabel').replace('{count}', String(count));
    }
    // Stable keys keep the input and live regions mounted during option updates.
    return (
      <Host key="combobox">
        <label
          key="label"
          id="label"
          part="label"
          htmlFor="input"
          {...(this.labelHidden && { class: 'visually-hidden' })}
        >
          {this.label}
        </label>
        <div key="field" part="field">
          {this.multiple &&
            selected.map((value) => {
              const label = this.labelFor(value);
              return (
                <span key={`tag-${value}`} part="tag">
                  {label}
                  <button
                    type="button"
                    tabIndex={0}
                    part="remove"
                    disabled={this.unavailable}
                    aria-label={this.t('removeLabel').replace('{label}', () => label)}
                    onClick={() => {
                      this.remove(value);
                    }}
                  >
                    <ki-icon name="x" />
                  </button>
                </span>
              );
            })}
          <input
            key="input"
            id="input"
            part="input"
            ref={(element) => {
              this.input = element;
              // Native edits can occur between renders with the same display value.
              if (element && element.value !== display) element.value = display;
            }}
            type="text"
            role="combobox"
            autocomplete="off"
            aria-autocomplete="list"
            aria-controls="choices"
            aria-expanded={String(this.open)}
            aria-activedescendant={active?.id}
            aria-required={this.required ? 'true' : undefined}
            aria-describedby={error ? 'error' : help ? 'help' : undefined}
            aria-invalid={error ? 'true' : undefined}
            disabled={this.unavailable}
            placeholder={this.placeholder}
            onInput={(event) => {
              this.onInput(event);
            }}
            onChange={(event) => {
              event.stopPropagation();
            }}
            onClick={() => {
              this.openChoices();
            }}
            onBlur={() => {
              this.commitDeletion();
              this.dismiss();
            }}
            onKeyDown={(event) => {
              this.onKeyDown(event);
            }}
          />
        </div>
        {h(FieldMessage, { help: help ?? '', error })}
        <div
          key="choices"
          id="choices"
          part="listbox"
          role="listbox"
          tabindex="-1"
          aria-labelledby="label"
          aria-multiselectable={this.multiple ? 'true' : undefined}
          aria-busy={this.loading ? 'true' : undefined}
          popover="manual"
          ref={(element) => {
            this.listbox = element;
          }}
          onMouseDown={(event) => {
            if (event.button === 0) event.preventDefault();
          }}
        >
          {this.open &&
            (count ? (
              choices.map((choice) => this.renderOption(choice, selected))
            ) : (
              <div
                part="option"
                role="option"
                aria-selected="false"
                aria-disabled="true"
                aria-label={this.loading ? this.t('loadingLabel') : this.t('emptyLabel')}
              >
                {this.loading ? (
                  <ki-spinner label={this.t('loadingLabel')} showLabel aria-hidden="true" />
                ) : (
                  this.t('emptyLabel')
                )}
              </div>
            ))}
        </div>
        <span key="status" class="status" role="status" aria-atomic="true">
          {status}
        </span>
        <div key="data" hidden>
          <slot key="options" />
        </div>
      </Host>
    );
  }
}
