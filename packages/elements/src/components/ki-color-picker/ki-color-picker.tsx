import '../../../icons/chevron-down.js';

import {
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

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import { fieldText } from '../../utils/field-message';
import { dispatchFormChange, dispatchFormInput } from '../../utils/native-form-events';

import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import {
  type Hsv,
  type KiColorPickerFormat,
  formatColor,
  parseColor,
  unit,
} from './ki-color-picker.math';
import { localizer, watchLocale } from '../../utils/locale';

const INITIAL_COLOR: Hsv = { hue: 0, saturation: 0, brightness: 1 };
const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360]
  .map((hue) => `hsl(${String(hue)} 100% 50%)`)
  .join(', ');

type ColorPickerText =
  | 'areaLabel'
  | 'areaValueLabel'
  | 'brightnessLabel'
  | 'chooseLabel'
  | 'hueLabel'
  | 'inputLabel'
  | 'invalidLabel'
  | 'label'
  | 'requiredLabel'
  | 'saturationLabel'
  | 'swatchesLabel';

/**
 * A colour field with a palette, a two-dimensional area, and three sliders.
 *
 * @whenToUse Choose an accent or series colour with an optional preset palette.
 * @whenNotToUse Use a choice control for a list of named options.
 * @catalogAction ki-change
 * @event input - Composed input as the colour changes: at most once per frame while the area
 *   or a slider is dragged, and for each valid colour typed in the field.
 * @event change - Composed change when the person confirms a changed colour.
 * @part trigger - Button that opens the colour editor.
 * @part area - Pointer area for saturation and brightness.
 * @part swatch - One palette button.
 * @cssprop --ki-color-picker-trigger-border - Outline of the trigger.
 */
