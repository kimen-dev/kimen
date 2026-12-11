import '../../../icons/chevron-down.js';

import { Build, Component, Element, Prop, State, Watch, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { initialDisclosureOpen } from '../../utils/ssr-disclosure';
import { formatSourceLabel } from './sources-model';
import { connectSources, type NumberedSource, sameSource } from './sources-scope';

const DEFAULT_ONE = '{count} source';
const DEFAULT_MANY = '{count} sources';

/**
 * A disclosure with the ordered sources behind an answer.
 *
 * @whenToUse To show the evidence behind an answer. Add direct `ki-source`
 * children and place `ki-citation` markers next to the claims they support.
 * @whenNotToUse For ordinary navigation, unrelated links, or form controls.
 * @slot - Direct `ki-source` definitions for this answer.
 * @part disclosure - Native expandable section.
 * @part summary - Disclosure control with the localized source count.
 * @part list - Ordered list of sources.
 * @part source - Source card with a link or a local excerpt.
 * @part number - Source order marker inside the card.
 * @part title - Visible title of the link.
 * @part domain - Hostname derived from the link destination.
 * @part snippet - Optional excerpt.
 */
@Component({ tag: 'ki-sources', styleUrl: 'ki-sources.css', shadow: true })
export class KiSources {
  @Element() private readonly host!: HTMLElement;

  /**
   * Whether the disclosure is expanded. Set to show the list initially.
   * @default false
   */
  @Prop({ mutable: true, reflect: true }) open = false;

  /**
   * Localized summary when there is one source. Use `{count}` for its number.
   * @default '{count} source'
   */
  @Prop() sourceCountLabel = DEFAULT_ONE;

  /**
   * Localized summary for multiple sources. Use `{count}` for their number.
   * @default '{count} sources'
   */
  @Prop() sourcesCountLabel = DEFAULT_MANY;

  @State() private sources: NumberedSource[] = [];

  private disclosure?: HTMLDetailsElement;
  private disconnect: (() => void) | undefined;
  private readonly assignedSlots = new Map<HTMLElement, string>();

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.disconnect = connectSources(this.host, { update: this.update, reveal: this.reveal });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.disconnect?.();
    this.assignSourceSlots([]);
  }

  private assignSourceSlots(sources: NumberedSource[]): void {
    const assigned = new Map(
      sources.flatMap(({ authored, id }) =>
        authored ? [[authored.element, `source-${id}`] as const] : [],
      ),
    );
    for (const [element, slot] of this.assignedSlots) {
      if (!assigned.has(element) && element.getAttribute('slot') === slot)
        element.removeAttribute('slot');
    }
    this.assignedSlots.clear();
    for (const [element, slot] of assigned) {
      if (element.getAttribute('slot') !== slot) element.setAttribute('slot', slot);
      this.assignedSlots.set(element, slot);
    }
  }

  private update = (sources: NumberedSource[]): void => {
    this.assignSourceSlots(sources);
    if (
      sources.length !== this.sources.length ||
      sources.some((source, index) => !sameSource(source, this.sources[index]))
    ) {
      this.sources = sources;
    }
  };

  private reveal = (id: string): boolean => {
    const disclosure = this.disclosure;
    const target =
      this.sources.find((source) => source.id === id)?.authored?.anchor ??
      disclosure?.querySelector<HTMLElement>(`[data-source-id="${CSS.escape(id)}"]`);
    if (!disclosure || !target || this.host.hidden) {
      return false;
    }
    this.open = true;
    target.focus();
    return true;
  };

  // A queued native toggle must see the latest property write even if the
  // next render has not run. User toggles still flow from details to the host.
  @Watch('open')
  protected syncDisclosure(open: boolean): void {
    const disclosure = this.disclosure;
    if (disclosure && disclosure.open !== open) disclosure.open = open;
  }

  // Only a new element takes the property; a later render never rewrites a
  // native toggle with a stale value.
  private adoptDisclosure = (details?: HTMLElement): void => {
    if (Build.isBrowser && details instanceof HTMLDetailsElement && details !== this.disclosure) {
      this.disclosure = details;
      this.open = initialDisclosureOpen(details, this.open);
      details.open = this.open;
    }
  };

  private onToggle = (): void => {
    if (this.disclosure) this.open = this.disclosure.open;
  };

  private renderSource(source: NumberedSource) {
    const number = (
      <span part="number" aria-hidden="true">
        {source.number}
      </span>
    );
    const Card = source.href === undefined ? 'div' : 'a';
    const descriptionId = `details-${String(source.number)}`;
    const description = (
      <span class="description">
        <span part="title">
          {source.authored ? <slot name={`source-${source.id}`} /> : source.title}
        </span>
        <span class="details" id={descriptionId} aria-hidden={source.authored ? undefined : 'true'}>
          {source.domain !== undefined && <span part="domain">{source.domain}</span>}
          {source.snippet && <span part="snippet">{source.snippet}</span>}
        </span>
      </span>
    );
    return (
      <li key={source.id}>
        {source.authored ? (
          <div part="source" class="authored">
            {number}
            {description}
          </div>
        ) : (
          <Card
            part="source"
            {...(source.href === undefined
              ? { role: 'group', 'aria-label': source.title, tabIndex: -1 }
              : { href: source.href, tabIndex: 0 })}
            data-source-id={source.id}
            aria-describedby={descriptionId}
          >
            {number}
            {description}
          </Card>
        )}
      </li>
    );
  }

  render() {
    const text = localizer(this.host, 'ki-sources');
    const count = this.sources.length;
    const template =
      count === 1
        ? text('sourceCountLabel', this.sourceCountLabel) || DEFAULT_ONE
        : text('sourcesCountLabel', this.sourcesCountLabel) || DEFAULT_MANY;
    const summary = formatSourceLabel(template, { count: String(count) });
    return [
      <slot key="definitions" />,
      <details
        key="disclosure"
        part="disclosure"
        {...(!Build.isBrowser && { open: this.open, 'data-ki-ssr-open': String(this.open) })}
        hidden={count === 0}
        onToggle={this.onToggle}
        ref={this.adoptDisclosure}
      >
        <summary part="summary" tabIndex={0}>
          {summary}
          <ki-icon key="chevron" class="chevron" name="chevron-down" aria-hidden="true" />
        </summary>
        <ol part="list">{this.sources.map((source) => this.renderSource(source))}</ol>
      </details>,
    ];
  }
}
