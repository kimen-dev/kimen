import { Component, Element, Host, Prop, State, h } from '@stencil/core';
import { sparklinePath, sparklineValues } from './sparkline-data';

/**
 * Displays a small inline trend with a named endpoint.
 *
 * @whenToUse Add recent shape to a statistic, table cell or short piece of text.
 * @whenNotToUse When readers need exact values, selection or axes.
 * @part image - SVG containing the trend.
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
    const { line, area, end } = sparklinePath(
      values,
      Math.max(1, width),
      height,
      this.host.matches(':dir(rtl)'),
    );
    return (
      <Host style={{ inlineSize: this.width && this.width > 0 ? `${String(this.width)}px` : '' }}>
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
