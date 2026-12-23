import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import {
  AttrDeserialize,
  AttachInternals,
  Build,
  Component,
  Element,
  Host,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { onControlRelease, selectValueSequence } from '../../utils/controlled-property-release';
import { childDisabled, childValue } from '../../utils/child-props';
import {
  FieldMessage,
  fieldDescribedBy,
  fieldInvalid,
  fieldText,
  fieldValidationMessage,
} from '../../utils/field-message';
import { LabelHint } from '../../utils/label-hint';
import { isOutsideOverlay, setOverlayOpen } from '../../utils/overlay-popover';
import { extendTypeahead, typeaheadIndex } from '../../utils/typeahead';
import type { createManagedListbox } from './ki-select-managed-position';
import {
  optionLabelText,
  optionValue,
  type SelectOptionRecord,
  selectFormValue,
  selectValueMissing,
} from './ki-select.form';
import { keyIntent, moveHighlight, openHighlight } from './ki-select.keyboard';
import { findResetOption } from './ki-select.reset-option.mjs';
import {
  committableOption,
  reconcileSelection,
  selectRequest,
  type SelectState,
} from './ki-select.selection.js';

export type KiSelectSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

// React reads the selected option against the DOM committed by its children.
const selectFormValueKey = Symbol.for('kimen.select.form-value.v1');
const customErrorRevision = Symbol.for('kimen.select.custom-error-revision.v1');

type RosterOption = SelectOptionRecord & {
  identity: HTMLElement;
  id: string;
  language: { lang?: string; dir?: string };
  // The option's `end` slot content, mirrored into its row.
  end: Element[];
};

// What the listbox paints, in document order. The roster stays the flat list
// of options that navigation, typeahead and selection walk, so a heading or a
// rule is never a stop.
type ListItem = { kind: 'option'; option: RosterOption } | { kind: 'separator'; id: string };
type ListNode =
  | ListItem
  | {
      kind: 'group';
      id: string;
      label: string;
      language: { lang?: string; dir?: string };
      items: ListItem[];
    };

function languageOf(lang: string | null, dir: string | null): { lang?: string; dir?: string } {
  return {
    ...(lang === null ? {} : { lang }),
    ...(dir === null ? {} : { dir }),
  };
}

// The `ki-option` elements an assigned child contributes: itself, or the ones
// its group holds.
function optionElements(element: Element): HTMLElement[] {
  if (element.localName === 'ki-option') return [element as HTMLElement];
  return element.localName === 'ki-option-group'
    ? (Array.from(element.children).filter(
        (child) => child.localName === 'ki-option',
      ) as HTMLElement[])
    : [];
}

interface HighlightGeometry {
  row: HTMLElement;
  bounds: readonly number[];
  fullyVisible: boolean;
  partiallyVisible: boolean;
}

type CommitRequest =
  | { kind: 'value'; value: string | null | undefined; sequence: number }
  | { kind: 'choice'; option: HTMLElement };
interface CommitState {
  desired?: CommitRequest;
  reset?: {
    value: string | null;
    sequence: number;
    errorRevision: number;
    option: HTMLElement | null;
  };
  rosterChanged?: boolean;
}

/**
 * A form-associated select-only combobox for choosing one option from
 * declarative `ki-option` children.
 *
 * Like a native field, it answers `checkValidity()`, `reportValidity()`,
 * `setCustomValidity(message)`, `validity`, `validationMessage` and
 * `willValidate` synchronously on a defined custom element.
 *
 * On web, closed-state typeahead opens the list on the matching enabled option.
 * Typing refines the highlighted choice by prefix. Enter or Space commits it,
 * and so does Tab or Shift+Tab, which then moves focus on. Escape discards it.
 *
 * Options may sit under a `ki-option-group` heading. A heading is announced as
 * the name of its group and is never highlighted, chosen or matched by typeahead.
 * Grouping changes neither the order of the options nor their values.
 *
 * @whenToUse choose exactly one value from a known closed list, especially
 * when there are roughly five or more choices or space is limited.
 * @whenNotToUse `ki-radio-group` for a few always-visible choices,
 * `ki-input` for free or searchable text, `ki-checkbox`/`ki-switch` for
 * binary decisions, or multiselect and command menus.
 *
 * @slot - `ki-option` data children, optionally under `ki-option-group` headings and
 * with `ki-divider` rules between them. They do not paint; rows are mirrored.
 * @slot footer - A short note below the options, such as a footnote. It is not an
 * option and cannot be focused or chosen; the combobox reads it as part of its
 * description. Keep it to text.
 * @part label - Visible label and accessible-name source.
 * @part label-hint - The `label-hint` text after the label text, inside the label and
 * part of the accessible name of the combobox and its listbox; rendered only while a
 * hint is set.
 * @part trigger - Native button carrying the combobox role.
 * @part value - Displayed selection or placeholder.
 * @part indicator - Decorative dropdown indicator.
 * @part listbox - Popup listbox surface.
 * @part option - Mirrored option row rendered in this shadow root.
 * @part option-end - The end content of an option row, after its label.
 * @part group - A group of options under a heading, named by its heading.
 * @part group-label - The heading of a group; it is not an option.
 * @part separator - The rule a `ki-divider` draws between options.
 * @part footer - The note below the options.
 * @part help - Help line under the trigger, read as the combobox description.
 * @part error - Error line shown in place of the help text while the select is
 * invalid after the person chose or submitted; a polite live region, starting with
 * a decorative error symbol.
 * @event change - Fired once after the user commits a different option, composed
 * across the shadow boundary and preceded by `input`; `value` is already
 * current when listeners run. When to use: react to the committed choice.
 * When NOT to use: do not expect it for programmatic `value` writes, which
 * are silent.
 */
@Component({
  tag: 'ki-select',
  styleUrls: [
    '../../utils/field-message.css',
    '../../utils/label-hint.css',
    'ki-select.css',
    '../../utils/label-hidden.css',
  ],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiSelect {
  @Element() private readonly host!: HTMLElement & {
    [selectFormValueKey]?: string | null;
    [selectValueSequence]?: number;
    [customErrorRevision]?: number;
  };
  @AttachInternals() private readonly internals!: ElementInternals;

  /**
   * Visible label and accessible-name source for the combobox trigger.
   * When NOT to use: do not omit it; unlabeled selects are invalid usage.
   */
  @Prop({ reflect: true }) label!: string;

  /**
   * Short text shown after the label and read with it as part of the
   * combobox name, so people know before submitting whether to choose:
   * "(optional)" on the few optional fields of a mostly required form, or
   * "(required)" the other way round, in the page's own language. It changes
   * no validation; set `required` for that, and keep the two consistent.
   * When NOT to use: do not put instructions in it (use `help-text`), errors
   * (use `error-text`), or a repeat of the label.
   */
  @Prop({ reflect: true }) labelHint?: string;

  /**
   * Hides the label visually while keeping it as the field's accessible name.
   * When to use: the layout already identifies the field, such as a table filter.
   *
   * @default false
   */
  @Prop({ reflect: true }) labelHidden?: boolean = false;

  /**
   * Text shown while no option is selected.
   * When NOT to use: do not use it as a replacement for `label`.
   */
  @Prop({ reflect: true }) placeholder = '';

  /**
   * Token-backed trigger size (`--ki-select-{size}-*` tokens): the trigger is
   * 24, 32, 40, 48 or 56px tall in onmars, with its padding, radius, text and
   * indicator; the label and help text follow in three steps. The listbox
   * and its options keep their size. An unrecognized value matches no style
   * rule and keeps the medium metrics.
   * When to use: match the size of the fields around it.
   * When NOT to use: do not pick a smaller size to fit a dense region or a
   * larger one for touch; declare `data-ki-density` on the region instead,
   * which composes with every size.
   *
   * @default 'md'
   */
  @Prop({ reflect: true }) size: KiSelectSize = 'md';

  /**
   * Form-data key used when a selected option contributes its value.
   * When NOT to use: omit it when the select should not submit data.
   */
  @Prop({ reflect: true }) name?: string;

  // Keep a request until its option arrives. During custom element upgrade
  // this reads the application's own property before the value field below
  // initializes and Stencil installs its setter.
  private readonly upgradeValue = this.readUpgradeValue();
  private upgradeValueAttribute =
    this.upgradeValue === undefined ? null : this.host.getAttribute('value');

  /**
   * Live projection of the selected option value, or `""` when unselected.
   * An equal write preserves the selected option.
   * Otherwise the first matching `ki-option` is selected silently.
   * The attribute declares the initial and reset value.
   *
   * @default ''
   */
  @Prop({ mutable: true }) value = '';

  /**
   * Prevents opening, removes the trigger from keyboard reach, and excludes
   * the select from form submission.
   *
   * @default false
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Requires a non-empty submitted value. The platform validation message is
   * donated by a hidden native select.
   *
   * @default false
   */
  @Prop({ reflect: true }) required = false;

  /**
   * One line of help under the trigger, read with it as the combobox
   * description: what the choice decides. While an error shows, the error
   * takes its place.
   * When NOT to use: do not repeat the label, and do not use it for error
   * messages; use `error-text`.
   */
  @Prop({ reflect: true }) helpText?: string;

  /**
   * Message shown in place of the help text once a `required` select is left
   * without a choice, and its `validationMessage` ("Choose a country").
   * Without it the browser's own message shows, in the browser's language. An
   * error set with `custom-error` or `setCustomValidity` outranks it.
   * When NOT to use: do not use it for server-side or cross-field errors; set
   * `custom-error` or call `setCustomValidity` for those.
   */
  @Prop({ reflect: true }) errorText?: string;

  /**
   * An error of the application's own, such as a server-side verdict on the
   * submitted choice ("We do not ship there"). While it holds text the select
   * is invalid, blocks its form, shows the text in place of the help text at
   * once and is announced as invalid. It stops counting when the person
   * chooses another option, or when the form is reset, so it never blocks the
   * corrected answer. It outranks `error-text` and an error set with
   * `setCustomValidity`.
   * When to use: report a verdict from a declarative spec, a live update or a
   * framework binding. Remove it when a new attempt starts.
   * When NOT to use: do not use it for a `required` select left without a
   * choice; `error-text` words that. Setting the same text again while the
   * prop still holds it shows nothing: remove it first, then set it again.
   */
  @Prop({ reflect: true }) customError?: string;

  @State() private roster: RosterOption[] = [];
  @State() private list: ListNode[] = [];
  @State() private hasFooter = false;
  @State() private open = false;
  @State() private highlightedOption: HTMLElement | undefined;
  @State() private selection: SelectState<HTMLElement> = selectRequest(this.upgradeValue);
  @State() private formDisabled = false;
  @State() private userInvalid = false;
  // The validation message last handed to ElementInternals (D4).
  @State() private message = '';

  private readonly labelId = 'label';
  private readonly triggerId = 'trigger';
  private readonly listboxId = 'listbox';
  private readonly optionIds = new WeakMap<HTMLElement, string>();
  private nextOptionId = 0;
  private nextStructureId = 0;
  private revealRosterHighlight: HighlightGeometry | undefined;
  private mutationObserver: MutationObserver | undefined;
  private triggerElement?: HTMLButtonElement;
  private listboxElement?: HTMLElement;
  private markedActiveRow: HTMLElement | null = null;
  private listboxOverlay?: ReturnType<typeof createManagedListbox>;
  private pendingPosition:
    | Promise<{ createManagedListbox: typeof createManagedListbox }>
    | undefined;
  private donorElement?: HTMLSelectElement;
  private hadNativeSelect = false;
  private restoreNativeFocus = false;
  // True while `value` is written to project the selection, so the watch does
  // not take the projection for a new request and drop the pending one.
  private projecting = false;
  private committing: CommitState | undefined;
  private typed = '';
  private typedAt = 0;

  private get effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get navigating(): boolean {
    return this.open || this.pendingPosition !== undefined;
  }

  private get selectedIndex(): number {
    const selection = this.selection;
    return selection && 'identity' in selection
      ? this.roster.findIndex(({ identity }) => identity === selection.identity)
      : -1;
  }

  private get selectedOption(): RosterOption | null {
    return this.roster[this.selectedIndex] ?? null;
  }

  private get highlightedIndex(): number {
    return this.roster.findIndex(({ identity }) => identity === this.highlightedOption);
  }

  private get activeRow(): HTMLElement | null {
    const option = this.highlightedOption;
    const id = this.open && option ? this.optionIds.get(option) : undefined;
    return id ? (this.host.shadowRoot?.getElementById(id) ?? null) : null;
  }

  // The application's own error (setCustomValidity); '' when none. It is
  // reapplied on every validity sync, so the control's own revalidation never
  // drops it.
  private customValidity = '';

  // Whether the person's choice or a form reset withdrew `custom-error`.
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
   * the user's edits and form resets until `setCustomValidity('')` clears it.
   * When NOT to use: do not use it for `required` or other constraints the
   * control already enforces.
   */
  setCustomValidity(message: string): void {
    this.customValidity = message;
    this.syncValidity();
  }

  connectedCallback(): void {
    if (!Build.isBrowser) return;
    this.host.addEventListener('focusout', this.handleFocusOut);
    // Removal from the document hides a popover; a select moved while open
    // shows its list again where it lands. Only an explicit opening arms outside-pointer dismiss.
    if (this.open) this.showListbox(this.highlightedIndex);
    // disconnectedCallback released the options observer, and the options may
    // have changed while the select was out of the document: a select that is
    // moved (a keyed reorder, a drag between lists) connects again without
    // loading again. On the first connection the slot is not rendered yet:
    // componentDidLoad reads the options.
    this.reconcileRoster();
  }

  private componentWillLoad(): void {
    if (!Build.isBrowser) {
      this.reconcileRoster();
      return;
    }
    const root = this.host.shadowRoot;
    const native = root?.querySelector<HTMLSelectElement>('select:not(.validity-donor)');
    if (!native) return;
    this.hadNativeSelect = true;
    this.restoreNativeFocus = root?.activeElement === native;
    const defaultValue =
      Array.from(native.options).find((option) => option.hasAttribute('selected'))?.value ?? '';
    if (!this.effectiveDisabled && native.value !== defaultValue && defaultValue === this.value) {
      this.customErrorWithdrawn = true;
      this.requestValue(native.value);
      this.reconcileRoster();
    }
  }

  componentDidLoad(): void {
    if (!Build.isBrowser) return;
    onControlRelease(this.host, 'value', (sequence) => {
      this.requestValue(undefined, sequence);
    });
    Object.defineProperty(this.host, selectFormValueKey, {
      get: () => {
        // A later wrapper render must be able to replace a deferred request,
        // even while its value still matches the selection seen by listeners.
        if (this.committing?.desired) return undefined;
        const element = this.selectedOption?.identity;
        const slot = this.host.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
        return element && slot?.assignedElements({ flatten: true }).includes(element)
          ? optionValue(childValue(element), optionLabelText(element))
          : null;
      },
    });
    this.reconcileRoster();
    this.syncFooter();
    this.syncValidity();
    if (this.restoreNativeFocus) this.triggerElement?.focus({ preventScroll: true });
  }

  private componentDidRender(): void {
    if (!Build.isBrowser) return;
    this.syncDisclosureAttributes();
    const before = this.revealRosterHighlight;
    this.revealRosterHighlight = undefined;
    if (!before) return;
    const after = this.highlightGeometry();
    if (
      after &&
      !after.fullyVisible &&
      (after.row.id !== before.row.id ||
        after.bounds.some((edge, index) => edge !== before.bounds[index]))
    ) {
      after.row.scrollIntoView({ block: 'nearest' });
    }
  }

  disconnectedCallback(): void {
    if (!Build.isBrowser) return;
    this.pendingPosition = undefined;
    this.host.removeEventListener('focusout', this.handleFocusOut);
    document.removeEventListener('pointerdown', this.handleOutsidePointerDown);
    this.mutationObserver?.disconnect();
    this.listboxOverlay?.hide();
  }

  @Watch('value')
  protected valueChanged(nextValue: string): void {
    if (this.projecting) {
      return;
    }
    this.requestValue(nextValue);
  }

  // The client runtime calls this before Stencil drops equal writes. Before
  // the first render, keep only the latest request and leave internals alone.
  private captureSelectValueRequest(
    next: string | null | undefined,
    previous: string | undefined,
    sequence?: number,
  ): void {
    // Stencil wires the default into its setter during host registration,
    // before it attaches internals. Later writes can follow an undefined prop.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Stencil calls the hook during construction
    if (!this.internals || this.projecting) return;
    if (!this.listboxElement || sequence !== undefined) this.requestValue(next, sequence);
    else if (next === '' && next === previous) this.valueChanged(next);
    else if (next === previous) this.requestValue(next);
  }

  @AttrDeserialize('value')
  private readValueAttribute(value: string | null): string | null {
    // Upgrade replays the authored attribute after construction. Keep the
    // application's property write live and leave the attribute for reset.
    const authoredValue = this.upgradeValueAttribute;
    this.upgradeValueAttribute = null;
    if (authoredValue !== null && value === authoredValue) {
      const request = this.selection;
      return request && 'pending' in request ? request.pending : value;
    }

    // Stencil can drop attribute writes equal to the current projection.
    if (value === this.value) {
      if (this.listboxElement) this.requestValue(value);
      else this.captureSelectValueRequest(value, value);
    }
    return value;
  }

  @Watch('errorText')
  protected errorTextChanged(): void {
    this.syncValidity();
  }

  @Watch('customError')
  protected customErrorChanged(): void {
    this.host[customErrorRevision] = (this.host[customErrorRevision] ?? 0) + 1;
    this.customErrorWithdrawn = false;
    this.syncValidity();
  }

  @Watch('disabled')
  @Watch('required')
  protected stateAttributeChanged(): void {
    const disabled = this.effectiveDisabled;
    if (this.triggerElement) this.triggerElement.disabled = disabled;
    if (disabled) this.close();
    this.syncValidity();
  }

  @Listen('invalid')
  protected handleInvalid(): void {
    this.userInvalid = true;
  }

  formResetCallback(): void {
    this.requestReset(this.host.getAttribute('value'));
  }

  private requestReset(
    declaredValue: string | null,
    sequence = this.nextValueSequence(),
    errorRevision = this.host[customErrorRevision] ?? 0,
    option = this.resetOption(declaredValue ?? ''),
    replay = false,
  ): void {
    if (this.committing) {
      this.committing.reset = { value: declaredValue, sequence, errorRevision, option };
      delete this.committing.desired;
      return;
    }
    // A newer selection request supersedes the reset's value, while the
    // reset still withdraws the errors present when it was requested.
    if (errorRevision === (this.host[customErrorRevision] ?? 0)) {
      this.customErrorWithdrawn = true;
    }
    this.userInvalid = false;
    if (!replay && sequence !== this.host[selectValueSequence]) {
      this.syncValidity();
      return;
    }
    this.selection = option ? { identity: option } : selectRequest(declaredValue);
    this.reconcileRoster();
  }

  private resetOption(value: string): HTMLElement | null {
    const slot = this.host.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    return slot
      ? findResetOption(slot.assignedElements({ flatten: true }), value, true)
      : findResetOption(this.host.children, value);
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.stateAttributeChanged();
  }

  private readonly setTriggerRef = (element?: HTMLButtonElement): void => {
    if (element) {
      this.triggerElement = element;
      this.syncDisclosureAttributes();
    }
  };

  private readonly setListboxRef = (element?: HTMLElement): void => {
    if (element) {
      this.listboxElement = element;
    }
  };

  private readonly setDonorRef = (element?: HTMLSelectElement): void => {
    if (element) {
      this.donorElement = element;
      this.syncValidity();
    }
  };

  private readonly handleSlotChange = (): void => {
    this.reconcileRoster();
  };

  private syncFooter(): void {
    this.hasFooter = Array.from(this.host.children).some(
      (child) => child.getAttribute('slot') === 'footer',
    );
  }

  private readonly handleFooterSlotChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    this.hasFooter = slot.assignedNodes().length > 0;
  };

  private readonly handleTriggerClick = (): void => {
    if (this.effectiveDisabled) {
      return;
    }
    if (this.navigating) {
      this.close();
      return;
    }
    this.openWithHighlight(openHighlight(this.roster, this.selectedIndex));
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      this.effectiveDisabled ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey
    ) {
      return;
    }

    if (consumeRepeatedEnter(event)) return;
    if (event.key === ' ') startKeyboardPress(event);
    const intent = keyIntent(event.key, this.navigating);
    if (!intent) {
      return;
    }

    // Tab keeps its default, so focus moves on after the choice is committed.
    if (intent === 'tab') {
      if (this.activeRow) this.commit(this.highlightedOption);
      this.close();
      return;
    }
    event.preventDefault();

    if (intent === 'close') {
      this.close();
      return;
    }
    if (intent === 'type') {
      this.typeahead(event.key);
      return;
    }
    if (!this.navigating && intent !== 'first' && intent !== 'last') {
      this.handleTriggerClick();
      return;
    }
    if (intent === 'activate') {
      if (this.activeRow) this.commit(this.highlightedOption);
      return;
    }

    const index = moveHighlight(this.roster, this.highlightedIndex, intent);
    if (this.navigating) {
      this.highlight(index);
    } else {
      this.openWithHighlight(index);
    }
  };

  private readonly handleOutsidePointerDown = (event: PointerEvent): void => {
    if (isOutsideOverlay(event, this.host)) {
      this.close();
    }
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.contains(next)) {
      return;
    }
    this.close();
  };

  private reconcileRoster(request?: string | null): void {
    if (this.committing) {
      this.committing.rosterChanged = true;
      return;
    }
    const slot = this.host.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    if (Build.isBrowser && !slot) {
      if (request !== undefined) this.selection = selectRequest(request, this.selection);
      return;
    }
    const assigned = Build.isBrowser
      ? (slot?.assignedElements({ flatten: true }) ?? [])
      : Array.from(this.host.children);
    const options = assigned.flatMap(optionElements);
    if (
      request != null &&
      request === this.selectedOption?.value &&
      this.mutationObserver?.takeRecords().length === 0 &&
      options.length === this.roster.length &&
      this.roster.every(
        (option, index) =>
          option.identity === options[index] &&
          option.value === optionValue(childValue(option.identity), option.label) &&
          option.disabled === childDisabled(option.identity),
      )
    ) {
      return;
    }
    if (Build.isBrowser) {
      this.mutationObserver?.disconnect();
      this.mutationObserver = new MutationObserver(this.handleSlotChange);
    }

    const { list, roster } = this.readList(assigned);

    // Language and direction mirrors do not change navigation. Only an
    // inserted, removed, reordered, or relabelled row can arm a reveal here.
    if (
      this.open &&
      (roster.length !== this.roster.length ||
        roster.some((next, index) => {
          const previous = this.roster[index];
          return next.identity !== previous?.identity || next.label !== previous.label;
        }))
    ) {
      const geometry = this.highlightGeometry();
      if (geometry?.partiallyVisible) this.revealRosterHighlight ??= geometry;
    }
    this.roster = roster;
    this.list = list;

    const state =
      request === undefined ? this.selection : selectRequest(request, this.selection, this.roster);
    const resolved = reconcileSelection(this.roster, state);
    this.selection = resolved.state;
    this.projectValue(selectFormValue(resolved.option) ?? '');
    this.syncValidity();

    if (this.navigating) {
      const active = this.roster[this.highlightedIndex];
      if (active && !active.disabled) {
        this.syncDisclosureAttributes();
      } else {
        this.highlight(openHighlight(this.roster, this.selectedIndex));
      }
    }
  }

  private identify(element: HTMLElement, prefix: 'option' | 'group' | 'separator'): string {
    let id = this.optionIds.get(element);
    if (id === undefined) {
      const next = prefix === 'option' ? this.nextOptionId++ : this.nextStructureId++;
      id = `${prefix}-${String(next)}`;
      this.optionIds.set(element, id);
    }
    return id;
  }

  private rosterOption(element: HTMLElement): RosterOption {
    const label = optionLabelText(element).trim();
    const lang = element.getAttribute('lang');
    const dir = element.getAttribute('dir');
    this.mutationObserver?.observe(element, {
      attributeFilter: ['value', 'disabled', 'lang', 'dir'],
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    return {
      identity: element,
      id: this.identify(element, 'option'),
      label,
      language: languageOf(lang, dir),
      value: optionValue(childValue(element), label),
      disabled: childDisabled(element),
      end: Array.from(element.children).filter((child) => child.getAttribute('slot') === 'end'),
    };
  }

  // The painted list and the flat roster of its options, from the select's
  // data children: options, groups of options, and dividers between them.
  private readList(assigned: readonly Element[]): { list: ListNode[]; roster: RosterOption[] } {
    const roster: RosterOption[] = [];
    const items = (children: readonly Element[]): ListItem[] =>
      children.flatMap((child): ListItem[] => {
        if (child.localName === 'ki-option') {
          const option = this.rosterOption(child as HTMLElement);
          roster.push(option);
          return [{ kind: 'option', option }];
        }
        return child.localName === 'ki-divider'
          ? [{ kind: 'separator', id: this.identify(child as HTMLElement, 'separator') }]
          : [];
      });
    const list = assigned.flatMap((element): ListNode[] => {
      if (element.localName !== 'ki-option-group') return items([element]);
      const group = element as HTMLElement & { label?: string };
      // The group's own attributes and its options are watched together.
      this.mutationObserver?.observe(group, {
        attributeFilter: ['label', 'lang', 'dir'],
        attributes: true,
        childList: true,
      });
      return [
        {
          kind: 'group',
          id: this.identify(group, 'group'),
          label: (typeof group.label === 'string'
            ? group.label
            : (group.getAttribute('label') ?? '')
          ).trim(),
          language: languageOf(group.getAttribute('lang'), group.getAttribute('dir')),
          items: items(Array.from(group.children)),
        },
      ];
    });
    return { list, roster };
  }

  private readUpgradeValue(): string | undefined {
    if (!Object.hasOwn(this, 'value')) return undefined;
    const value = Reflect.get(this, 'value') as string | undefined;
    // A standalone pre-definition data property is first observable here.
    if (value !== undefined && this.host[selectValueSequence] === undefined) {
      this.nextValueSequence();
    }
    return value;
  }

  private nextValueSequence(): number {
    return (this.host[selectValueSequence] = (this.host[selectValueSequence] ?? 0) + 1);
  }

  private requestValue(
    value: string | null | undefined,
    sequence = this.nextValueSequence(),
  ): void {
    if (sequence !== this.host[selectValueSequence]) return;
    if (this.committing) {
      this.committing.desired = { kind: 'value', value, sequence };
      // Stencil stores the write before calling the watcher. Keep the
      // committed projection visible throughout both notifications.
      this.projectValue(selectFormValue(this.selectedOption) ?? '');
      return;
    }
    if (this.listboxElement) this.reconcileRoster(value ?? null);
    else this.selection = selectRequest(value, this.selection);
  }

  private projectValue(value: string): void {
    if (this.value === value) return;
    this.projecting = true;
    this.value = value;
    this.projecting = false;
  }

  private commit(target: HTMLElement | undefined): void {
    if (
      !target ||
      this.effectiveDisabled ||
      !this.open ||
      !this.listboxElement?.matches(':popover-open')
    )
      return;
    if (this.committing) {
      this.committing.desired = { kind: 'choice', option: target };
      return;
    }
    // The rendered row can outlive its light-DOM option until slotchange.
    this.reconcileRoster();
    const liveIndex = this.roster.findIndex(({ identity }) => identity === target);
    const option = committableOption(this.roster, liveIndex);
    if (!option) {
      this.triggerElement?.focus();
      return;
    }

    const changed = this.selectedIndex !== liveIndex;
    if (changed) {
      this.selection = { identity: option.identity };
      this.customErrorWithdrawn = true;
      this.projectValue(option.value);
      this.userInvalid = false;
      this.syncValidity();
    }
    const committing: CommitState = {};
    this.committing = committing;
    try {
      this.close();
      this.triggerElement?.focus();
      if (changed) {
        this.host.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        this.host.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      }
    } finally {
      this.committing = undefined;
      const { desired, reset, rosterChanged } = committing;
      if (reset) this.requestReset(reset.value, reset.sequence, reset.errorRevision, reset.option);
      if (desired?.kind === 'value') this.requestValue(desired.value, desired.sequence);
      else if (desired?.kind === 'choice') this.commit(desired.option);
      else if (rosterChanged) this.reconcileRoster();
    }
  }

  private typeahead(character: string): void {
    const now = performance.now();
    this.typed = extendTypeahead(this.typed, character, now - this.typedAt);
    this.typedAt = now;

    // Closed, the search starts from the selection the popup would open on.
    const from = this.navigating ? this.highlightedIndex : this.selectedIndex;
    const match = typeaheadIndex(this.roster, this.typed, from);
    if (match < 0) {
      // Nothing starts with the string: drop it so the next key starts afresh.
      this.typed = '';
    }

    if (!this.navigating) {
      this.openWithHighlight(match < 0 ? openHighlight(this.roster, this.selectedIndex) : match);
    } else if (match >= 0) {
      this.highlight(match);
    }
  }

  private openWithHighlight(index: number): void {
    document.addEventListener('pointerdown', this.handleOutsidePointerDown);
    this.showListbox(index);
  }

  private showListbox(index: number): void {
    if (!this.listboxElement || !this.triggerElement) return;
    const anchored =
      CSS.supports('inline-size', 'anchor-size(inline)') &&
      CSS.supports('position-anchor', '--ki-select-trigger') &&
      CSS.supports('position-area', 'block-end span-inline-end');
    if (anchored || this.listboxOverlay) {
      this.setDisclosure(index, anchored);
      return;
    }
    const pending = import('./ki-select-managed-position');
    this.pendingPosition = pending;
    this.highlightedOption = this.roster[index]?.identity;
    void pending.then(
      ({ createManagedListbox }) => {
        if (this.pendingPosition !== pending) return;
        this.pendingPosition = undefined;
        this.listboxOverlay ??= createManagedListbox();
        this.showListbox(this.highlightedIndex);
      },
      () => {
        if (this.pendingPosition === pending) this.close();
      },
    );
  }

  private close(): void {
    this.setDisclosure();
  }

  private setDisclosure(index?: number, anchored = true): void {
    const popup = this.listboxElement;
    const trigger = this.triggerElement;
    if (index !== undefined && popup && trigger) {
      popup.hidden = false;
      if (anchored) setOverlayOpen(popup, true);
      else this.listboxOverlay?.show(popup, trigger);
    } else {
      this.listboxOverlay?.hide();
      setOverlayOpen(popup, false);
    }

    this.open = popup?.matches(':popover-open') ?? false;
    if (popup) popup.hidden = !this.open;
    if (this.open && index !== undefined) {
      this.highlight(index);
    } else {
      this.pendingPosition = undefined;
      this.highlightedOption = undefined;
      document.removeEventListener('pointerdown', this.handleOutsidePointerDown);
      this.syncDisclosureAttributes();
    }
  }

  private syncDisclosureAttributes(): void {
    const trigger = this.triggerElement;
    if (!trigger) return;
    trigger.setAttribute('aria-expanded', this.open ? 'true' : 'false');
    const active = this.activeRow;
    if (this.markedActiveRow !== active) {
      this.markedActiveRow?.removeAttribute('data-highlighted');
      active?.setAttribute('data-highlighted', 'true');
      this.markedActiveRow = active;
    }
    if (active) trigger.setAttribute('aria-activedescendant', active.id);
    else trigger.removeAttribute('aria-activedescendant');
  }

  private highlight(index: number): void {
    this.highlightedOption = this.roster[index]?.identity;
    this.syncDisclosureAttributes();
    if (!this.open) return;
    requestAnimationFrame(() => {
      const row = this.activeRow;
      // The first option of a group scrolls its heading into view first, so
      // the heading stays beside it.
      const above = row?.previousElementSibling;
      if (above?.getAttribute('part') === 'group-label') above.scrollIntoView({ block: 'nearest' });
      row?.scrollIntoView({ block: 'nearest' });
    });
  }

  private highlightGeometry(): HighlightGeometry | undefined {
    const row = this.activeRow;
    const popup = this.listboxElement;
    if (!row || !popup) return undefined;
    const viewport = popup.getBoundingClientRect();
    const top = viewport.top + popup.clientTop;
    const bottom = top + popup.clientHeight;
    const bounds = row.getBoundingClientRect();
    // List-relative coordinates ignore page movement and the user's scrolling.
    return {
      row,
      bounds: [
        bounds.left - viewport.left + popup.scrollLeft,
        bounds.top - top + popup.scrollTop,
        bounds.width,
        bounds.height,
      ],
      fullyVisible: bounds.top >= top && bounds.bottom <= bottom,
      partiallyVisible: bounds.bottom > top && bounds.top < bottom,
    };
  }

  private syncValidity(): void {
    if (!Build.isBrowser) return;
    const pending = this.selection;
    const pendingValue =
      pending && ('pending' in pending ? pending.pending : childValue(pending.identity));
    const submittedValue =
      !this.listboxElement && pendingValue != null && this.resetOption(pendingValue)
        ? pendingValue
        : selectFormValue(this.selectedOption);
    // Disabled controls are barred from constraint validation, so a disabled
    // required-but-empty select must not stay value-missing / user-invalid
    // (codex review).
    if (this.effectiveDisabled) {
      this.internals.setFormValue(null);
      this.internals.setValidity({});
      this.message = '';
      this.userInvalid = false;
      return;
    }

    this.internals.setFormValue(submittedValue);
    if (
      this.hadNativeSelect &&
      this.donorElement &&
      this.donorElement.value !== (submittedValue ?? '')
    )
      this.donorElement.value = submittedValue ?? '';

    // `required` is read from the property, never from the host attribute:
    // Stencil un-reflects a cleared property only at the next render, so the
    // attribute is still present when the watch calls this and would keep a
    // select whose `required` was just set to `false` blocking its form.
    const valueMissing = selectValueMissing(this.required, submittedValue);
    const customError = this.customErrorWithdrawn ? '' : fieldText(this.customError);
    const applicationError = customError || this.customValidity;
    if (applicationError !== '') {
      // The application's error outranks the platform message, as on a
      // native select; a missing value still shows in the flags.
      this.internals.setValidity(
        { customError: true, valueMissing },
        applicationError,
        this.triggerElement,
      );
      // A custom error shows at once, without a submission (D2).
      if (customError !== '') {
        this.userInvalid = true;
      }
    } else if (valueMissing) {
      // Reset and validation API calls can run before the first render.
      const donor = this.donorElement ?? this.host.ownerDocument.createElement('select');
      donor.required = true;
      this.internals.setValidity(
        donor.validity,
        fieldValidationMessage('', this.errorText, donor.validationMessage),
        this.triggerElement,
      );
    } else {
      this.internals.setValidity({});
      this.userInvalid = false;
    }
    this.message = this.internals.validationMessage;
  }

  private renderOption(option: RosterOption) {
    const { lang, dir } = option.language;
    const selection = this.selection;
    const selected = selection && 'identity' in selection && selection.identity === option.identity;
    const endId = `${option.id}-end`;
    return (
      // Options are activated by pointer; all keyboard interaction lives on the
      // combobox trigger via aria-activedescendant (APG select-only), so these
      // rows intentionally carry no key handler of their own.
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events
      <div
        key={option.id}
        id={option.id}
        part="option"
        role="option"
        {...(lang === undefined ? {} : { lang })}
        aria-selected={selected ? 'true' : 'false'}
        aria-disabled={option.disabled ? 'true' : null}
        aria-describedby={option.end.length > 0 ? endId : null}
        tabindex="-1"
        onClick={() => {
          this.commit(option.identity);
        }}
      >
        <span {...(dir === undefined ? {} : { dir })}>{option.label}</span>
        {option.end.length > 0 && (
          // The end content is the option's description: hidden from the name,
          // which stays the label, and read as the description.
          <span
            key="end"
            id={endId}
            part="option-end"
            aria-hidden="true"
            inert
            ref={(element) => {
              element?.replaceChildren(
                ...option.end.map((node) => {
                  const copy = node.cloneNode(true) as Element;
                  copy.removeAttribute('slot');
                  return copy;
                }),
              );
            }}
          />
        )}
      </div>
    );
  }

  private renderNativeOption(item: ListItem, selected: RosterOption | null) {
    if (item.kind !== 'option') return null;
    const { option } = item;
    return (
      <option
        key={option.id}
        value={option.value}
        disabled={option.disabled}
        selected={option === selected}
        {...option.language}
      >
        {option.label}
      </option>
    );
  }

  private renderItem(item: ListItem) {
    return item.kind === 'option' ? (
      this.renderOption(item.option)
    ) : (
      <div key={item.id} part="separator" aria-hidden="true" />
    );
  }

  private renderNode(node: ListNode) {
    if (node.kind !== 'group') return this.renderItem(node);
    const { lang, dir } = node.language;
    const labelId = `${node.id}-label`;
    return (
      <div
        key={node.id}
        part="group"
        role="group"
        aria-labelledby={node.label === '' ? null : labelId}
      >
        {node.label !== '' && (
          <div
            key="label"
            id={labelId}
            part="group-label"
            {...(lang === undefined ? {} : { lang })}
            {...(dir === undefined ? {} : { dir })}
          >
            {node.label}
          </div>
        )}
        {node.items.map((item) => this.renderItem(item))}
      </div>
    );
  }

  render() {
    const selected = this.selectedOption;
    const nativeId = `${this.triggerId}-native`;
    const nativeOptions = !Build.isBrowser || this.hadNativeSelect;
    const displayValue = selected?.label ?? this.placeholder;
    const messages = {
      help: fieldText(this.helpText),
      error: Build.isBrowser
        ? this.userInvalid
          ? this.message
          : ''
        : this.effectiveDisabled
          ? ''
          : fieldText(this.customError),
    };

    // Fixed nodes use stable keys to avoid shipping Stencil's generated hashes.
    return (
      <Host key="select">
        <label
          key="label"
          id={this.labelId}
          part="label"
          htmlFor={Build.isBrowser ? this.triggerId : nativeId}
          {...(this.labelHidden && { class: 'visually-hidden' })}
        >
          {this.label}
          {h(LabelHint, { hint: fieldText(this.labelHint) })}
        </label>
        <div key="donor-frame" class={Build.isBrowser ? 'validity-donor' : 'native-fallback-frame'}>
          <select
            key="donor"
            ref={this.setDonorRef}
            {...(nativeOptions && { id: nativeId })}
            class={Build.isBrowser ? 'validity-donor' : 'native-fallback'}
            {...(Build.isBrowser && { tabIndex: -1 })}
            aria-hidden={Build.isBrowser ? 'true' : undefined}
            aria-describedby={!Build.isBrowser ? fieldDescribedBy(messages) : undefined}
            aria-invalid={!Build.isBrowser ? fieldInvalid(messages) : undefined}
            disabled={!Build.isBrowser && this.effectiveDisabled}
            required={Build.isBrowser || this.required}
          >
            {nativeOptions && (
              <option key="empty" value="" selected={!selected}>
                {this.placeholder}
              </option>
            )}
            {nativeOptions &&
              this.list.map((node) =>
                node.kind === 'group' ? (
                  <optgroup key={node.id} label={node.label}>
                    {node.items.map((item) => this.renderNativeOption(item, selected))}
                  </optgroup>
                ) : (
                  this.renderNativeOption(node, selected)
                ),
              )}
          </select>
        </div>
        {Build.isBrowser && (
          <button
            key="trigger"
            ref={this.setTriggerRef}
            id={this.triggerId}
            part="trigger"
            type="button"
            tabIndex={this.effectiveDisabled ? -1 : 0}
            role="combobox"
            aria-expanded="false"
            aria-controls={this.listboxId}
            aria-required={this.required ? 'true' : null}
            aria-invalid={fieldInvalid(messages)}
            aria-describedby={
              [fieldDescribedBy(messages), this.hasFooter ? 'footer' : undefined]
                .filter(Boolean)
                .join(' ') || undefined
            }
            disabled={this.effectiveDisabled}
            onClick={this.handleTriggerClick}
            onKeyDown={this.handleKeyDown}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
          >
            <span
              key="value"
              part="value"
              {...selected?.language}
              data-placeholder={selected ? null : 'true'}
            >
              {displayValue}
            </span>
            <span key="indicator" part="indicator" aria-hidden="true" />
          </button>
        )}
        {h(FieldMessage, messages)}
        {Build.isBrowser && (
          <div
            key="listbox"
            ref={this.setListboxRef}
            id={this.listboxId}
            part="listbox"
            role="listbox"
            aria-labelledby={this.labelId}
            popover="manual"
            hidden
          >
            {this.list.map((node) => this.renderNode(node))}
            <div key="footer" id="footer" part="footer" aria-hidden="true" hidden={!this.hasFooter}>
              <slot key="footer-slot" name="footer" onSlotchange={this.handleFooterSlotChange} />
            </div>
          </div>
        )}
        <div key="data-slot" class="data-slot" hidden>
          <slot key="options" onSlotchange={this.handleSlotChange} />
        </div>
      </Host>
    );
  }
}
