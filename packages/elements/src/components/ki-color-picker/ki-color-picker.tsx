import '../../../icons/chevron-down.js';

import {
  AttachInternals,
  Component,
  Event,
  type EventEmitter,
  Listen,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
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

const INITIAL_COLOR: Hsv = { hue: 0, saturation: 0, brightness: 1 };
const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360]
  .map((hue) => `hsl(${String(hue)} 100% 50%)`)
  .join(', ');

/**
 * A colour field with a palette, a two-dimensional area, and a hue slider.
 *
 * @whenToUse Choose an accent or series colour with an optional preset palette.
 * @whenNotToUse Use a choice control for a list of named options.
 * @catalogAction ki-change
 * @part trigger - Button that opens the colour editor.
 * @part area - Saturation and brightness slider.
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
  /** Accessible name of the colour area. */
  @Prop() areaLabel = 'Saturation and brightness';
  /** Accessible value template for the area. */
  @Prop() areaValueLabel = 'Saturation {saturation}%, brightness {brightness}%';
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

  /** A user committed a new colour. */
  @Event({ eventName: 'ki-change', bubbles: true, composed: true, cancelable: false })
  kiChange!: EventEmitter<{ value: string }>;

  @State() private color = INITIAL_COLOR;
  @State() private formDisabled = false;
  @State() private invalidText = false;
  @State() private showError = false;

  private original = '';
  private draft: string | undefined;
  private area: HTMLDivElement | undefined;
  private trigger: HTMLButtonElement | undefined;
  private drag: { pointer: number; value: string } | undefined;
  private hueStart: string | undefined;

  componentWillLoad(): void {
    this.original = this.value;
    this.syncValue();
  }

  componentDidRender(): void {
    this.syncForm();
  }

  @Watch('value')
  syncValue(): void {
    const parsed = parseColor(this.value);
    if (!parsed || this.value !== formatColor(this.color, this.format))
      this.color = parsed ?? INITIAL_COLOR;
    this.draft = undefined;
    this.invalidText = false;
    this.syncForm();
  }

  @Watch('required')
  @Watch('format')
  @Watch('disabled')
  syncForm(): void {
    const parsed = parseColor(this.value);
    const missing = this.required && !this.value;
    const bad = this.invalidText || (this.value !== '' && !parsed);
    this.internals.setFormValue(
      this.unavailable || !parsed ? null : formatColor(this.color, this.format),
    );
    const anchor = this.inline ? this.area : this.trigger;
    if (this.unavailable || (!bad && !missing)) this.internals.setValidity({});
    else
      this.internals.setValidity(
        bad ? { badInput: true } : { valueMissing: true },
        bad ? this.invalidLabel : this.requiredLabel,
        anchor,
      );
  }

  formResetCallback(): void {
    this.value = this.original;
    this.showError = false;
    this.syncValue();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncForm();
  }

  formStateRestoreCallback(state: string | File | FormData): void {
    if (typeof state === 'string') this.value = state;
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

  private emitIfChanged(before: string): void {
    if (this.value !== before) this.kiChange.emit({ value: this.value });
  }

  private choose(color: Hsv): void {
    if (this.unavailable) return;
    const before = this.value;
    this.update(color);
    this.emitIfChanged(before);
  }

  private changeArea = (event: KeyboardEvent): void => {
    if (this.unavailable) return;
    const { saturation, brightness } = this.color;
    const step = event.shiftKey ? 0.1 : 0.02;
    const rtl = this.area?.matches(':dir(rtl)') ? -1 : 1;
    const shifts: Record<string, [number, number]> = {
      ArrowLeft: [-step * rtl, 0],
      ArrowRight: [step * rtl, 0],
      ArrowDown: [0, -step],
      ArrowUp: [0, step],
      Home: [-1, 0],
      End: [1, 0],
    };
    const delta = Object.hasOwn(shifts, event.key) ? shifts[event.key] : undefined;
    if (!delta) return;
    event.preventDefault();
    this.choose({
      ...this.color,
      saturation: unit(saturation + delta[0]),
      brightness: unit(brightness + delta[1]),
    });
  };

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
  };

  private start = (event: PointerEvent): void => {
    if (this.unavailable || !event.isPrimary || event.button !== 0 || !this.area) return;
    this.area.focus({ preventScroll: true });
    this.area.setPointerCapture(event.pointerId);
    this.drag = { pointer: event.pointerId, value: this.value };
    this.point(event);
  };

  private end = (event: PointerEvent): void => {
    if (this.drag?.pointer !== event.pointerId) return;
    const before = this.drag.value;
    this.drag = undefined;
    if (event.type === 'pointerup') this.emitIfChanged(before);
    else this.value = before;
  };

  private hueInput = (event: Event): void => {
    event.stopPropagation();
    if (this.unavailable) return;
    const hue = (event.currentTarget as HTMLKiSliderElement).value;
    if (typeof hue !== 'number') return;
    this.hueStart ??= this.value;
    this.update({ ...this.color, hue });
  };

  private hueChange = (event: Event): void => {
    event.stopPropagation();
    if (this.hueStart !== undefined) this.emitIfChanged(this.hueStart);
    this.hueStart = undefined;
  };

  private textInput = (event: Event): void => {
    event.stopPropagation();
    this.draft = (event.currentTarget as HTMLKiInputElement).value;
    this.invalidText = this.draft.trim() !== '' && !parseColor(this.draft);
    this.syncForm();
  };

  private commitText = (event: Event): void => {
    event.stopPropagation();
    if (this.unavailable) return;
    const text = (event.currentTarget as HTMLKiInputElement).value.trim();
    const parsed = parseColor(text);
    if (parsed) this.choose(parsed);
    else if (text === '') {
      const before = this.value;
      this.value = '';
      this.syncValue();
      this.emitIfChanged(before);
    } else {
      this.invalidText = true;
      this.showError = true;
      this.syncForm();
    }
  };

  private renderPanel(error?: string) {
    const { hue, saturation, brightness } = this.color;
    const valueText = this.areaValueLabel
      .replace('{saturation}', String(Math.round(saturation * 100)))
      .replace('{brightness}', String(Math.round(brightness * 100)));
    const selections = new Map<string, Hsv>();
    for (const raw of this.swatches.split(',')) {
      const color = parseColor(raw);
      if (color) selections.set(formatColor(color), color);
    }
    const selected = this.value && formatColor(this.color);
    return (
      <div class="editor" role="group" aria-label={this.inline ? this.label : undefined}>
        <div
          part="area"
          role="slider"
          aria-label={this.areaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(saturation * 100)}
          aria-valuetext={valueText}
          aria-disabled={this.unavailable ? 'true' : undefined}
          tabIndex={this.unavailable ? -1 : 0}
          style={{ backgroundColor: `hsl(${String(hue)} 100% 50%)` }}
          ref={(el) => {
            this.area = el;
          }}
          onKeyDown={this.changeArea}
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
        <ki-slider
          class="hue"
          label={this.hueLabel}
          min={0}
          max={360}
          step={1}
          value={hue}
          disabled={this.unavailable}
          onInput={this.hueInput}
          onChange={this.hueChange}
          style={{ '--_hue-stops': HUE_STOPS }}
        />
        <ki-input
          label={this.inputLabel}
          size="sm"
          disabled={this.unavailable}
          value={this.draft ?? this.value}
          customError={error ?? ''}
          onInput={this.textInput}
          onChange={this.commitText}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.isComposing) {
              event.preventDefault();
              this.commitText(event);
            }
          }}
        />
        {selections.size > 0 && (
          <div class="swatches" role="group" aria-label={this.swatchesLabel}>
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
                style={{ backgroundColor: hex }}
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

  render() {
    const error =
      !this.unavailable && this.showError && !this.internals.validity.valid
        ? this.internals.validationMessage
        : undefined;
    if (this.inline) return this.renderPanel(error);
    const color = this.value && parseColor(this.value) ? formatColor(this.color, this.format) : '';
    return [
      <span class="label" id="label">
        {this.label}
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
        <span id="value">{color || this.chooseLabel}</span>
        <ki-icon name="chevron-down" aria-hidden="true" />
      </button>,
      <span role="status" id="error">
        {error}
      </span>,
      <ki-popover for="trigger" label={this.label} arrow={false}>
        {this.renderPanel(error)}
      </ki-popover>,
    ];
  }
}
