import {
  AttachInternals,
  Build,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { normalizeKiButtonType } from './ki-button.form';
import {
  buttonDisclosureRefresh,
  buttonPopupOwners,
  supportsAriaControls,
  syncButtonAria,
  syncButtonControls,
} from '../../utils/button-aria';
import type { KiDialogCommand } from '../../utils/dialog-invoker';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { localizer, watchLocale } from '../../utils/locale';

export type KiButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'quaternary'
  | 'ghost'
  | 'outline';
export type KiButtonTone = 'neutral' | 'success' | 'danger';
export type KiButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type KiButtonType = 'submit' | 'reset' | 'button';

type ButtonText = 'loadingLabel';

/**
 * A token-styled action button with native button semantics.
 *
 * @whenToUse trigger the single main action of a view, supporting actions
 * in descending hierarchy, confirming/destructive actions through tone,
 * persistent actions such as Bold with `toggle`, or with `href` a call to
 * action that navigates.
 * While the action a button started is in progress, set `loading` on that
 * button instead of disabling it.
 * @whenNotToUse links in text (ki-link), icon-only actions, form values, or
 * the progress of a page or region (use ki-progress).
 * For script-free navigation with Kimen button styles, use `<a data-ki-button href="…">`.
 * The `href` prop creates a link after registration.
 *
 * @slot - Label content. This is the accessible name source.
 * @slot start - Leading icon or media in writing direction. Button tokens size a ki-icon glyph, overriding its size.
 * @slot end - Trailing icon or media in writing direction. Uses the start slot's sizing.
 * @part button - Internal native button, or link with `href`.
 * @part label - Label wrapper around the default slot.
 * @part spinner - Loading spinner drawn at the center of the button, in the
 * button's foreground ink, rendered only while `loading` is in effect.
 */
@Component({
  tag: 'ki-button',
  styleUrls: [
    'ki-button.surface.css',
    'ki-button.tones.css',
    'ki-button.surface.legacy.css',
    'ki-button.toggle.css',
    'ki-button.css',
  ],
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiButton {
  @Element() private readonly host!: HTMLElement;
  @AttachInternals() private readonly internals!: ElementInternals;

  /**
   * Visual hierarchy for the action. Use filled `primary` for the single main
   * action, outlined `secondary` for supporting actions, `quaternary` for
   * neutral text actions, `ghost` for accent text actions and `outline` for
   * an unfilled action with a visible boundary.
   * When NOT to use: do not use variant to signal success or danger; use
   * `tone` for intent.
   *
   * @default 'secondary'
   * @deprecatedValue tertiary
   */
  @Prop({ reflect: true }) variant: KiButtonVariant = 'secondary';

  /** Mark the internal control as the current page when it represents a navigation destination. */
  @Prop({ reflect: true }) current = false;

  /**
   * Semantic intent for the action, independent of hierarchy. Use `success`
   * for confirming actions and `danger` for destructive actions. Toggle
   * palettes are specific to the variant.
   * When NOT to use: do not use tone for visual hierarchy; use `variant`.
   *
   * @default 'neutral'
   */
  @Prop({ reflect: true }) tone: KiButtonTone = 'neutral';

  /**
   * Token-backed button size. Every size keeps at least the minimum pointer
   * target; choose the size that matches the density of the surrounding UI.
   * When NOT to use: do not use `ki-button` for icon-only compact controls.
   *
   * @default 'md'
   */
  @Prop({ reflect: true }) size: KiButtonSize = 'md';

  /**
   * Enables persistent press state for an action such as Bold. The native
   * button exposes `aria-pressed` and in default mode activation switches `selected`.
   * Use the same label in both states. A toggle does not submit or reset a form.
   *
   * @default false
   */
  @Prop({ reflect: true }) toggle = false;

  /**
   * With `toggle`, let the application commit user proposals by writing `selected`.
   * @catalogExclude Controlled activation requires an application event handler.
   */
  @Prop({ reflect: true }) controlled?: boolean = false;

  /**
   * Exposes whether an app-owned disclosure panel is visible. Omit for an ordinary button.
   * @catalogExclude Disclosure visibility is owned by the application.
   */
  @Prop({ attribute: 'aria-expanded', reflect: true }) expanded?: 'true' | 'false';

  /**
   * Space-separated IDs of panels in the button host's document or shadow tree.
   * @catalogExclude ID references belong to the application that owns the panel.
   */
  @Prop({ attribute: 'aria-controls', reflect: true }) controls?: string;

  /**
   * Current press state in toggle mode. Set this to initialize or synchronize
   * the state programmatically without emitting a change.
   *
   * @default false
   */
  @Prop({ mutable: true, reflect: true }) selected = false;

  /**
   * Reports the committed and proposed selection on every enabled toggle activation,
   * before any automatic commit. Programmatic writes are silent.
   */
  @Event({ eventName: 'ki-activate', bubbles: true, composed: true, cancelable: false })
  private readonly kiActivate!: EventEmitter<{ current: boolean; proposed: boolean }>;

  /** Emitted after a toggle commits its new selected state in default mode. */
  @Event({ eventName: 'ki-change', bubbles: true, composed: true, cancelable: false })
  change!: EventEmitter<{ selected: boolean }>;

  /**
   * Native form action type: `submit` submits the owning form (running
   * constraint validation and contributing `name`/`value` to the form data),
   * `reset` restores field defaults, and `button` leaves the form alone.
   * Toggle mode and configured dialog commands take precedence over form actions.
   * Cancel a submission from the form's `submit` event (`preventDefault()`);
   * unlike a native button, `preventDefault()` on the `click` event does not
   * cancel it. During submission `event.submitter` is a transient native
   * button carrying this element's `name`/`value`, not the `ki-button` host.
   * When NOT to use: use `button` when the action must never submit a form.
   *
   * @default 'submit'
   */
  @Prop({ reflect: true }) type: KiButtonType = 'submit';

  /**
   * Form-data key contributed when this button submits its form.
   * When NOT to use: omit when no submitter value should be sent.
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * Form-data value paired with `name` when this button submits its form.
   * When NOT to use: omit when the default empty submitter value is intended.
   */
  @Prop({ reflect: true }) value?: string;

  /**
   * ID of a ki-dialog in the same document or shadow tree as this button.
   * Set it together with `command` to connect a dialog declaratively.
   *
   * @default undefined
   */
  @Prop({ reflect: true }) commandfor?: string;

  /**
   * Dialog action to run for `commandfor`. Use `show-modal` to open,
   * `close` for direct dismissal, or `request-close` for guarded dismissal.
   * Choose a command for local dialog control and omit it for other actions.
   *
   * @default undefined
   */
  @Prop({ reflect: true }) command?: KiDialogCommand;

  /**
   * Destination URL. Nonblank, it renders a native link with the same look;
   * toggle, form and dialog props are then ignored.
   * @format url
   */
  @Prop() href?: string;

  /** Browsing context for `href`; `_blank` alone gets `rel="noreferrer noopener"`. */
  @Prop() target?: string;

  /** Link relationships for `href`. */
  @Prop() rel?: string;

  /** File name to download `href` as; empty lets the browser choose. */
  @Prop() download?: string;

  /**
   * Prevents activation, removes the button from keyboard reach, and exposes
   * the unavailable state through the internal native button. Wins over
   * `loading` when both are set.
   * When NOT to use: do not use disabled for pending/loading semantics; use
   * `loading`.
   *
   * @default false
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Pending state of the action this button started (saving, sending).
   * While set, every activation is blocked (pointer, Enter and Space) and the
   * button neither submits nor resets its form, but it stays focusable, in
   * the Tab order and at its width: the label stays laid out, transparent,
   * and a spinner is drawn in its place. The internal native button is
   * exposed with `aria-disabled="true"` and keeps its name, and
   * `loadingLabel` is announced as a polite status message. `disabled`, and
   * a disabled fieldset, win over it. The application sets it when the
   * action starts and clears it when the action ends.
   * When to use: while the work a click on this button started is running,
   * so a second activation cannot repeat it.
   * When NOT to use: for a button the person cannot use yet (use
   * `disabled`), or for the progress of a page or region (use ki-progress).
   *
   * @default false
   */
  @Prop({ reflect: true }) loading = false;

  /**
   * Text of the polite status message announced while `loading` is set.
   * Override for localization; the default English string is the button's
   * only built-in user-visible text.
   * When to use: provide a localized message whenever the document language
   * is not English, or a more specific one ("Saving").
   * When NOT to use: do not repeat the button's label here; the person
   * already hears it on focus.
   *
   * @default 'Loading'
   */
  @Prop({ attribute: 'loading-label', reflect: true }) loadingLabel = 'Loading';

  @State() private formDisabled = false;
  private button: HTMLElement | undefined;
  #ariaTarget: HTMLElement | undefined;
  #controlsTree: Document | ShadowRoot | undefined;
  #controlsObserver: MutationObserver | undefined;
  #forwardedExpanded = false;
  #forwardedControls = false;

  get #effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  componentWillLoad(): void {
    this.warnDeprecatedVariant(this.variant);
  }

  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.refreshDisclosureControls();
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.#controlsObserver?.disconnect();
    if (this.#ariaTarget) buttonDisclosureRefresh.delete(this.#ariaTarget);
  }

  @Watch('variant')
  protected warnDeprecatedVariant(variant: KiButtonVariant): void {
    // Stencil replaces NODE_ENV in both lazy and custom-element bundles.
    if (process.env.NODE_ENV === 'development' && variant === 'tertiary') {
      console.warn(
        '[Kimen] ki-button variant="tertiary" is deprecated. Use variant="secondary" instead.',
      );
    }
  }

  // An href change replaces the native control: forward the host ARIA to a
  // new control only, so a re-render keeps ARIA another owner set on it
  // (a dialog opener's aria-haspopup).
  componentDidRender(): void {
    if (this.button !== this.#ariaTarget) {
      if (this.#ariaTarget) buttonDisclosureRefresh.delete(this.#ariaTarget);
      this.#ariaTarget = this.button;
      this.#forwardedExpanded = false;
      this.#forwardedControls = false;
      this.forwardButtonAria();
      this.refreshDisclosureControls();
    }
  }

  @Watch('aria-label')
  @Watch('aria-description')
  @Watch('aria-haspopup')
  protected forwardButtonAria(): void {
    syncButtonAria(this.host, this.button, this.host.ariaLabel);
  }

  @Watch('controls')
  private refreshDisclosureControls(): void {
    this.#controlsObserver?.disconnect();
    const button = this.#ariaTarget;
    if (!(button instanceof HTMLButtonElement) || !this.host.isConnected) return;
    buttonDisclosureRefresh.set(button, (hadControls) => {
      // Reconcile the popup's fields directly with the latest host values.
      this.#forwardedExpanded = true;
      this.#forwardedControls ||= hadControls;
      this.forwardButtonAria();
      this.syncDisclosure();
    });
    const tree = this.host.getRootNode();
    this.#controlsTree = tree instanceof Document || tree instanceof ShadowRoot ? tree : undefined;
    if (this.controls && this.#controlsTree && supportsAriaControls(button)) {
      this.#controlsObserver ??= new MutationObserver(() => {
        this.syncDisclosure();
      });
      this.#controlsObserver.observe(this.#controlsTree, {
        childList: true,
        subtree: true,
        attributeFilter: ['id'],
      });
    }
    this.syncDisclosure();
  }

  @Watch('expanded')
  private syncDisclosure(): void {
    const button = this.#ariaTarget;
    if (!(button instanceof HTMLButtonElement) || buttonPopupOwners.has(button)) return;
    const expanded = this.expanded ?? null;
    if (expanded !== null || this.#forwardedExpanded) {
      if (button.ariaExpanded !== expanded) button.ariaExpanded = expanded;
      this.#forwardedExpanded = expanded !== null;
    }

    const ids = this.controls;
    if ((ids == null && !this.#forwardedControls) || !supportsAriaControls(button)) return;
    // Resolve IDREFs in the host tree; raw IDs on the inner button would stop
    // at its shadow boundary. Observe changes only while the host has IDREFs.
    const targets: Element[] | null = ids == null ? null : [];
    if (targets) {
      for (const id of new Set(ids?.match(/[^ \t\n\f\r]+/gu))) {
        const element = this.#controlsTree?.getElementById(id);
        if (element) targets.push(element);
      }
    }
    syncButtonControls(button, targets);
    this.#forwardedControls = ids != null;
  }

  // A disabled native button never dispatches a real click, but an
  // aria-disabled one (loading) does, for the pointer and for Enter/Space:
  // cancel both, so no activation reaches the application and the form is
  // never touched (046 D3).
  private readonly handleClick = (event: MouseEvent): void => {
    if (this.#effectiveDisabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    // A link only navigates.
    if (this.href?.trim()) {
      return;
    }

    if (this.toggle) {
      const { selected: current, controlled } = this;
      const proposed = !current;
      this.kiActivate.emit({ current, proposed });
      if (controlled) return;
      this.selected = proposed;
      this.change.emit({ selected: this.selected });
    } else {
      this.activateFormAction();
    }
  };

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  private activateFormAction(): void {
    const form = this.internals.form;
    if (!form) {
      return;
    }

    const type = normalizeKiButtonType(this.type);
    // A configured invoker takes precedence over a form submit or reset.
    const command = this.command;
    const invokes =
      this.commandfor &&
      (command === 'show-modal' || command === 'close' || command === 'request-close');
    if (type === 'button' || invokes) {
      return;
    }

    if (type === 'reset') {
      HTMLFormElement.prototype.reset.call(form);
      return;
    }

    // Form-associated custom elements have no native activation behavior, so
    // a temporary native submitter carries this button's name/value through
    // requestSubmit: constraint validation runs and the submit event fires
    // with native semantics, without dispatching any synthetic click.
    const submitter = document.createElement('button');
    submitter.type = 'submit';
    submitter.hidden = true;
    if (this.name) {
      submitter.name = this.name;
      submitter.value = this.value ?? '';
    }
    Node.prototype.appendChild.call(form, submitter);
    try {
      HTMLFormElement.prototype.requestSubmit.call(form, submitter);
    } finally {
      submitter.remove();
    }
  }

  #renderButton(disabled: boolean, loading: boolean) {
    const href = this.href?.trim();
    const ref = (el?: HTMLElement) => {
      this.button = el;
    };
    const content = [
      <slot name="start" />,
      <span part="label">
        <slot />
      </span>,
      <slot name="end" />,
      loading ? (
        // The circular ki-progress geometry (015): a 40-unit grid, a ring
        // of radius 18 measured as 100 units, a non-scaling stroke.
        <svg part="spinner" viewBox="0 0 40 40" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r="18"
            pathLength="100"
            fill="none"
            stroke="currentColor"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      ) : null,
    ];
    // Disabled, like the native button, the link leaves the Tab order: no
    // href, no tabindex, and role link keeps it a link to assistive technology.
    const link: Record<string, string | number | undefined> = {
      ...(disabled ? { role: 'link' } : { href, tabIndex: 0 }),
      target: this.target,
      rel: this.rel ?? (this.target === '_blank' ? 'noreferrer noopener' : undefined),
      download: this.download,
    };
    return href ? (
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- The spread carries href, or role link while disabled; Enter clicks a link natively.
      <a
        key="button"
        ref={ref}
        part="button"
        {...link}
        aria-current={this.current ? 'page' : undefined}
        aria-disabled={disabled || loading ? 'true' : undefined}
        onClick={this.handleClick}
        // A middle click navigates through auxclick: loading cancels it too.
        onAuxClick={this.handleClick}
      >
        {content}
      </a>
    ) : (
      <button
        key="button"
        ref={ref}
        part="button"
        type="button"
        {...(!Build.isBrowser || this.commandfor === undefined
          ? {}
          : { commandfor: this.commandfor })}
        {...(!Build.isBrowser || this.command === undefined ? {} : { command: this.command })}
        tabIndex={disabled ? -1 : 0}
        disabled={disabled}
        aria-disabled={loading ? 'true' : undefined}
        aria-current={this.current ? 'page' : undefined}
        aria-pressed={this.toggle ? (this.selected ? 'true' : 'false') : undefined}
        onClick={this.handleClick}
        onKeyDown={startKeyboardPress}
        onKeyUp={releaseKeyboardPress}
        onBlur={endKeyboardPress}
      >
        {content}
      </button>
    );
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: ButtonText): string {
    this.localized ??= localizer(this.host, 'ki-button');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-button');
    const disabled = this.#effectiveDisabled;
    // Loading is in effect only on a button that is not disabled (046 D8).
    const loading = this.loading && !disabled;
    // The status region is rendered always, empty until the button loads: a
    // polite region created together with its text is not announced (042
    // D6). It sits outside the native button, so its text never joins the
    // button's name (046 D7).
    return [
      this.#renderButton(disabled, loading),
      <span key="status" class="status" role="status">
        {loading ? this.t('loadingLabel') : null}
      </span>,
    ];
  }
}
