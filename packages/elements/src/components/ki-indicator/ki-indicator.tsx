import { AttrDeserialize, Component, Host, h, Prop } from '@stencil/core';
import { readIntegerAttribute } from '../../utils/integer-attribute';
import { normalizeIndicatorCount, normalizeIndicatorCurrent } from './ki-indicator.position';

/**
 * A non-interactive page-position indicator: one dot per position of a
 * bounded sequence, exactly one highlighted as current.
 *
 * @whenToUse show the current position within a bounded, sequential set of
 * peer views whose navigation lives elsewhere: carousel slides, unlabeled
 * onboarding steps, gallery pages. Wire `count` and `current` (1-based) to
 * the sequence the consumer renders and give it a `label` (required
 * authoring: assistive technology reads one graphic named
 * "<label>, <current> / <count>"). Below two positions an indicator carries
 * no information.
 * @whenNotToUse section navigation (ki-tabs), task completion or loading
 * (ki-progress), labeled step flows (ki-stepper), interactive pagination
 * (ki-pagination — the indicator takes no focus and no input; navigation
 * belongs to the composing carousel's own controls), or conveying quantity
 * without a current position. Position
 * changes are never announced by the indicator itself (no live region): the
 * composing carousel owns announcements.
 *
 * @part indicator - The row container: layout and the token-driven gap.
 * @part dot - Every dot: size, shape and color.
 * @part dot-current - Additionally on the current dot: the highlight treatment.
 */
@Component({
  tag: 'ki-indicator',
  styleUrl: 'ki-indicator.css',
  shadow: true,
})
export class KiIndicator {
  /**
   * Number of positions (non-negative integer): one dot renders per
   * position, in position order. A missing, non-numeric or negative value
   * renders zero dots — an authoring mistake by catalog guidance, never an
   * error state or a rendering failure (empty ki-list precedent).
   * At most 20 positions render, and the catalog accepts no more: the
   * indicator serves a short sequence of peer views, 20 dots are the longest
   * row that fits a 320 CSS px viewport (the WCAG reflow width) in both
   * shipped themes, and one dot renders per position, so the bound also caps
   * the work a single node can demand. A larger value renders 20.
   * @default undefined
   * @minimum 0
   * @maximum 20
   */
  @Prop() count?: number;

  /**
   * The current position, 1-based to match the exposed position text
   * ("2 / 5"). Exactly one dot presents the current appearance whenever
   * `count` >= 1: values above `count` clamp to the last position, values
   * below 1 and non-numeric values fall back to the first. Updates
   * re-render in place — the highlight and the exposed text follow
   * immediately, re-applying the normalization. The catalog accepts
   * 1 to 20, the positions a bounded `count` can have.
   * @default undefined
   * @minimum 1
   * @maximum 20
   */
  @Prop() current?: number;

  /**
   * Accessible name of the sequence ("Slide position"). The exposed name
   * combines it with the wordless numeric position —
   * "<label>, <current> / <count>" — on a single non-interactive graphic;
   * without a label the name degrades to the bare position text (documented
   * as required authoring). The label is never rendered visually
   * and position changes are never announced (no live region).
   */
  @Prop() label!: string;

  @AttrDeserialize('count')
  @AttrDeserialize('current')
  private deserializePosition(value: string | null): number | undefined {
    return readIntegerAttribute(value);
  }

  render() {
    const count = normalizeIndicatorCount(this.count);
    const current = normalizeIndicatorCurrent(this.current, count);
    const position = `${String(current)} / ${String(count)}`;
    // FR-005: one structural graphic on the host — dots stay presentational
    // by construction (descendants of an img role expose nothing of their
    // own). Zero dots convey nothing, so the empty row is decorative — an
    // unnamed graphic would be an axe violation, not information.
    const label = this.label ? `${this.label}, ${position}` : position;
    return (
      <Host
        role={count ? 'img' : undefined}
        aria-label={count ? label : undefined}
        aria-hidden={count ? undefined : 'true'}
      >
        <div part="indicator">
          {Array.from({ length: count }, (_, index) => (
            <span part={index + 1 === current ? 'dot dot-current' : 'dot'}></span>
          ))}
        </div>
      </Host>
    );
  }
}
