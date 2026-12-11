import { Component, Element, Host, Prop, State, h } from '@stencil/core';
import { sparklineBars, sparklinePath, sparklineValues } from './sparkline-data';

export type KiSparklineType = 'line' | 'bar';

/**
 * Displays a small inline trend with a named endpoint.
 *
 * @whenToUse Add recent shape to a statistic, table cell or short piece of text.
 * @whenNotToUse When readers need exact values, selection or axes.
 * @part image - Graphic containing the trend, drawn as a line or as bars.
 */
@Component({ tag: 'ki-sparkline', styleUrl: 'ki-sparkline.css', shadow: true })
export class KiSparkline {
  @Element() private host!: HTMLElement;

  /** Finite observations, oldest first, as a number array or comma-separated attribute.
   * @catalogStructured sparkline-values
   * @attributeType string
   */
  @Prop() values!: readonly number[] | string;

  /** Name the trend and its period. */
  @Prop() label?: string;

  /** Subject of an agent-generated trend. Used as the name when label is omitted.
   * @catalogRequired
   */
  @Prop() heading?: string;

  /** Finding to announce with an agent-generated trend.
   * @catalogRequired
   */
  @Prop() description?: string;

  /** Ink for the trend. Defaults to primary, the rust categorical mark. */
  @Prop({ reflect: true }) tone: 'primary' | 'neutral' = 'primary';

  /** Shape of the trend. Defaults to line. A bar draws one bar per value from a zero baseline: positive values rise above it, negative values fall below it. */
  @Prop() type?: KiSparklineType = 'line';

  /** Fill below the trend line. Defaults to false. */
  @Prop() area = false;

  /** Width in pixels. Omit to fill the available space.
   * @minimum 1
   */
  @Prop({ reflect: true }) width?: number;

  /** Height in pixels. Defaults to 28.
   * @minimum 1
   */
  @Prop() height = 28;

  @State() private available = 0;
  private observer?: ResizeObserver;

  connectedCallback() {
    this.observer ??= new ResizeObserver(([entry]) => {
      if (entry) this.available = entry.contentRect.width;
    });
    this.observer.observe(this.host);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
  }

  render() {
    const name = this.label?.trim() ? this.label : this.heading;
    const values = sparklineValues(this.values);
    const width = this.available > 0 ? this.available : (this.width ?? 96);
    const height = Number.isFinite(this.height) && this.height > 0 ? this.height : 28;
    if (!name || values.length < 2) return null;
    const inlineSize = this.width && this.width > 0 ? `${String(this.width)}px` : '';
    if (this.type === 'bar') {
      return (
        <Host style={{ inlineSize }}>
          <div
            class="bars"
            part="image"
            role="img"
            aria-label={name}
            aria-describedby={this.description ? 'sparkline-description' : undefined}
            style={{ blockSize: `${String(height)}px` }}
          >
            {this.description && (
              <span id="sparkline-description" hidden>
                {this.description}
              </span>
            )}
            {sparklineBars(values).map(({ start, size }, index) => (
              <span class="slot" key={String(index)}>
                <span
                  class="bar"
                  style={{
                    insetBlockStart: `${String(start * 100)}%`,
                    blockSize: `${String(size * 100)}%`,
                  }}
                />
              </span>
            ))}
          </div>
        </Host>
      );
    }
    const { line, area, end } = sparklinePath(values, Math.max(1, width), height, false);
    return (
      <Host style={{ inlineSize }}>
        <svg
          part="image"
          role="img"
          aria-label={name}
          aria-describedby={this.description ? 'sparkline-description' : undefined}
          viewBox={`0 0 ${String(width)} ${String(height)}`}
          style={{ blockSize: `${String(height)}px` }}
        >
          {this.description && <desc id="sparkline-description">{this.description}</desc>}
          {this.area && <path class="area" d={area} />}
          <path class="line" d={line} />
          <circle cx={end[0]} cy={end[1]} r="2.75" />
        </svg>
      </Host>
    );
  }
}
