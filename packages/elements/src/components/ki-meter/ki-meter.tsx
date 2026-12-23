import '../../../icons/circle-check.js';
import '../../../icons/circle-x.js';
import '../../../icons/info.js';
import '../../../icons/triangle-alert.js';

import { Component, Element, Prop, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { formatExactNumber } from '../../utils/format-exact-number';
import { formatLocale } from '../../utils/format-locale';
import {
  gaugeTarget,
  meterBands,
  meterLevel,
  thresholdStatus,
  type MeterThreshold,
} from './ki-meter.math';

export type KiMeterVariant = 'bar' | 'bullet' | 'gauge';
export type KiMeterTone = 'primary' | 'success' | 'warning' | 'danger';

const icons = {
  primary: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-x',
} as const;

const gaugeArc = 'M14 68 A54 54 0 0 1 122 68';

/**
 * Displays a measured level within known limits.
 *
 * @whenToUse Show usage, quota, score or a measured level against a target.
 * @whenNotToUse For task advancement, use ki-progress. For a value without limits, use ki-stat.
 * @part label - Visible name of the measurement.
 * @part value - Formatted measurement with its unit.
 * @part track - Full range of the measurement.
 * @part indicator - Filled portion showing the current level.
 * @part band - A neutral reference interval in bullet form.
 * @part target - Marker for a reference value.
 * @part status - State icon and words.
 */
@Component({ tag: 'ki-meter', styleUrl: 'ki-meter.css', shadow: true })
export class KiMeter {
  @Element() private host!: HTMLElement;

  /** Visible and accessible name of the measurement.
   * @catalogRequired
   */
  @Prop() label!: string;

  /** Current measurement, clamped to the range.
   * @catalogRequired
   */
  @Prop() value = 0;

  /** Lower bound. Defaults to zero. */
  @Prop() min = 0;

  /** Upper bound. Defaults to 100. An invalid range falls back to 0–100. */
  @Prop() max = 100;

  /** Presentation of the measurement. Defaults to bar. */
  @Prop() variant: KiMeterVariant = 'bar';

  /** Reference value for a bullet or gauge, clamped to the range. */
  @Prop() target?: number;

  /** Up to two distinct interior bullet band edges, separated by commas. */
  @Prop() bands = '';

  /** State tone for explicit status words. Defaults to primary. */
  @Prop() tone: KiMeterTone = 'primary';

  /** Explicit state words. Overrides a computed threshold and displays with an icon. */
  @Prop() status?: string;

  /** Inclusive lower thresholds with a tone and visible status words.
   * @catalogStructured meter-thresholds
   */
  @Prop({ attribute: null }) thresholds?: readonly MeterThreshold[];

  /** Unit printed beside the current level and target. */
  @Prop() unit = '';

  /** Caption for a bullet or gauge target. Defaults to Target. */
  @Prop() targetLabel = 'Target';

  private unwatchLocale: (() => void) | undefined;

  // Private: a public lifecycle method would change the frozen root signature.
  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const localized = localizer(this.host, 'ki-meter');
    const { min, max, value, ratio } = meterLevel(this.min, this.max, this.value);
    const variant = this.variant === 'gauge' || this.variant === 'bullet' ? this.variant : 'bar';
    const target =
      variant !== 'bar' && this.target !== undefined && Number.isFinite(this.target)
        ? meterLevel(min, max, this.target)
        : undefined;
    const threshold = this.status?.trim()
      ? { status: this.status.trim(), tone: this.tone }
      : thresholdStatus({ min, max, value, ratio }, this.thresholds ?? []);
    const tone = threshold?.tone;
    const icon = tone && Object.hasOwn(icons, tone) ? icons[tone] : icons.primary;
    const format = formatExactNumber(formatLocale(this.host));
    const text = (amount: number) =>
      [format(amount), this.unit].filter(Boolean).join(this.unit === '%' ? '' : ' ');
    const valueText = text(value);
    const targetText = target
      ? `${localized('targetLabel', this.targetLabel)}: ${text(target.value)}`
      : undefined;
    const edges =
      variant === 'bullet'
        ? meterBands(this.bands, min, max).map((edge) => meterLevel(min, max, edge).ratio * 100)
        : [];
    const indicatorStyle = { inlineSize: `${String(ratio * 100)}%` };
    return (
      <div
        role="meter"
        aria-label={this.label}
        aria-valuemin={String(min)}
        aria-valuemax={String(max)}
        aria-valuenow={String(value)}
        aria-valuetext={[valueText, threshold?.status, targetText].filter(Boolean).join(', ')}
        class={variant}
        data-tone={tone}
      >
        {variant === 'gauge' ? (
          <div class="dial">
            {/* Scaled by the width alone, from the top: the box is shorter than the arc. */}
            <svg viewBox="0 0 136 78" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
              <path class="track-edge" d={gaugeArc} />
              <path part="track" d={gaugeArc} pathLength="100" />
              {ratio > 0 && (
                <path
                  part="indicator"
                  d={gaugeArc}
                  pathLength="100"
                  stroke-dasharray={`${String(ratio * 100)} 100`}
                />
              )}
              {target && (
                <g>
                  <line class="target-halo" {...gaugeTarget(target.ratio)} />
                  <line part="target" {...gaugeTarget(target.ratio)} />
                </g>
              )}
            </svg>
            <span part="value">{valueText}</span>
          </div>
        ) : null}
        <div class="reading">
          <span part="label">{this.label}</span>
          {variant !== 'gauge' && <span part="value">{valueText}</span>}
        </div>
        {variant !== 'gauge' && (
          <div part="track" aria-hidden="true">
            {edges.slice(0, -1).map((edge, index) => (
              <span
                part="band"
                key={edge}
                style={{
                  insetInlineStart: `${String(edge)}%`,
                  inlineSize: `${String((edges[index + 1] ?? edge) - edge)}%`,
                }}
              />
            ))}
            <span part="indicator" style={indicatorStyle} />
            {target && (
              <span part="target" style={{ insetInlineStart: `${String(target.ratio * 100)}%` }} />
            )}
          </div>
        )}
        {targetText && <span class="target-text">{targetText}</span>}
        {threshold && (
          <span part="status">
            <ki-icon name={icon} size="sm" aria-hidden="true" />
            {threshold.status}
          </span>
        )}
      </div>
    );
  }
}
