import { Component, Element, Prop, State, h } from '@stencil/core';

/**
 * Arranges a page title with its location, supporting details and actions.
 *
 * @whenToUse give a page a consistent heading and place for navigation and actions.
 * @whenNotToUse title dialogs or cards. Use their own heading APIs.
 * @slot breadcrumb - Named breadcrumb navigation, such as ki-breadcrumb.
 * @slot meta - Supporting details such as owners, timestamps and status.
 * @slot actions - Page actions in keyboard order, with at most one primary action.
 * @slot tabs - Optional ki-tabs or other authored section navigation.
 * @part header - The entire page header.
 * @part title-row - The title, description and actions.
 * @part heading - The native page heading.
 * @part description - Supporting copy below the title.
 * @part actions - The action group.
 * @part meta - The supporting detail group.
 */
@Component({ tag: 'ki-page-header', styleUrl: 'ki-page-header.css', shadow: true })
export class KiPageHeader {
  @Element() private readonly host!: HTMLElement;

  /**
   * Visible page title.
   * @catalogRequired
   */
  @Prop() heading = '';

  /** Use 1 for the page title and 2 or 3 for an embedded section. */
  @Prop() headingLevel: '1' | '2' | '3' = '1';

  /** Supporting copy below the heading. */
  @Prop() description?: string;

  @State() private hasActions = false;
  @State() private hasMeta = false;

  componentWillLoad(): void {
    this.hasActions = this.host.querySelector(':scope > [slot="actions"]') !== null;
    this.hasMeta = this.host.querySelector(':scope > [slot="meta"]') !== null;
  }

  private readonly syncGroup = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const occupied = slot
      .assignedNodes()
      .some((node) => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()));
    if (slot.name === 'meta') this.hasMeta = occupied;
    else this.hasActions = occupied;
  };

  render() {
    const headingTag = this.headingLevel === '2' ? 'h2' : this.headingLevel === '3' ? 'h3' : 'h1';
    const Wrapper = headingTag === 'h1' ? 'header' : 'div';
    return (
      <Wrapper part="header">
        <slot name="breadcrumb" />
        <div part="title-row">
          <div class="title">
            {this.heading && h(headingTag, { part: 'heading' }, this.heading)}
            {this.description && <p part="description">{this.description}</p>}
          </div>
          <div part="actions" hidden={!this.hasActions}>
            <slot name="actions" onSlotchange={this.syncGroup} />
          </div>
        </div>
        <div part="meta" hidden={!this.hasMeta}>
          <slot name="meta" onSlotchange={this.syncGroup} />
        </div>
        <slot name="tabs" />
      </Wrapper>
    );
  }
}
