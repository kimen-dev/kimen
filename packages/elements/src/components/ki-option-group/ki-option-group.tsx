import { Component, h, Prop } from '@stencil/core';

/**
 * A named group of options in a `ki-select`, shown under a heading.
 *
 * Like `ki-option`, it is declarative data: the owning `ki-select` paints the
 * heading and the options, announces them as a group named by the label, and
 * skips the heading in keyboard navigation and typeahead. Grouping changes
 * neither the order, the values nor the submitted value.
 *
 * @whenToUse split a long `ki-select` list into named sections, such as the
 * parts of a document or the families of a model list.
 * @whenNotToUse `ki-option-group` outside a `ki-select`, nesting it inside
 * another group, using it in `ki-combobox` (which keeps a flat list), or for a
 * heading that should be selectable (declare an option instead).
 *
 * @slot - `ki-option` children of the group, and `ki-divider` children that
 * separate them. They do not paint here; the select mirrors them.
 */
@Component({
  tag: 'ki-option-group',
  styleUrl: 'ki-option-group.css',
  shadow: true,
})
export class KiOptionGroup {
  /**
   * Heading shown above the group's options and the accessible name of the
   * group in the list.
   * When NOT to use: do not leave it empty; an unnamed group is announced
   * without a name.
   */
  @Prop({ reflect: true }) label!: string;

  render() {
    return <slot />;
  }
}
