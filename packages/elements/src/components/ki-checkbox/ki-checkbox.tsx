import {
  AttachInternals,
  Build,
  Component,
  forceUpdate,
  Element,
  Event,
  type EventEmitter,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { earlyCheckedEdit } from '../../utils/early-checked-edit';
import { afterCanceledClick } from '../../utils/after-canceled-click';
import { preventMultiClickSelection } from '../../utils/prevent-multi-click-selection';
import { checkboxGroupFor, checkboxGroupOptions } from '../../utils/checkbox-group-context';
import {
  FieldMessage,
  fieldDescribedBy,
  fieldInvalid,
  fieldText,
  fieldValidationMessage,
} from '../../utils/field-message';
import { forwardHostClick } from '../../utils/host-click';
import { LabelHint } from '../../utils/label-hint';
import { watchDefaultSlot } from '../../utils/slot-content';
import { checkboxFormValue } from './ki-checkbox.form';

export type KiCheckboxSize = 'sm' | 'md' | 'lg';

/**
 * A form-associated checkbox for selecting independent options.
 *
 * Like a native field, it answers `checkValidity()`, `reportValidity()`,
 * `setCustomValidity(message)`, `validity`, `validationMessage` and
 * `willValidate` synchronously on a defined custom element.
 *
 * @whenToUse selecting one or more independent options that a form submits
 * later, including a "select all" parent that presents partial selection with
 * `indeterminate`. Always provide a visible label in the default slot.
 * @whenNotToUse a single mutually exclusive choice, an immediate on/off
 * effect, triggering an action, or unlabeled/icon-only usage.
 *
 * @slot - Visible label content. This is the accessible name source and a
 * native activation surface.
 * @part control - Visual checkbox box, border, focus ring and currentColor marks.
 * @part error - Error line shown in place of the help text while the checkbox is
 * invalid after the person toggled it or submitted; a polite live region, starting
 * with a decorative error symbol.
 * @part help - Help line under the checkbox, read as its description.
 * @part label - Label wrapper around the default slot.
 * @part label-hint - The `label-hint` text after the slotted label, inside the label
 * wrapper and part of the accessible name; rendered only while a hint is set.
 * @event change - Fired once after a user toggle (pointer, slotted label or Space)
 * commits, composed across the shadow boundary; `checked` is already current
 * when listeners run. `click()` from a script, or a page `<label>` for the
 * checkbox, toggles it like a native checkbox: one `input`, then one `change`. When to use: react to the committed selection. When NOT
 * to use: do not expect it for programmatic `checked` writes, which are silent.
 */
@Component({
  tag: 'ki-checkbox',
  styleUrls: ['../../utils/field-message.css', '../../utils/label-hint.css', 'ki-checkbox.css'],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiCheckbox {
  @AttachInternals() private readonly internals!: ElementInternals;

  @Element() private readonly host!: HTMLElement;

  /**
   * Live binary selection state. User activation by pointer, slotted label or
   * Space toggles it with native checkbox parity and emits composed `input`
   * before composed `change`. Programmatic assignment is silent.
   * When NOT to use: do not treat this reflected attribute as a native
   * `defaultChecked`; reset uses the baseline captured at form association.
   *
   * @default false
   */
  @Prop({ reflect: true, mutable: true }) checked = false;

  /**
   * Let the application commit user proposals by writing `checked`. The app also
   * owns `indeterminate` in this mode. Use this when committing after a save.
   * @catalogExclude Controlled activation requires an application event handler.
   */
  @Prop({ reflect: true }) controlled?: boolean = false;

  /**
   * Reports the committed and proposed checked values before a user toggle.
   * In controlled mode the app can accept the proposal by writing `checked`.
   * Programmatic writes and form resets are silent.
   */
  @Event({ eventName: 'ki-activate', bubbles: true, composed: true, cancelable: false })
  private readonly kiActivate!: EventEmitter<{ current: boolean; proposed: boolean }>;

  /**
   * Presentation-only mixed state. It renders the dash mark, is forwarded to
   * the internal native input for mixed assistive-technology exposure, and
   * never changes the submitted value. A user toggle clears it and removes the
   * reflected attribute in default mode.
   * When NOT to use: do not submit or persist `indeterminate` as a third
   * value; model data remains binary through `checked`.
   *
   * @default false
   */
  @Prop({ reflect: true, mutable: true }) indeterminate = false;

  /**
   * Token-backed size: the box is 18, 20 or 24px in onmars. `sm` also takes
   * the smaller label (13/20, 8px away); `md` and `lg` keep the 15px label.
   * The pointer target never drops under 24px. An unrecognized value matches
   * no style rule and keeps the medium metrics.
   * When to use: match the size of the text and controls around it.
   * When NOT to use: do not pick a smaller size to fit a dense region or a
   * larger one for touch; declare `data-ki-density` on the region instead,
   * which composes with every size.
   *
   * @default 'md'
   */
  @Prop({ reflect: true }) size: KiCheckboxSize = 'md';

  /**
   * Prevents activation, removes the checkbox from keyboard reach, exposes the
   * unavailable state, and excludes it from form data.
   * When NOT to use: do not use disabled for validation errors or pending
   * state.
   *
   * @default false
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Requires the checkbox to be checked before form submission can proceed.
   * The invalid appearance appears after a blocked submission attempt or an
   * invalidating user toggle, never on initial render.
   * When NOT to use: do not use required to express group-level rules; compose
   * those at the form/application layer.
   *
   * @default false
   */
  @Prop({ reflect: true }) required = false;

  /**
   * Form-data key contributed when the checkbox is checked. A
   * `ki-checkbox-group` with a form-data key of its own replaces it.
   * When NOT to use: omit when the checkbox should not submit a value.
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * Form-data value paired with `name` when checked. If omitted, the submitted
   * value is `on`, matching native checkbox behavior.
   * When NOT to use: do not encode the unchecked state here; unchecked
   * checkboxes contribute no form entry.
   */
  @Prop({ reflect: true }) value?: string;

  /**
   * Short text shown after the slotted label and read with it as part of the
   * checkbox name, so people know before submitting whether they must check
   * it: "(required)" on a consent the form cannot do without, "(optional)"
   * on one it can, in the page's own language. It changes no validation; set
   * `required` for that, and keep the two consistent.
   * When NOT to use: do not put what checking it commits to in it (use
   * `help-text`), errors (use `error-text`), or a repeat of the label.
   */
  @Prop({ reflect: true }) labelHint?: string;

  /**
   * One line of help under the checkbox, read with it as its description:
   * what checking it means or commits to.
   * When NOT to use: do not repeat the label, and do not use it for error
   * messages; use `error-text`.
   */
  @Prop({ reflect: true }) helpText?: string;

  /**
   * Message shown in place of the help text once a `required` checkbox is
   * left unchecked, and its `validationMessage`. Say what checking it means
   * ("Accept the terms to continue"). Without it the browser's own message
   * shows, in the browser's language. An error set with `custom-error` or
   * `setCustomValidity` outranks it.
   * When NOT to use: do not use it for server-side or cross-field errors; set
   * `custom-error` or call `setCustomValidity` for those.
   */
  @Prop({ reflect: true }) errorText?: string;

  /**
   * An error of the application's own, such as a server-side verdict on the
   * submitted answer ("This plan needs a signed contract"). While it holds
   * text the checkbox is invalid, blocks its form, shows the text in place of
   * the help text at once and is announced as invalid. It stops counting when
   * the person toggles the checkbox, or when the form is reset, so it never
   * blocks the corrected answer. It outranks `error-text` and an error set
   * with `setCustomValidity`.
   * When to use: report a verdict from a declarative spec, a live update or a
   * framework binding. Remove it when a new attempt starts.
   * When NOT to use: do not use it for a `required` checkbox left unchecked;
   * `error-text` words that. Inside a `ki-checkbox-group`, set it on the
   * group. Setting the same text again while the prop still holds it shows
   * nothing: remove it first, then set it again.
   */
  @Prop({ reflect: true }) customError?: string;

  @State() private formDisabled = false;
  // Mirrors the `user-invalid` custom state, which a render cannot observe.
  @State() private userInvalid = false;
  // The validation message last handed to ElementInternals (D4).
  @State() private message = '';

  private input: HTMLInputElement | undefined;
  private resetBaseline = false;
  private earlyDefaultChecked: boolean | undefined;
  private releaseHostClick: (() => void) | undefined;

  /** Whether the default slot holds label content. */
  @State() private hasLabel = false;

  private releaseLabel: (() => void) | undefined;

  private get effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled || Boolean(checkboxGroupFor(this.host)?.disabled);
  }

  // The application's own error (setCustomValidity); '' when none. It is
  // reapplied on every validity sync, so the control's own revalidation never
  // drops it.
  private customValidity = '';

  // Whether the person's toggle or a form reset withdrew `custom-error`.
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
   * Validation message for the current validity state: the browser's, or the
   * error set with `setCustomValidity`. Empty when the control is valid.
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

  connectedCallback(): void {
    // `host.click()` and a page <label> for the checkbox toggle it, as on a
    // native checkbox (S23).
    this.releaseHostClick?.();
    this.releaseHostClick = forwardHostClick(this.host, () => this.input);
    this.releaseLabel?.();
    this.releaseLabel = watchDefaultSlot(this.host, (filled) => {
      this.hasLabel = filled;
    });
    if (this.input) this.syncGroupState();
  }

  private componentWillLoad(): void {
    if (!Build.isBrowser) return;
    const input = this.host.shadowRoot?.querySelector('input');
    const edit = earlyCheckedEdit(input, this.checked);
    if (edit === undefined) return;
    this.earlyDefaultChecked = this.resetBaseline = this.checked;
    this.customErrorWithdrawn = true;
    this.checked = edit;
  }

  componentDidLoad(): void {
    checkboxGroupOptions.set(this.host, this.syncGroupState);
    this.syncGroupState();
    checkboxGroupFor(this.host)?.optionChanged(this.host);
  }

  private readonly syncGroupState = (): void => {
    const group = checkboxGroupFor(this.host);
    this.setState('fieldset-disabled', this.formDisabled || Boolean(group?.disabled));
    this.syncInputState();
    this.syncFormValue();
    this.syncValidity();
  };

  disconnectedCallback(): void {
    this.releaseHostClick?.();
    this.releaseHostClick = undefined;
    this.releaseLabel?.();
    this.releaseLabel = undefined;
  }

  @Watch('checked')
  protected checkedChanged(): void {
    if (this.input) {
      this.input.checked = this.checked;
    }
    this.syncFormValue();
    this.syncValidity();
    this.syncUserInvalidState(false);
    checkboxGroupFor(this.host)?.optionChanged(this.host);
  }

  @Watch('indeterminate')
  protected indeterminateChanged(): void {
    if (this.input) {
      this.input.indeterminate = this.indeterminate;
    }
  }

  @Watch('disabled')
  @Watch('required')
  protected inputConstraintChanged(): void {
    this.syncFormValue();
    this.syncInputState();
    this.syncValidity();
    // Relaxing a constraint (e.g. required -> false) that makes the control
    // valid must also drop the user-invalid affordance; syncValidity only does
    // so on the disabled path (codex review).
    this.syncUserInvalidState(false);
  }

  @Watch('value')
  protected valueChanged(): void {
    this.syncFormValue();
    checkboxGroupFor(this.host)?.optionChanged(this.host);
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

  formAssociatedCallback(): void {
    this.resetBaseline = this.earlyDefaultChecked ?? this.checked;
    this.earlyDefaultChecked = undefined;
    this.syncFormValue();
    this.syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncGroupState();
  }

  formResetCallback(): void {
    if (checkboxGroupFor(this.host)) return;
    this.customErrorWithdrawn = true;
    this.checked = this.resetBaseline;
    this.syncInputState();
    this.syncFormValue();
    this.syncValidity();
    this.setUserInvalid(false);
  }

  private readonly setInput = (input?: HTMLInputElement): void => {
    this.input = input;
    this.syncInputState();
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (this.effectiveDisabled) return;
    const detail = { current: this.checked, proposed: !this.checked };
    if (this.controlled) {
      // Native checkbox preactivation toggles checked and clears mixed before
      // click. Restore both now and let the app write after native rollback.
      this.syncInputState();
      afterCanceledClick(event, () => {
        this.kiActivate.emit(detail);
      });
      return;
    }
    this.kiActivate.emit(detail);
  };

  private readonly handleChange = (): void => {
    this.syncFromInput();
    this.syncUserInvalidState(true);
    this.host.dispatchEvent(new globalThis.Event('change', { bubbles: true, composed: true }));
  };

  private readonly handleInput = (): void => {
    this.syncFromInput();
  };

  private syncFromInput(): void {
    if (!this.input) {
      return;
    }

    // One toggle fires `input` and then `change`: withdraw on the first only,
    // so an error the application sets while hearing `input` stands.
    if (this.checked !== this.input.checked) {
      this.customErrorWithdrawn = true;
    }
    this.checked = this.input.checked;
    this.indeterminate = false;
    this.syncFormValue();
    this.syncValidity();
  }

  private readonly handleInvalid = (): void => {
    this.syncValidity();
    this.setUserInvalid(true);
  };

  @Listen('invalid')
  protected hostInvalid(): void {
    this.handleInvalid();
  }

  private syncInputState(): void {
    if (!this.input) {
      return;
    }

    this.input.checked = this.checked;
    this.input.indeterminate = this.indeterminate;
    this.input.disabled = this.effectiveDisabled;
    this.input.tabIndex = this.effectiveDisabled ? -1 : 0;
    this.input.required = this.required && !checkboxGroupFor(this.host);
    this.input.value = this.value ?? 'on';
  }

  private syncFormValue(): void {
    // Exactly one submission path: a named group submits the selection, and
    // an option of an unnamed one submits under its own name.
    const formValue =
      this.effectiveDisabled || checkboxGroupFor(this.host)?.named()
        ? null
        : checkboxFormValue(this.checked, this.value);
    this.internals.setFormValue(formValue);
  }

  private syncValidity(): void {
    if (!Build.isBrowser) return;
    const customError = this.customErrorWithdrawn ? '' : fieldText(this.customError);
    const applicationError = customError || this.customValidity;
    this.input?.setCustomValidity(applicationError);
    if (!this.input || this.effectiveDisabled || checkboxGroupFor(this.host)) {
      this.internals.setValidity({});
      this.message = '';
      this.setUserInvalid(false);
      return;
    }

    this.internals.setValidity(
      this.input.validity,
      fieldValidationMessage(applicationError, this.errorText, this.input.validationMessage),
      this.input,
    );
    this.message = this.internals.validationMessage;
    // A custom error shows at once, without a toggle or a submission (D2).
    if (customError !== '') {
      this.setUserInvalid(true);
    }
  }

  private syncUserInvalidState(fromUserToggle: boolean): void {
    if (!this.input || checkboxGroupFor(this.host)) {
      return;
    }

    if (this.input.validity.valid) {
      this.setUserInvalid(false);
    } else if (fromUserToggle) {
      this.setUserInvalid(true);
    }
  }

  private setUserInvalid(invalid: boolean): void {
    this.setState('user-invalid', invalid);
    this.userInvalid = invalid;
  }

  private setState(name: string, enabled: boolean): void {
    if (name === 'user-invalid') {
      this.host.classList.toggle('ki-user-invalid', enabled);
    }

    if (enabled) {
      this.internals.states.add(name);
    } else {
      this.internals.states.delete(name);
    }
  }

  @Watch('aria-label')
  private hostLabelChanged(): void {
    // The native control owns the accessible name inside the shadow root.
    forceUpdate(this.host);
  }

  render() {
    const labelHint = fieldText(this.labelHint);
    let error = this.userInvalid ? this.message : '';
    if (!Build.isBrowser && !this.effectiveDisabled && !checkboxGroupFor(this.host))
      error = fieldText(this.customError);
    const messages = { help: fieldText(this.helpText), error };
    return [
      <label htmlFor="ki-checkbox-control">
        <input
          id="ki-checkbox-control"
          aria-label={this.host.getAttribute('aria-label') ?? undefined}
          ref={this.setInput}
          type="checkbox"
          tabIndex={this.effectiveDisabled ? -1 : 0}
          checked={this.checked}
          disabled={this.effectiveDisabled}
          required={this.required && !checkboxGroupFor(this.host)}
          value={this.value ?? 'on'}
          aria-describedby={fieldDescribedBy(messages)}
          aria-invalid={fieldInvalid(messages)}
          onClick={this.handleClick}
          onInput={this.handleInput}
          onChange={this.handleChange}
        />
        <span part="control" aria-hidden="true">
          <svg class="mark mark-check" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M4 9.5 7.5 13 14 5" stroke="currentColor" />
          </svg>
          {/* The mixed-state dash is an 8 by 2 rounded rectangle centered in the 18px box. */}
          <svg class="mark mark-dash" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M5 9h8" stroke="currentColor" />
          </svg>
        </span>
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- The native input owns activation. This handler controls selection. */}
        <span
          part="label"
          hidden={!this.hasLabel && !labelHint}
          onMouseDown={preventMultiClickSelection}
        >
          {/* The slotted label keeps its own inline flow in one wrapper, so a
              hint beside it (spec 047) lays out two items, not one per
              slotted node. */}
          <span class="label-text">
            <slot />
          </span>
          <LabelHint hint={labelHint} />
        </span>
      </label>,
      <FieldMessage {...messages} />,
    ];
  }
}
