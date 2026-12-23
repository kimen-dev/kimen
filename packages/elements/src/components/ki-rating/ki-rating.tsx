import '../../../icons/star.js';

import {
  AttachInternals,
  Build,
  Component,
  Element,
  Event,
  forceUpdate,
  h,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { formatExactNumber } from '../../utils/format-exact-number';
import { formatLocale } from '../../utils/format-locale';
import { localizer, watchLocale } from '../../utils/locale';
import type { EventEmitter } from '@stencil/core';
import { subscribeIcons } from '../../utils/icon-registry.mjs';
import { afterCanceledClick } from '../../utils/after-canceled-click';
import { consumeRepeatedEnter, getKeyboardIntent } from '../../utils/keyboard-intent';
import { rovingFocusIndex } from '../../utils/roving-focus';
import { changedRating, ratingArtwork, ratingLabel } from './ki-rating.selection.js';
import { resolveRatingIcon } from './ki-rating.glyph';
import { ratingMax, ratingStep, ratingValue } from './ki-rating.scale';

export type KiRatingTone = 'neutral' | 'primary';

/**
 * Displays a score or collects one choice on a small rating scale.
 *
 * @whenToUse Show an average review score in readonly mode or ask people to rate
 * an answer, experience, or product on a small scale.
 * @whenNotToUse Use message actions for yes/no feedback and a slider for a
 * continuous or large numeric range.
 *
 * @part label - Visible question above the editable scale.
 * @part scale - Read-only score image or editable radio group.
 * @part glyph - Decorative artwork for one rating step.
 * @part choice - Native radio target for one selectable score.
 * @part score - Visible numeric score.
 */
@Component({
  tag: 'ki-rating',
  styleUrl: 'ki-rating.css',
  shadow: true,
  formAssociated: true,
})
export class KiRating {
  @Element() private readonly host!: HTMLElement;
  @AttachInternals() private readonly internals!: ElementInternals;
  @State() private formDisabled = false;
  private initialValue = 0;
  private pointerPress: { target: EventTarget | null; id: number; reported: boolean } | undefined;
  private readonly repeatKeys = new Set<string>();

  /** Visible question in input mode and accessible context in read-only mode. Always supply it. */
  @Prop() label!: string;

  /**
   * Current score. Zero means unanswered in input mode. Editable scores use
   * the nearest allowed step. Read-only scores retain their decimal precision.
   * @minimum 0
   * @maximum 10
   */
  @Prop({ mutable: true }) value = 0;

  /**
   * Let the application commit user proposals by writing `value`, for example after saving.
   * @catalogExclude Controlled activation requires an application event handler.
   */
  @Prop({ reflect: true }) controlled?: boolean = false;

  /**
   * Highest score and number of glyphs. Use a whole number from 1 to 10.
   * @minimum 1
   * @maximum 10
   */
  @Prop() max = 5;

  /** Displays a score without editing or submitting it. */
  @Prop({ reflect: true }) readonly = false;

  /** Choose 1 for whole steps or 0.5 for half steps. Other inputs use whole steps. */
  @Prop() precision = 1;

  /** Neutral by default. Use primary for a featured rating. */
  @Prop({ reflect: true }) tone: KiRatingTone = 'neutral';

  /**
   * Lucide glyph for every step. Use a glyph the page or host has registered;
   * unknown names fall back to star. When you change it, also set option-label
   * and option-singular-label.
   */
  @Prop() iconName = 'star';

  /** Form field name for a selected editable score. */
  @Prop({ reflect: true }) name?: string;

  /** Requires an editable score before the form can be submitted. */
  @Prop({ reflect: true }) required = false;

  /** Makes an editable rating unavailable and excludes it from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Accessible name pattern for the read-only image. Use {value} and {max} for the scores. */
  @Prop() ratedLabel = 'Rated {value} out of {max}';

  /** Accessible name for the choice of one. Use {value} and name the same glyph as icon-name. */
  @Prop() optionSingularLabel = '{value} star';

  /** Accessible name for choices other than one. Use {value} and name the same glyph as icon-name. */
  @Prop() optionLabel = '{value} stars';

  /** Visible score pattern in input mode. Use {value} and {max} for the scores. */
  @Prop() scoreLabel = '{value} of {max}';

  /** Validation message for an unanswered required rating. */
  @Prop() requiredMessage = 'Select a rating.';

  /**
   * Reports the committed and proposed scores on every user activation, including repeats.
   * Use a repeat to request clearing, then write zero when accepted. Fires before any
   * automatic commit. Programmatic writes and form resets are silent.
   */
  @Event({ eventName: 'ki-activate', bubbles: true, composed: true, cancelable: false })
  private readonly kiActivate!: EventEmitter<{ current: number; proposed: number }>;

  /** Fires once when a person changes the selection. The detail contains the numeric value. */
  @Event({ eventName: 'ki-change', bubbles: true, composed: true, cancelable: false })
  kiChange!: EventEmitter<{ value: number }>;

  componentWillLoad(): void {
    this.initialValue = this.value;
    if (Build.isBrowser && !this.controlled && !this.readonly && !this.unavailable) {
      const root = this.host.shadowRoot;
      const picked = root?.querySelector<HTMLInputElement>('input:checked');
      if (picked && !picked.disabled && !picked.defaultChecked) {
        const initial = root?.querySelector<HTMLInputElement>('input[checked]');
        if (
          Number(initial?.value ?? 0) ===
          ratingValue(this.value, ratingMax(this.max), ratingStep(this.precision))
        ) {
          this.value = Number(picked.value);
        }
      }
    }
    this.normalizeAndSync();
  }

  componentDidRender(): void {
    // The first radio is the validity anchor after mounting or switching modes.
    this.syncForm();
  }

  @Watch('value')
  @Watch('max')
  @Watch('precision')
  @Watch('readonly')
  protected normalizeAndSync(): void {
    const step = this.readonly ? 0 : ratingStep(this.precision);
    const normalized = ratingValue(this.value, ratingMax(this.max), step);
    if (normalized !== this.value) {
      this.value = normalized;
    }
    if (this.controlled) this.syncRadioSelection();
    this.syncForm();
  }

  @Watch('required')
  @Watch('requiredMessage')
  @Watch('disabled')
  protected syncForm(): void {
    const enabledInput = !this.readonly && !this.unavailable;
    const state = this.readonly ? null : String(this.value);
    this.internals.setFormValue(enabledInput && this.value > 0 ? state : null, state);
    if (enabledInput && this.required && this.value === 0) {
      const anchor = this.host.shadowRoot?.querySelector('input') ?? undefined;
      this.internals.setValidity(
        { valueMissing: true },
        localizer(this.host, 'ki-rating')('requiredMessage', this.requiredMessage) ||
          'Select a rating.',
        anchor,
      );
    } else {
      this.internals.setValidity({});
    }
  }

  /**
   * Validity of the rating, as on a native form control: which constraint
   * fails, if any.
   * When NOT to use: do not read it to style the rating; the rating shows its
   * own invalid state after a blocked submission.
   */
  get validity(): ValidityState {
    return this.internals.validity;
  }

  /**
   * Validation message for the current validity state. Empty when the rating
   * is valid.
   * When NOT to use: do not parse or localize the browser's message in
   * application code.
   */
  get validationMessage(): string {
    return this.internals.validationMessage;
  }

  /**
   * Whether the rating takes part in constraint validation: false while it
   * is disabled, directly or through a fieldset.
   * When NOT to use: do not use it to test whether the rating is disabled;
   * read `disabled` for that.
   */
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  /**
   * Answers at once whether the rating satisfies `required`, firing
   * `invalid` when it does not, exactly as a native field does.
   * When NOT to use: use `reportValidity()` instead when the person should
   * see the problem.
   */
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  /**
   * Like `checkValidity()`, and when the rating is invalid the browser shows
   * its message and moves focus to it.
   * When NOT to use: do not call it on every keystroke; it interrupts the
   * person.
   */
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  formResetCallback(): void {
    this.value = this.initialValue;
    // Reapply the live score after the browser resets native checked state.
    // Stencil can coalesce a selection and its reset into the same render.
    if (this.controlled) this.syncRadioSelection();
    else requestAnimationFrame(this.syncRadioSelection);
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncForm();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (!this.readonly && typeof state === 'string') {
      this.value = Number(state);
    }
  }

  private get unavailable(): boolean {
    return this.disabled || this.formDisabled;
  }

  private format(
    key: string,
    pattern: string | null,
    fallback: string,
    value: number,
    max: number,
  ): string {
    // Stencil delivers null when the attribute that supplied a pattern is removed.
    const text = localizer(this.host, 'ki-rating');
    const number = formatExactNumber(formatLocale(this.host));
    return ratingLabel(text(key, pattern ?? fallback), value, max, number);
  }

  private syncRadioSelection = (): void => {
    const selected = String(this.value);
    this.host.shadowRoot?.querySelectorAll('input').forEach((radio) => {
      radio.checked = radio.value === selected;
    });
  };

  private emitRepeat(): void {
    this.kiActivate.emit({ current: this.value, proposed: this.value });
  }

  private onChoicePointerDown = (event: PointerEvent): void => {
    if (!event.isPrimary || event.button !== 0) return;
    this.pointerPress = { target: event.currentTarget, id: event.pointerId, reported: false };
  };

  private endChoicePress = (event: PointerEvent): void => {
    const press = this.pointerPress;
    if (press?.id !== event.pointerId || press.reported) return;
    this.pointerPress = undefined;
    const radio = event.currentTarget as HTMLInputElement;
    if (
      event.type !== 'pointerup' ||
      event.button !== 0 ||
      radio !== press.target ||
      this.unavailable ||
      this.readonly ||
      this.value !== Number(radio.value)
    )
      return;

    press.reported = true;
    this.pointerPress = press;
    this.emitRepeat();
  };

  private onChoiceClick = (event: MouseEvent): void => {
    const radio = event.currentTarget as HTMLInputElement;
    const detail = { current: this.value, proposed: Number(radio.value) };
    const press = this.pointerPress;
    if (press?.reported && press.target === radio && event.detail > 0) {
      this.pointerPress = undefined;
      // The repeat listener may already have cleared or replaced the score.
      if (detail.current !== detail.proposed) {
        event.preventDefault();
        this.syncRadioSelection();
      }
      return;
    }

    if (this.unavailable || this.readonly) return;
    if (this.controlled) {
      // The radio preselects before click listeners. Restore the committed
      // choice and let the app write after native rollback.
      this.syncRadioSelection();
      afterCanceledClick(event, () => {
        this.kiActivate.emit(detail);
      });
      return;
    }
    this.kiActivate.emit(detail);
  };

  private onChoiceChange = (event: Event): void => {
    const radio = event.currentTarget as HTMLInputElement;
    const value = changedRating(
      this.value,
      Number(radio.value),
      this.unavailable || !radio.checked,
    );
    if (value !== undefined) {
      this.value = value;
      this.kiChange.emit({ value });
    }
  };

  private onChoiceKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented) return;
    const current = event.currentTarget as HTMLInputElement;
    const direction = getComputedStyle(current).direction === 'rtl' ? 'rtl' : 'ltr';
    const intent = getKeyboardIntent(event.key, 'both', direction);
    if (this.unavailable || this.readonly || event.altKey || event.ctrlKey || event.metaKey) return;
    if (intent === 'activate' && !event.isComposing && !consumeRepeatedEnter(event)) {
      if (!event.repeat) {
        if (this.value === Number(current.value)) this.repeatKeys.add(event.key);
        else this.repeatKeys.delete(event.key);
      }
      if (this.repeatKeys.has(event.key)) {
        event.preventDefault();
        if (!event.repeat) this.emitRepeat();
      }
      return;
    }
    if (intent !== 'next' && intent !== 'previous') return;

    // Own arrow movement so RTL and wrap are consistent across engines.
    event.preventDefault();
    const group = this.host.shadowRoot;
    if (!group) return;
    const choices = [...group.querySelectorAll('input')];
    const index = rovingFocusIndex(choices, choices.indexOf(current), intent, { wrap: true });
    const next = index === null ? undefined : choices[index];
    next?.focus();
    next?.click();
  };

  private onChoiceKeyUp = (event: KeyboardEvent): void => {
    // Prevent a native Space click even if the repeat listener cleared the score.
    if (this.repeatKeys.delete(event.key)) event.preventDefault();
  };

  private stopNativeInput = (event: Event): void => {
    event.stopPropagation();
  };

  private renderGlyph(icon: string, position: number, displayed: number) {
    const artwork = ratingArtwork(position, displayed);
    const filled = artwork === 'filled';
    const half = artwork === 'half';
    return (
      <span key={`glyph-${String(position)}`} part="glyph" aria-hidden="true">
        {!filled && <ki-icon key="outline" name={icon} class="outline" />}
        {(filled || half) && (
          <span key="fill" class={{ fill: true, half }}>
            <ki-icon key="ink" name={icon} />
          </span>
        )}
      </span>
    );
  }

  private renderChoice(value: number, tabStop: number, max: number) {
    const label =
      value === 1
        ? this.format('optionSingularLabel', this.optionSingularLabel, '{value} star', value, max)
        : this.format('optionLabel', this.optionLabel, '{value} stars', value, max);
    return (
      <input
        key={value}
        part="choice"
        type="radio"
        name="rating"
        value={String(value)}
        checked={this.value === value}
        disabled={this.unavailable}
        tabIndex={!this.unavailable && value === tabStop ? 0 : -1}
        aria-label={label}
        onClick={this.onChoiceClick}
        onInput={this.stopNativeInput}
        onChange={this.onChoiceChange}
        onKeyDown={this.onChoiceKeyDown}
        onKeyUp={this.onChoiceKeyUp}
        onPointerDown={this.onChoicePointerDown}
        onPointerUp={this.endChoicePress}
        onPointerCancel={this.endChoicePress}
        onPointerLeave={this.endChoicePress}
      />
    );
  }

  private unwatchLocale: (() => void) | undefined;
  private stopListening: (() => void) | undefined;

  // Private: a public lifecycle method would change the frozen root signature.
  private connectedCallback(): void {
    this.unwatchLocale?.();
    // The validation message is written outside render, so it follows the locale too.
    this.unwatchLocale = watchLocale(this.host, () => {
      this.syncForm();
    });
    this.stopListening?.();
    // The glyph can register after the first render, for example when the lazy loader imports it.
    if (Build.isBrowser) {
      this.stopListening = subscribeIcons((name) => {
        if (name === this.iconName) forceUpdate(this.host);
      });
    }
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.stopListening?.();
    this.stopListening = undefined;
  }

  render() {
    const icon = resolveRatingIcon(
      this.iconName,
      this.optionSingularLabel,
      this.optionLabel,
      process.env.NODE_ENV === 'development'
        ? (message) => {
            console.warn(message);
          }
        : undefined,
    );
    const max = ratingMax(this.max);
    const positions = Array.from({ length: max }, (_, index) => index + 1);
    if (this.readonly) {
      const artworkValue = ratingValue(this.value, max, 0.5);
      return (
        <div key="display">
          <span key="context" id="rating-context" hidden>
            {this.label}
          </span>
          <div
            key="image"
            part="scale"
            role="img"
            aria-label={this.format(
              'ratedLabel',
              this.ratedLabel,
              'Rated {value} out of {max}',
              this.value,
              max,
            )}
            aria-describedby="rating-context"
          >
            <span key="glyphs" class="marks" aria-hidden="true">
              {positions.map((position) => this.renderGlyph(icon, position, artworkValue))}
            </span>
            <span key="score" part="score" aria-hidden="true">
              {formatExactNumber(formatLocale(this.host))(this.value)}
            </span>
          </div>
        </div>
      );
    }

    const step = ratingStep(this.precision);
    const half = step === 0.5;
    const tabStop = this.value || step;
    return (
      <div key="input">
        <span key="label" id="rating-label" part="label">
          {this.label}
        </span>
        <div
          key="group"
          part="scale"
          role="radiogroup"
          aria-labelledby="rating-label"
          aria-required={this.required ? 'true' : undefined}
          aria-disabled={this.unavailable ? 'true' : undefined}
        >
          <span key="choices" class="marks">
            {positions.map((position) => (
              <span key={position} class={{ stop: true, half }}>
                {half && this.renderChoice(position - 0.5, tabStop, max)}
                {this.renderChoice(position, tabStop, max)}
                {this.renderGlyph(icon, position, this.value)}
              </span>
            ))}
          </span>
          <span key="score" part="score" aria-hidden="true">
            {this.format('scoreLabel', this.scoreLabel, '{value} of {max}', this.value, max)}
          </span>
        </div>
      </div>
    );
  }
}
