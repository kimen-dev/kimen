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
import { localizer, watchLocale } from '../../utils/locale';
import { singularKey, singularLabels } from './ki-board-column.text';

type CountLabelProp = `${keyof typeof singularLabels}Label`;

type BoardColumnText = 'addLabel' | 'countLabel' | 'limitLabel' | 'overLimitLabel';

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
    const supplied = this.suppliedLabels?.countLabel;
    if (supplied !== undefined) return supplied;
    if (!this.countLabelsReady) return undefined as never;
    return '{count} cards';
  }
  set countLabel(template: string) {
    this.setCountLabel(template, 'countLabel');
  }

  /** Localized count with a limit. */
  @Prop()
  get limitLabel(): string {
    const supplied = this.suppliedLabels?.limitLabel;
    if (supplied !== undefined) return supplied;
    if (!this.countLabelsReady) return undefined as never;
    return '{count} cards, limit {limit}';
  }
  set limitLabel(template: string) {
    this.setCountLabel(template, 'limitLabel');
  }

  /** Localized count above the limit. */
  @Prop()
  get overLimitLabel(): string {
    const supplied = this.suppliedLabels?.overLimitLabel;
    if (supplied !== undefined) return supplied;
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

  private countLabelsReady = false;

  constructor() {
    // Stencil reassigns own props on first connection. The label accessors
    // already run through the prototype proxies, which track template writes.
    for (const state of Object.keys(singularLabels)) {
      const prop = `${state}Label`;
      if (Object.getOwnPropertyDescriptor(this, prop)?.get) Reflect.deleteProperty(this, prop);
    }
    this.countLabelsReady = true;
  }

  // Attribute changes also matter when their value matches the public default.
  @AttrDeserialize('countLabel')
  @AttrDeserialize('limitLabel')
  @AttrDeserialize('overLimitLabel')
  protected setCountLabel(template?: string | null, prop?: string): string {
    const key = prop as CountLabelProp;
    const supplied = template ?? undefined;
    if (this.suppliedLabels?.[key] !== supplied) {
      this.suppliedLabels = { ...this.suppliedLabels, [key]: supplied };
    }
    return this[key];
  }

  componentWillLoad(): void {
    this.countCards();
  }

  private countCards = (): void => {
    this.count = this.host.querySelectorAll(':scope > ki-board-card').length;
  };

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: BoardColumnText): string {
    this.localized ??= localizer(this.host, 'ki-board-column');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-board-column');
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
        ? (singular ??
          this.suppliedLabels?.[prop] ??
          localizer(this.host, 'ki-board-column')(singularKey(state), singularLabels[state]))
        : this.t(prop);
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
              label={this.t('addLabel').replaceAll('{column}', this.label)}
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