// Shadow DOM keeps the label, editor and validity anchor in the same tree.
@Component({
  tag: 'ki-color-picker',
  styleUrl: 'ki-color-picker.css',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiColorPicker {
  @Element() private readonly host!: HTMLElement;
  @AttachInternals() private internals!: ElementInternals;

  /** Visible label and name of the editor.
   * @catalogRequired
   */
  @Prop() label = 'Colour';
  /** Current opaque colour. Accepts hex or a space-separated RGB, HSL or OKLCH value. */
  @Prop({ mutable: true }) value = '';
  /** Representation used for changes and native form data. */
  @Prop() format: KiColorPickerFormat = 'hex';
  /** Comma-separated hex palette. */
  @Prop() swatches = '';
  /** Render the editor in place. */
  @Prop() inline = false;
  /** Form data key. */
  @Prop({ reflect: true }) name?: string;
  /** A colour must be chosen before submitting. */
  @Prop({ reflect: true }) required = false;
  /** Disable keyboard and pointer interaction. */
  @Prop({ reflect: true }) disabled = false;
  /** Placeholder until a colour is selected. */
  @Prop() chooseLabel = 'Choose a colour';
  /** Accessible group name for the saturation and brightness sliders. */
  @Prop() areaLabel = 'Saturation and brightness';
  /** Accessible description template for the saturation and brightness group. */
  @Prop() areaValueLabel = 'Saturation {saturation}%, brightness {brightness}%';
  /** Visible and accessible label of the saturation slider. */
  @Prop() saturationLabel = 'Saturation';
  /** Visible and accessible label of the brightness slider. */
  @Prop() brightnessLabel = 'Brightness';
  /** Visible and accessible label of the hue slider. */
  @Prop() hueLabel = 'Hue';
  /** Visible label of the colour text field. */
  @Prop() inputLabel = 'Hex or OKLCH';
  /** Accessible name of the palette. */
  @Prop() swatchesLabel = 'Swatches';
  /** Message for an invalid colour. */
  @Prop() invalidLabel = 'Enter a colour such as #bc4c26 or oklch(0.6 0.16 38).';
  /** Message for a required colour left empty. */
  @Prop() requiredLabel = 'Choose a colour.';
  /** Application validation message. A new user choice or form reset clears the error. */
  @Prop() customError?: string;

  /** A user committed a new colour. */
  @Event({ eventName: 'ki-change', bubbles: true, composed: true, cancelable: false })
  kiChange!: EventEmitter<{ value: string }>;

  @State() private color = INITIAL_COLOR;
  @State() private formDisabled = false;
  @State() private invalidText = false;
  @State() private showError = false;

  private original = '';
  private draft: string | undefined;
  private customErrorWithdrawn = false;
  private area: HTMLDivElement | undefined;
  private trigger: HTMLButtonElement | undefined;
  private drag: { pointer: number; value: string } | undefined;
  private sliderStart: string | undefined;
  private textStart: string | undefined;
  private typing = false;
  /** The value the last `input` event reported, so each value is reported once. */
  private reported: string | undefined;
  private inputFrame: number | undefined;
  private saturationSlider: HTMLKiSliderElement | undefined;
  private editor: HTMLKiInputElement | undefined;

  componentWillLoad(): void {
    this.syncValue();
    this.original = this.value;
  }

  componentDidRender(): void {
    this.syncForm();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    if (this.inputFrame !== undefined) cancelAnimationFrame(this.inputFrame);
    this.inputFrame = undefined;
  }

  @Watch('value')
  syncValue(next: string | null | undefined = this.value): void {
    const value = next ?? '';
    if (this.value !== value) this.value = value;
    const parsed = parseColor(value);
    if (!parsed || value !== formatColor(this.color, this.format))
      this.color = parsed ?? INITIAL_COLOR;
    // While the person types, the field keeps their text and its caret.
    if (!this.typing) {
      this.draft = undefined;
      this.invalidText = false;
      if (this.editor && this.editor.value !== value) this.editor.value = value;
    }
    this.syncForm();
  }

  @Watch('customError')
  protected customErrorChanged(): void {
    this.customErrorWithdrawn = false;
    this.syncForm();
  }

  private get applicationError(): string {
    return this.customErrorWithdrawn ? '' : fieldText(this.customError);
  }

  @Watch('required')
  @Watch('format')
  @Watch('disabled')
  syncForm(): void {
    const value = this.value;
    const parsed = parseColor(value);
    const missing = this.required && value === '';
    const bad = this.invalidText || (value !== '' && !parsed);
    this.internals.setFormValue(
      this.unavailable || !parsed ? null : formatColor(this.color, this.format),
      value,
    );
    const anchor = this.inline ? this.saturationSlider : this.trigger;
    const customError = this.applicationError;
    if (this.unavailable || (!bad && !missing && !customError)) {
      this.internals.setValidity({});
    } else {
      this.internals.setValidity(
        { badInput: bad, valueMissing: missing, customError: Boolean(customError) },
        customError || (bad ? this.t('invalidLabel') : this.t('requiredLabel')),
        anchor,
      );
    }
  }

  /**
   * Validity of the colour picker, as on a native form control: which constraint
   * fails, if any.
   * When NOT to use: do not read it to style the colour picker; the colour picker shows its
   * own invalid state after a blocked submission.
   */
  get validity(): ValidityState {
    return this.internals.validity;
  }

  /**
   * Validation message for the current validity state. Empty when the colour picker
   * is valid.
   * When NOT to use: do not parse or localize the browser's message in
   * application code.
   */
  get validationMessage(): string {
    return this.internals.validationMessage;
  }

  /**
   * Whether the colour picker takes part in constraint validation: false while it
   * is disabled, directly or through a fieldset.
   * When NOT to use: do not use it to test whether the colour picker is disabled;
   * read `disabled` for that.
   */
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  /**
   * Answers at once whether the colour picker satisfies its constraints, firing
   * `invalid` when it does not, exactly as a native field does.
   * When NOT to use: use `reportValidity()` instead when the person should
   * see the problem.
   */
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  /**
   * Like `checkValidity()`, and when the colour picker is invalid the browser shows
   * its message and moves focus to it.
   * When NOT to use: do not call it on every keystroke; it interrupts the
   * person.
   */
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  formResetCallback(): void {
    this.customErrorWithdrawn = true;
    this.value = this.original;
    this.showError = false;
    this.syncValue();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncForm();
  }

  formStateRestoreCallback(state: string | File | FormData): void {
    if (typeof state !== 'string') return;
    this.showError = false;
    this.value = state;
    this.syncValue();
  }

  @Listen('invalid')
  onInvalid(): void {
    this.showError = true;
  }

  private get unavailable(): boolean {
    return this.disabled || this.formDisabled;
  }

  private update(color: Hsv): void {
    this.color = color;
    this.value = formatColor(color, this.format);
    this.draft = undefined;
    this.invalidText = false;
    this.syncForm();
  }

  /** Start an interaction whose intermediate values `input` reports. */
  private begin(): void {
    this.reported ??= this.value;
  }

  /** Report the current value with `input` in the next frame at most once. */
  private reportInput(): void {
    if (this.inputFrame !== undefined) return;
    this.inputFrame = requestAnimationFrame(() => {
      this.inputFrame = undefined;
      this.flushInput();
    });
  }

  private flushInput(): void {
    if (this.inputFrame !== undefined) cancelAnimationFrame(this.inputFrame);
    this.inputFrame = undefined;
    if (this.unavailable || this.value === this.reported) return;
    this.reported = this.value;
    dispatchFormInput(this.host);
  }

  private emitIfChanged(before: string): void {
    const value = this.value;
    if (!this.unavailable && value !== before) {
      this.customErrorWithdrawn = true;
      this.syncForm();
    }
    // A pending frame reports the last value before the confirmation, and a
    // discrete choice reports against the value it replaced.
    this.reported ??= before;
    this.flushInput();
    this.reported = undefined;
    if (this.unavailable || value === before) return;
    dispatchFormChange(this.host);
    this.kiChange.emit({ value });
  }

  private choose(color: Hsv): void {
    if (this.unavailable) return;
    const before = this.value;
    this.update(color);
    this.emitIfChanged(before);
  }

  private point = (event: PointerEvent): void => {
    if (!this.area || this.drag?.pointer !== event.pointerId || this.unavailable) return;
    const bounds = this.area.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const offset = (event.clientX - bounds.left) / bounds.width;
    this.update({
      ...this.color,
      saturation: unit(this.area.matches(':dir(rtl)') ? 1 - offset : offset),
      brightness: unit(1 - (event.clientY - bounds.top) / bounds.height),
    });
    this.reportInput();
  };

  private start = (event: PointerEvent): void => {
    if (this.unavailable || !event.isPrimary || event.button !== 0 || !this.area) return;
    this.area.setPointerCapture(event.pointerId);
    this.drag = { pointer: event.pointerId, value: this.value };
    this.begin();
    this.point(event);
  };

  private end = (event: PointerEvent): void => {
    if (this.drag?.pointer !== event.pointerId) return;
    const before = this.drag.value;
    this.drag = undefined;
    if (event.type !== 'pointerup') this.value = before;
    this.emitIfChanged(before);
  };

  private sliderInput(event: Event, axis: keyof Hsv): void {
    event.stopPropagation();
    if (this.unavailable) return;
    const value = (event.currentTarget as HTMLKiSliderElement).value;
    if (typeof value !== 'number') return;
    this.sliderStart ??= this.value;
    this.begin();
    this.update({ ...this.color, [axis]: axis === 'hue' ? value : value / 100 });
    this.reportInput();
  }

  private sliderChange = (event: Event): void => {
    event.stopPropagation();
    if (this.sliderStart !== undefined) this.emitIfChanged(this.sliderStart);
    this.sliderStart = undefined;
  };

  private textInput = (event: Event): void => {
    event.stopPropagation();
    const draft = (event.currentTarget as HTMLKiInputElement).value;
    const parsed = parseColor(draft);
    this.textStart ??= this.value;
    this.begin();
    this.draft = draft;
    this.invalidText = draft.trim() !== '' && !parsed;
    // A valid colour applies as it is typed; the field keeps the typed text.
    if (parsed && !this.unavailable) {
      this.typing = true;
      this.color = parsed;
      this.value = formatColor(parsed, this.format);
      this.typing = false;
    }
    this.syncForm();
    if (parsed) this.flushInput();
  };

  private commitText = (event: Event): void => {
    event.stopPropagation();
    if (this.unavailable) return;
    const before = this.textStart ?? this.value;
    this.textStart = undefined;
    const text = (event.currentTarget as HTMLKiInputElement).value.trim();
    if (text === before) {
      this.syncValue();
      this.emitIfChanged(before);
      return;
    }
    const parsed = parseColor(text);
    if (parsed) {
      this.update(parsed);
      this.emitIfChanged(before);
    } else if (text === '') {
      this.value = '';
      this.syncValue();
      this.emitIfChanged(before);
    } else {
      // The next valid text still confirms against the colour before editing.
      this.textStart = before;
      this.invalidText = true;
      this.showError = true;
      this.syncForm();
    }
  };

  private renderPanel(error?: string) {
    const { hue, saturation, brightness } = this.color;
    const valueText = this.t('areaValueLabel')
      .replace('{saturation}', String(Math.round(saturation * 100)))
      .replace('{brightness}', String(Math.round(brightness * 100)));
    const selections = new Map<string, Hsv>();
    for (const raw of fieldText(this.swatches).split(',')) {
      const color = parseColor(raw);
      if (color) selections.set(formatColor(color), color);
    }
    const selected = this.value && formatColor(this.color);
    return (
      <div class="editor" role="group" aria-label={this.inline ? this.t('label') : undefined}>
        <div
          part="area"
          aria-hidden="true"
          data-disabled={this.unavailable ? '' : undefined}
          style={{ backgroundColor: `hsl(${String(hue)} 100% 50%)` }}
          ref={(el) => {
            this.area = el;
          }}
          onPointerDown={this.start}
          onPointerMove={this.point}
          onPointerUp={this.end}
          onPointerCancel={this.end}
          onLostPointerCapture={this.end}
        >
          <span
            class="marker"
            style={{
              insetInlineStart: `${String(saturation * 100)}%`,
              insetBlockStart: `${String((1 - brightness) * 100)}%`,
              backgroundColor: formatColor(this.color),
            }}
          />
        </div>
        <div
          class="axes"
          role="group"
          aria-label={this.t('areaLabel')}
          aria-describedby="axes-value"
        >
          <span id="axes-value" hidden>
            {valueText}
          </span>
          <ki-slider
            label={this.t('saturationLabel')}
            step={2}
            value={saturation * 100}
            disabled={this.unavailable}
            onInput={(event) => {
              this.sliderInput(event, 'saturation');
            }}
            onChange={this.sliderChange}
            ref={(slider: HTMLKiSliderElement | undefined) => {
              this.saturationSlider = slider;
            }}
          />
          <ki-slider
            label={this.t('brightnessLabel')}
            step={2}
            value={brightness * 100}
            disabled={this.unavailable}
            onInput={(event) => {
              this.sliderInput(event, 'brightness');
            }}
            onChange={this.sliderChange}
          />
        </div>
        <ki-slider
          class="hue"
          label={this.t('hueLabel')}
          min={0}
          max={360}
          step={1}
          value={hue}
          disabled={this.unavailable}
          onInput={(event) => {
            this.sliderInput(event, 'hue');
          }}
          onChange={this.sliderChange}
          style={{ '--_hue-stops': HUE_STOPS }}
        />
        <ki-input
          label={this.t('inputLabel')}
          ref={(editor: HTMLKiInputElement | undefined) => {
            this.editor = editor;
          }}
          size="sm"
          disabled={this.unavailable}
          value={this.draft ?? this.value}
          customError={error ?? ''}
          onInput={this.textInput}
          onChange={this.commitText}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.isComposing && !consumeRepeatedEnter(event)) {
              event.preventDefault();
              this.commitText(event);
            }
          }}
        />
        {selections.size > 0 && (
          <div class="swatches" role="group" aria-label={this.t('swatchesLabel')}>
            {[...selections].map(([hex, color]) => (
              <button
                key={hex}
                type="button"
                part="swatch"
                onKeyDown={startKeyboardPress}
                onKeyUp={releaseKeyboardPress}
                onBlur={endKeyboardPress}
                aria-label={hex}
                aria-pressed={hex === selected ? 'true' : 'false'}
                disabled={this.unavailable}
                style={{ backgroundColor: this.unavailable ? undefined : hex }}
                onClick={() => {
                  this.choose(color);
                }}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host, () => {
      this.syncForm();
    });
  }

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: ColorPickerText): string {
    this.localized ??= localizer(this.host, 'ki-color-picker');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-color-picker');
    const error =
      (!this.unavailable &&
        (this.applicationError || (this.showError ? this.internals.validationMessage : ''))) ||
      undefined;
    if (this.inline) return this.renderPanel(error);
    const color = this.value && parseColor(this.value) ? formatColor(this.color, this.format) : '';
    return [
      <span class="label" id="label">
        {this.t('label')}
      </span>,
      <button
        type="button"
        id="trigger"
        part="trigger"
        onKeyDown={startKeyboardPress}
        onKeyUp={releaseKeyboardPress}
        onBlur={endKeyboardPress}
        aria-labelledby="label value"
        aria-describedby={error ? 'error' : undefined}
        disabled={this.unavailable}
        ref={(el) => {
          this.trigger = el;
        }}
      >
        <span class="chip" aria-hidden="true" style={{ backgroundColor: color }} />
        <span id="value" class="value">
          {color || this.t('chooseLabel')}
        </span>
        <ki-icon name="chevron-down" aria-hidden="true" />
      </button>,
      <span role="status" id="error" class="error">
        {error}
      </span>,
      <ki-popover for="trigger" label={this.t('label')} arrow={false}>
        {this.renderPanel(error)}
      </ki-popover>,
    ];
  }
}
