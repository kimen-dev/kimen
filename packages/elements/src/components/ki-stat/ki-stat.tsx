import { AttrDeserialize, Component, Element, Prop, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import '../../../icons/trending-down.js';
import '../../../icons/trending-up.js';

import { deltaPresentation, formatStatNumber, statNumber } from './ki-stat.presentation';

function metricLocale(host: HTMLElement): string | undefined {
  let element: Element | null = host;
  while (element) {
    const lang = element.getAttribute('lang')?.trim();
    if (lang) {
      return lang;
    }
    const root = element.getRootNode();
    element = element.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  return undefined;
}

/**
 * A key metric with an optional comparison against a reference period.
 *
 * @whenToUse Summarize one numeric metric in a dashboard or report. Set
 * direction to lower-is-better for metrics such as latency and neutral for
 * changes that carry no favorable or unfavorable meaning.
 * @whenNotToUse Present a sequence of readings or inspect multiple data
 * points. Use a chart or table with a text equivalent for that data.
 * @slot chart - An optional sparkline after the summary. Give informative
 * charts a textual equivalent, and hide charts that repeat the summary.
 * @part card - The surface containing the metric and chart.
 * @part label - The visible metric label.
 * @part value - The formatted current reading and its unit.
 * @part comparison - The optional row with delta and reference period.
 * @part delta - The trend glyph and formatted comparison magnitude.
 * @part trend - The decorative rising or falling trend glyph.
 * @part reference - The visible comparison period.
 */
@Component({
  tag: 'ki-stat',
  styleUrl: 'ki-stat.css',
  shadow: true,
})
export class KiStat {
  @Element() private host!: HTMLElement;

  /** Localized name of the metric, such as "Median render time". */
  @Prop() label!: string;

  /**
   * Current reading. A number, or a string holding one in decimal notation, is
   * formatted for the locale and keeps a written plus sign. Any other string,
   * such as "12,5" or "n/a", is shown as written.
   */
  @Prop() value!: number | string;

  /** Literal suffix for decimal readings, such as "ms". */
  @Prop() unit?: string;

  /** Number-format options for the reading. Set this JavaScript property to an Intl options object. */
  @Prop({ attribute: null }) format?: Intl.NumberFormatOptions;

  /**
   * Optional change. The sign of a number determines the trend and its
   * magnitude is displayed. A string that is not one number is shown as
   * written, with no trend.
   */
  @Prop() delta?: number | string;

  /** Number-format options for the change. Defaults to format. Set this property to an Intl options object. */
  @Prop({ attribute: null }) deltaFormat?: Intl.NumberFormatOptions;

  /**
   * Which direction is favorable for this metric. Use neutral to avoid a judgment.
   * @default 'higher-is-better'
   */
  @Prop() direction: 'higher-is-better' | 'lower-is-better' | 'neutral' = 'higher-is-better';

  /** Localized comparison period, such as "vs last week". */
  @Prop() deltaLabel?: string;

  /**
   * Localized spoken direction for a positive delta.
   * @default 'up'
   */
  @Prop() upLabel = 'up';

  /**
   * Localized spoken direction for a negative delta.
   * @default 'down'
   */
  @Prop() downLabel = 'down';

  // A plain number reads back as a number; anything else keeps its text, so
  // that neither a plus sign nor a decimal comma is lost.
  @AttrDeserialize('value')
  @AttrDeserialize('delta')
  private deserializeReading(written: string | null): number | string | undefined {
    if (written === null) return undefined;
    const number = written.trim().startsWith('+') ? undefined : statNumber(written);
    return number ?? written;
  }

  private renderComparison(locale: string | undefined, text: ReturnType<typeof localizer>) {
    const amount = formatStatNumber(
      this.delta,
      locale,
      this.unit,
      this.deltaFormat ?? this.format,
      true,
    );
    if (amount === undefined) {
      return undefined;
    }

    // Text that is not one number says nothing about which way it moved.
    const delta = statNumber(this.delta) ?? 0;
    const { icon, tone } = deltaPresentation(delta, this.direction);
    const reference = this.deltaLabel?.trim();
    const trend =
      delta > 0
        ? text('upLabel', this.upLabel)
        : delta < 0
          ? text('downLabel', this.downLabel)
          : undefined;
    return {
      phrase: [trend, amount, reference].filter(Boolean).join(' '),
      visual: (
        <div key="comparison" part="comparison">
          <span key="delta" part="delta" data-tone={tone}>
            {icon && <ki-icon key="trend" part="trend" name={icon} />}
            <bdi key="amount">{amount}</bdi>
          </span>
          {reference && (
            <span key="reference" part="reference">
              {reference}
            </span>
          )}
        </div>
      ),
    };
  }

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
    const text = localizer(this.host, 'ki-stat');
    const locale = metricLocale(this.host);
    const label = typeof this.label === 'string' ? this.label.trim() : undefined;
    const value = formatStatNumber(this.value, locale, this.unit, this.format);
    const comparison = value === undefined ? undefined : this.renderComparison(locale, text);
    const phrase = [label, value, comparison?.phrase].filter(Boolean).join(', ');

    return (
      <div key="card" part="card">
        {phrase && (
          <p key="summary" class="summary">
            {phrase}
          </p>
        )}
        <div key="visual" aria-hidden="true">
          {label && (
            <p key="label" part="label">
              {label}
            </p>
          )}
          {value && (
            <p key="value" part="value">
              <bdi key="reading">{value}</bdi>
            </p>
          )}
          {comparison?.visual}
        </div>
        <slot key="chart" name="chart" />
      </div>
    );
  }
}
