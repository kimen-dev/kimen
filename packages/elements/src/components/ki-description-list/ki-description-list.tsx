import { Component, Element, Prop, State, h } from '@stencil/core';

let nextListId = 0;

/**
 * Displays the named fields of a single record as a native description list.
 *
 * @whenToUse present details of one deployment, invoice, person or tool call.
 * @whenNotToUse compare multiple records or collect input.
 * @slot - Direct ki-description children, in reading order.
 * @part list - The native description list.
 * @part row - A single term and definition pair.
 * @part term - The visible field name.
 * @part value - The field value.
 */
@Component({ tag: 'ki-description-list', styleUrl: 'ki-description-list.css', shadow: true })
export class KiDescriptionList {
  @Element() private readonly host!: HTMLElement;

  /** Rows align field names. Columns stack each name above its value. */
  @Prop({ reflect: true }) layout: 'rows' | 'columns' = 'rows';

  /**
   * Accessible name for the list. Use the same text as the visible record heading.
   * @catalogRequired
   */
  @Prop() label = '';

  /** Reduce the vertical space between fields with compact density. */
  @Prop({ reflect: true }) density: 'default' | 'compact' = 'default';

  @State() private items: { slot: string; name: string }[] = [];
  private readonly slots = new Map<Element, string>();
  private readonly prefix = `description-${String(++nextListId)}-`;
  private nextSlot = 0;
  private observer?: MutationObserver;

  connectedCallback(): void {
    this.syncItems();
    this.observer = new MutationObserver(this.syncItems);
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['name', 'hidden'],
    });
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
  }

  private readonly syncItems = (): void => {
    const items = Array.from(this.host.children).filter(
      (child) => child.localName === 'ki-description' && !child.hasAttribute('hidden'),
    );

    for (const [item, slot] of this.slots) {
      if (items.includes(item)) continue;
      if (item.getAttribute('slot') === slot) item.removeAttribute('slot');
      this.slots.delete(item);
    }

    const next = items.map((item) => {
      let slot = this.slots.get(item);
      if (!slot) {
        slot = this.prefix + String(++this.nextSlot);
        this.slots.set(item, slot);
        item.setAttribute('slot', slot);
      }
      return { slot, name: item.getAttribute('name') ?? '' };
    });

    if (
      next.length !== this.items.length ||
      next.some((item, index) => {
        const previous = this.items.at(index);
        return item.slot !== previous?.slot || item.name !== previous.name;
      })
    ) {
      this.items = next;
    }
  };

  render() {
    return (
      <dl part="list" aria-label={this.label || undefined}>
        {this.items.map(({ slot, name }) => (
          <div part="row" key={slot}>
            <dt part="term">{name}</dt>
            <dd part="value">
              <slot name={slot} />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
}
