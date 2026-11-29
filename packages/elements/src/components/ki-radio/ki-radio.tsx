import { Component, Element, h, Prop, State } from '@stencil/core';
import { forwardHostClick } from '../../utils/host-click';
import { watchDefaultSlot } from '../../utils/slot-content';

/* eslint-disable jsx-a11y/label-has-associated-control -- The slotted option label is the accessible text for the native input inside the shadow label. */

/**
 * One option in a token-styled radio group.
 *
 * @whenToUse place inside `ki-radio-group` when a person must choose
 * exactly one of a small visible set.
 * @whenNotToUse `ki-radio` standalone, multiple selection,
 * or authored selection state; set the parent group's `value` instead.
 *
 * @slot - Option label. This is the accessible name and activation surface.
 * @part control - Visual ring and selected dot.
 * @part label - Wrapper around the option label.
 */
@Component({
  tag: 'ki-radio',
  styleUrl: 'ki-radio.css',
  shadow: { delegatesFocus: true },
})
export class KiRadio {
  @Element() private readonly host!: HTMLElement;

  /**
   * Submission value projected by the parent `ki-radio-group` when this option
   * is selected. Omit for native radio parity with value `"on"`.
   * When NOT to use: do not use `value` to author selection; set the group's
   * `value` property or attribute.
   *
   * @default 'on'
   */
  @Prop({ reflect: true }) value = 'on';

  /**
   * Prevents this option from being selected or focused. Disabled options are
   * skipped by group arrow navigation and omitted from form submission when
   * selected before becoming disabled.
   * When NOT to use: do not use disabled as a temporary loading state.
   *
   * @default false
   */
  @Prop({ reflect: true, mutable: true }) disabled = false;

  private releaseHostClick: (() => void) | undefined;

  /** Whether the default slot holds label content (spec 007 S32). */
  @State() private hasLabel = false;

  private releaseLabel: (() => void) | undefined;

  connectedCallback(): void {
    // `radio.click()` selects the option, as on a native radio (S27 of
    // ki-radio-group, which owns the selection and its events).
    this.releaseHostClick?.();
    this.releaseHostClick = forwardHostClick(this.host, () =>
      this.host.shadowRoot?.querySelector('input'),
    );
    this.releaseLabel?.();
    this.releaseLabel = watchDefaultSlot(this.host, (filled) => {
      this.hasLabel = filled;
    });
  }

  disconnectedCallback(): void {
    this.releaseHostClick?.();
    this.releaseHostClick = undefined;
    this.releaseLabel?.();
    this.releaseLabel = undefined;
  }

  render() {
    return (
      <label>
        <input
          type="radio"
          tabIndex={this.disabled ? -1 : 0}
          disabled={this.disabled}
          value={this.value}
        />
        <span part="control" aria-hidden="true"></span>
        <span part="label" hidden={!this.hasLabel}>
          <slot />
        </span>
      </label>
    );
  }
}
