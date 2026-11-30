import { Component, Prop, h } from '@stencil/core';

/**
 * Supplies a named value to a description list.
 *
 * @whenToUse place a name and a text or rich value inside ki-description-list.
 * @whenNotToUse render a standalone term or a row in a multi-record table.
 * @slot - The field value, including any links, status badges or copy actions.
 */
@Component({ tag: 'ki-description', styleUrl: 'ki-description.css', shadow: true })
export class KiDescription {
  /**
   * Visible field name, rendered as the term by the parent description list.
   * @catalogRequired
   */
  @Prop({ reflect: true }) name = '';

  render() {
    return <slot />;
  }
}
