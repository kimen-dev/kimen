import '../../../icons/plus.js';

import { Component, Element, Event, type EventEmitter, Prop, State, h } from '@stencil/core';

const countLabels = {
  count: { singular: '{count} card', plural: '{count} cards' },
  limit: { singular: '{count} card, limit {limit}', plural: '{count} cards, limit {limit}' },
  overLimit: {
    singular: '{count} card, limit {limit}, over limit',
    plural: '{count} cards, limit {limit}, over limit',
  },
};

/**
 * A named workflow lane with a count and optional work-in-progress limit.
 *
 * @whenToUse Group direct ki-board-card children under a workflow stage.
 * @whenNotToUse For an independent panel outside a ki-board.
 * @slot - Direct ki-board-card children, in insertion order.
 * @part heading - Workflow stage name.
 * @part lane - Named lane surface.
 * @part count - Count and limit.
 */
@Component({ tag: 'ki-board-column', styleUrl: 'ki-board-column.css', shadow: true })
export class KiBoardColumn {
  /** Stable application ID. In HTML, the host id also works. @catalogRequired */
  @Prop({ reflect: true }) columnId?: string;

  @Element() private host!: HTMLElement;

  /** Workflow stage name. @catalogRequired */
  @Prop() label = '';

  /** Advisory work-in-progress limit. @minimum 0 */
  @Prop() wipLimit?: number;

  /** Show the add action. */
  @Prop() addable = false;

  /** Localized add action. */
  @Prop() addLabel = 'Add to {column}';

  /** Localized count. */
  @Prop() countLabel = '{count} cards';

  /** Localized count with a limit. */
  @Prop() limitLabel = '{count} cards, limit {limit}';

  /** Localized count above the limit. */
  @Prop() overLimitLabel = '{count} cards, limit {limit}, over limit';

  /** Text for one card without a limit. Use {count}. Falls back to the existing wording when omitted. */
  @Prop() singularCountLabel?: string;

  /** Text for one card at or below the limit. Use {count} and {limit}. Falls back to the existing wording when omitted. */
  @Prop() singularLimitLabel?: string;

  /** Text for one card above the limit. Use {count} and {limit}. Falls back to the existing wording when omitted. */
  @Prop() singularOverLimitLabel?: string;

  /** Requests a new card in this column. */
  @Event({ eventName: 'ki-card-add', bubbles: true, composed: true, cancelable: false })
  kiCardAdd!: EventEmitter<{ column: string }>;

  @State() private count = 0;

  componentWillLoad(): void {
    this.countCards();
  }

  private countCards = (): void => {
    this.count = this.host.querySelectorAll(':scope > ki-board-card').length;
  };

  render() {
    const limit = this.wipLimit;
    const limited = limit !== undefined && Number.isInteger(limit) && limit >= 0;
    const over = limited && this.count > limit;
    const state = over ? 'overLimit' : limited ? 'limit' : 'count';
    const plural = this[`${state}Label`];
    const defaults = countLabels[state];
    const singular = over
      ? this.singularOverLimitLabel
      : limited
        ? this.singularLimitLabel
        : this.singularCountLabel;
    const template =
      this.count === 1
        ? (singular ?? (plural === defaults.plural ? defaults.singular : plural))
        : plural;
    const label = template
      .replaceAll('{count}', String(this.count))
      .replaceAll('{limit}', String(limit));
    return (
      <section part="lane" aria-label={this.label || undefined}>
        <div class="column-heading">
          <span part="heading">{this.label}</span>
          {over ? (
            <ki-badge part="count" size="xs" tone="danger">
              {label}
            </ki-badge>
          ) : (
            <span part="count">{label}</span>
          )}
          {this.addable && (
            <ki-icon-button
              size="xs"
              variant="quaternary"
              label={this.addLabel.replaceAll('{column}', this.label)}
              onClick={() => this.kiCardAdd.emit({ column: this.columnId ?? this.host.id })}
            >
              <ki-icon name="plus" />
            </ki-icon-button>
          )}
        </div>
        <slot onSlotchange={this.countCards} />
      </section>
    );
  }
}
