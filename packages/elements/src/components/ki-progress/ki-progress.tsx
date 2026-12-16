import { AttrDeserialize, Component, h, Prop, PropSerialize } from '@stencil/core';
import { readIntegerAttribute } from '../../utils/integer-attribute';
import { clampValue, normalizeMax, resolveShape } from './ki-progress.math';

export type KiProgressShape = 'linear' | 'circular';

interface ProgressBaseAttributes {
  'aria-label'?: string | undefined;
  'aria-valuemax': string;
  'aria-valuemin': string;
  'aria-valuenow'?: string | undefined;
  class: string;
  role: string;
}

/**
 * A token-styled, non-interactive progress indicator for known or unknown
 * duration work.
 *
 * @whenToUse communicate advancement of an ongoing task such as upload,
 * download, installation or multi-step processing. Use `value`/`max` when
 * the completed fraction is known; use `indeterminate` when work is ongoing
 * but its duration cannot be measured, including loading-indicator use cases.
 * Choose `linear` in page flows and lists, and `circular` in compact or
 * centered placements. Always set `label` to what is progressing.
 * @whenNotToUse static measurements within a known range such as disk
 * usage or scores (gauge/meter), step-by-step wizard navigation (stepper),
 * skeleton placeholders while content loads, or operations that finish in
 * under about one second.
 *
 * @part track - The full channel or ring: track ink and radius/stroke geometry.
 * @part indicator - The advancing fill or arc: indicator ink and indeterminate
 * animation.
 */
@Component({
  tag: 'ki-progress',
  styleUrl: 'ki-progress.css',
  shadow: true,
})
export class KiProgress {
  /**
   * Completed amount. Presentation and ARIA clamp this value to `0..max`;
   * malformed values fall back to `0`. Ignored while `indeterminate` is set.
   * When to use: set with `max` for determinate task advancement.
   * When NOT to use: do not set a fabricated value for unknown-duration work;
   * set `indeterminate` instead.
   *
   * @default 0
   */
  @Prop({ reflect: true }) value = 0;

  /**
   * Total amount. Non-finite, zero or negative values normalize to `100` for
   * presentation and ARIA.
   * When to use: set when a determinate task's total is not 100.
   * When NOT to use: omit for conventional percentage-style progress.
   *
   * @default 100
   */
  @Prop({ reflect: true }) max = 100;

  /**
   * Unknown-duration mode. When set, no completed fraction or current value is
   * exposed. Its motion is declared only when reduced motion is not requested.
   * When to use: show ongoing work whose duration or total cannot be measured.
   * When NOT to use: do not use for known fractions; use `value` and `max`.
   *
   * @default false
   */
  @Prop({ reflect: true }) indeterminate = false;

  /**
   * Structural presentation. Use `linear` in page flows and lists; use
   * `circular` in compact or centered placements. Unknown values render linear.
   * When NOT to use: do not use shape to encode semantic status or task intent.
   *
   * @default 'linear'
   */
  @Prop({ reflect: true }) shape: KiProgressShape = 'linear';

  /**
   * Accessible name applied to the internal progressbar. Always set this to
   * what is progressing, such as "Uploading report.pdf". Without it the
   * element renders but exposes no accessible name, so the catalog contract
   * requires it.
   * When NOT to use: do not use a generic label such as "Loading" when the
   * task can be named more specifically.
   */
  @Prop({ reflect: true }) label!: string;

  @AttrDeserialize('value')
  @AttrDeserialize('max')
  private deserializeAmount(value?: string | null, prop?: string): number {
    return readIntegerAttribute(value ?? null) ?? (prop === 'max' ? 100 : 0);
  }

  // Stencil skips deserialization of its own serialized property writes.
  @PropSerialize('value')
  @PropSerialize('max')
  private serializeAmount(value?: number): string | null {
    return value === undefined ? null : String(value);
  }

  private get normalizedMax(): number {
    return normalizeMax(this.max);
  }

  private get clampedValue(): number {
    return clampValue(this.value, this.normalizedMax);
  }

  private get resolvedShape(): KiProgressShape {
    return resolveShape(this.shape);
  }

  private get fraction(): number {
    return this.clampedValue / this.normalizedMax;
  }

  private baseAttributes(): ProgressBaseAttributes {
    const attrs: ProgressBaseAttributes = {
      'aria-valuemax': String(this.normalizedMax),
      'aria-valuemin': '0',
      class: `base base-${this.resolvedShape}`,
      role: 'progressbar',
    };

    if (this.label) {
      attrs['aria-label'] = this.label;
    }

    if (!this.indeterminate) {
      attrs['aria-valuenow'] = String(this.clampedValue);
    }

    return attrs;
  }

  private renderLinear() {
    return (
      <div part="track">
        <div part="indicator" />
      </div>
    );
  }

  private renderCircular() {
    // The user grid matches the default 40px size token (ring outer edge at
    // r = 18 fills the box at 4px stroke). non-scaling-stroke keeps the CSS
    // stroke-width token in screen pixels, so the public size and
    // track-width tokens stay independent: a theme or consumer resizing the
    // ring (material3 ships 48px) never thickens the stroke. Dash geometry
    // is already scale-free via pathLength="100".
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle
          part="track"
          cx="20"
          cy="20"
          r="18"
          pathLength="100"
          vector-effect="non-scaling-stroke"
        />
        <circle
          part="indicator"
          cx="20"
          cy="20"
          r="18"
          pathLength="100"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    );
  }

  render() {
    const attrs = this.baseAttributes();
    const children =
      this.resolvedShape === 'circular' ? this.renderCircular() : this.renderLinear();

    if (this.indeterminate) {
      return <div {...attrs}>{children}</div>;
    }

    return (
      <div
        {...attrs}
        style={{
          '--_ki-progress-fraction': String(this.fraction),
          '--_ki-progress-dash': String(this.fraction * 100),
          // Paint guard: round stroke caps paint a dot even at dash length
          // 0, so the arc hides entirely at fraction 0.
          '--_ki-progress-indicator-opacity': this.fraction === 0 ? '0' : '1',
        }}
      >
        {children}
      </div>
    );
  }
}
