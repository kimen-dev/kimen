import '../../../icons/plus.js';

import {
  AttrDeserialize,
  Component,
  Element,
  Event,
  type EventEmitter,
  Prop,
  State,
  h,
} from '@stencil/core';

const singularLabels = {
  count: '{count} card',
  limit: '{count} card, limit {limit}',
  overLimit: '{count} card, limit {limit}, over limit',
};

type CountLabelProp = `${keyof typeof singularLabels}Label`;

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
  @Prop()
  get countLabel(): string {
    if (this.suppliedLabels?.countLabel !== undefined) return this.suppliedLabels.countLabel;
    if (!this.countLabelsReady) return undefined as never;
    return '{count} cards';
  }
  set countLabel(template: string) {
    this.setCountLabel(template, 'countLabel');
  }

  /** Localized count with a limit. */
  @Prop()
  get limitLabel(): string {
    if (this.suppliedLabels?.limitLabel !== undefined) return this.suppliedLabels.limitLabel;
    if (!this.countLabelsReady) return undefined as never;
    return '{count} cards, limit {limit}';
  }
  set limitLabel(template: string) {
    this.setCountLabel(template, 'limitLabel');
  }

  /** Localized count above the limit. */
  @Prop()
  get overLimitLabel(): string {
    if (this.suppliedLabels?.overLimitLabel !== undefined)
      return this.suppliedLabels.overLimitLabel;
    if (!this.countLabelsReady) return undefined as never;
    return '{count} cards, limit {limit}, over limit';
  }
  set overLimitLabel(template: string) {
    this.setCountLabel(template, 'overLimitLabel');
  }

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
  @State() private suppliedLabels?: Partial<Record<CountLabelProp, string | undefined>>;

  // Stencil reassigns the host's own props on first connection. Keep omitted
  // labels undefined through that step, then expose their documented defaults.
  private countLabelsReady = false;

  // Attribute changes also matter when their value matches the public default.
  @AttrDeserialize('countLabel')
  @AttrDeserialize('limitLabel')
  @AttrDeserialize('overLimitLabel')
  protected deserializeCountLabel(template?: string | null, prop?: string): string {
    return this.setCountLabel(template, prop as CountLabelProp);
  }

  private setCountLabel(template: string | null | undefined, prop: CountLabelProp): string {
    const supplied = template ?? undefined;
    if (this.suppliedLabels?.[prop] !== supplied) {
      this.suppliedLabels = { ...this.suppliedLabels, [prop]: supplied };
    }
    return this[prop];
  }

  componentWillLoad(): void {
    this.countLabelsReady = true;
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
    const prop = `${state}Label` as const;
    const singular = over
      ? this.singularOverLimitLabel
      : limited
        ? this.singularLimitLabel
        : this.singularCountLabel;
    const template =
      this.count === 1
        ? (singular ?? this.suppliedLabels?.[prop] ?? singularLabels[state])
        : this[prop];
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
