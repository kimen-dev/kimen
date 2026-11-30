import '../../../icons/minimize-2.js';
import { Component, Event, type EventEmitter, h, Prop } from '@stencil/core';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { arrayData } from '../../utils/array-data';
import {
  normalizeContext,
  normalizeSegments,
  type KiContextSegment,
} from './ki-context-meter.data';

const listRole = 'list';
const series = [
  'var(--ki-context-meter-series-1)',
  'var(--ki-context-meter-series-2)',
  'var(--ki-context-meter-series-3)',
];

/**
 * Context window usage with a warning and an inspectable token breakdown.
 * @whenToUse Show the remaining capacity of a conversation and where its tokens are spent.
 * @whenNotToUse Report billing, upload progress or unrelated quotas.
 * @part trigger - Button with the current share.
 * @part breakdown - Content of the anchored popover.
 * @part bar - Decorative segmented usage track.
 * @part warning - Text shown above the configured threshold.
 * @catalogAction ki-compact
 */
@Component({ tag: 'ki-context-meter', styleUrl: 'ki-context-meter.css', shadow: true })
export class KiContextMeter {
  /**
   * Number of context tokens used.
   * @catalogRequired
   */
  @Prop() used = 0;

  /**
   * Total token capacity of the context window.
   * @catalogRequired
   */
  @Prop() max = 0;

  /** Token counts by source. */
  @Prop({ attribute: null }) segments?: readonly KiContextSegment[];

  /** JSON array of labelled token counts for HTML and declarative surfaces. */
  @Prop({ attribute: 'segments' }) segmentsJson?: string;

  /** Fraction from 0 to 1 at or above which the warning appears. */
  @Prop() warnAt = 0.85;

  /** Accessible name of the meter; also prefixes the trigger description. */
  @Prop() label = 'Context used';

  /** Accessible name and title of the breakdown. */
  @Prop() breakdownLabel = 'Context window';

  /** Trigger summary. {percent} and {max} are replaced with formatted counts. */
  @Prop() usageLabel = '{percent} of {max} tokens';

  /** Warning shown at the threshold. */
  @Prop() warningLabel = 'Almost full';

  /** Label of the unused capacity. */
  @Prop() freeLabel = 'Free';

  /** Label of used tokens not assigned to a segment. */
  @Prop() otherLabel = 'Other';

  /** Set to offer the application a compaction request. */
  @Prop() compactable = false;

  /** Visible label of the compaction action. */
  @Prop() compactLabel = 'Compact conversation';

  /** Requests compaction of the conversation. */
  @Event({ eventName: 'ki-compact', cancelable: false })
  kiCompact!: EventEmitter<void>;

  render() {
    const { capacity, value, share } = normalizeContext(this.used, this.max);
    const format = (amount: number) => compactCount.format(amount);
    const percent = percentage.format(share);
    const summary = this.usageLabel
      .replaceAll('{percent}', () => percent)
      .replaceAll('{max}', () => format(capacity));
    const segments = normalizeSegments(arrayData(this.segments, this.segmentsJson), value);
    const other = value - segments.reduce((sum, segment) => sum + segment.value, 0);
    if (other > 0) segments.push({ label: this.otherLabel, value: other });
    const warning =
      capacity > 0 &&
      share >= (Number.isFinite(this.warnAt) ? Math.min(1, Math.max(0, this.warnAt)) : 0.85);
    return [
      <span
        key="meter"
        class="sr-only"
        role="meter"
        aria-label={this.label}
        aria-valuemin={0}
        aria-valuemax={capacity || 1}
        aria-valuenow={value}
        aria-valuetext={summary}
      />,
      <button
        key="trigger"
        id="context-trigger"
        part="trigger"
        type="button"
        tabIndex={0}
        onKeyDown={startKeyboardPress}
        onKeyUp={releaseKeyboardPress}
        onBlur={endKeyboardPress}
        aria-label={`${this.label}: ${summary}${warning ? ` · ${this.warningLabel}` : ''}`}
      >
        <ki-progress
          label={this.label}
          class="ring"
          data-warning={warning ? '' : undefined}
          shape="circular"
          aria-hidden="true"
          value={value}
          max={capacity}
        />
        {percent}
        {warning && <span part="warning">{this.warningLabel}</span>}
      </button>,
      <ki-popover key="popover" for="context-trigger" label={this.breakdownLabel} arrow={false}>
        <div part="breakdown">
          <strong>{this.breakdownLabel}</strong>
          <div part="bar" aria-hidden="true">
            {segments.map((segment, index) => (
              <span
                key={index}
                style={{
                  inlineSize: `${String((segment.value / capacity) * 100)}%`,
                  '--_series': series[index % series.length],
                }}
              />
            ))}
          </div>
          <ul role={listRole}>
            {segments.map((segment, index) => (
              <li key={index}>
                <span
                  class="swatch"
                  aria-hidden="true"
                  style={{ '--_series': series[index % series.length] }}
                />
                <span dir="auto">{segment.label}</span>
                <span>{format(segment.value)}</span>
              </li>
            ))}
            <li>
              <span class="swatch" aria-hidden="true" />
              <span>{this.freeLabel}</span>
              <span>{format(capacity - value)}</span>
            </li>
          </ul>
          {this.compactable && (
            <ki-button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => this.kiCompact.emit()}
            >
              <ki-icon slot="start" name="minimize-2" />
              {this.compactLabel}
            </ki-button>
          )}
        </div>
      </ki-popover>,
    ];
  }
}
const compactCount = new Intl.NumberFormat(undefined, {
  notation: 'compact',
  maximumFractionDigits: 1,
});
const percentage = new Intl.NumberFormat(undefined, { style: 'percent' });
