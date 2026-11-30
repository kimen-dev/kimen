import { Component, Prop, h } from '@stencil/core';

/**
 * One declarative level in a breadcrumb path.
 *
 * Place one native a[href] in the default slot to link before registration.
 * That anchor owns its destination, link attributes and aria-current. The host
 * href and current apply to the text-label mode after registration.
 *
 * @whenToUse declare a direct child of ki-breadcrumb in hierarchy order. Use short labels and a native anchor in each ancestor for static navigation.
 * @whenNotToUse render a standalone link or display an interactive control inside the label.
 * @slot - A native destination or a text label for the breadcrumb.
 */
@Component({
  tag: 'ki-breadcrumb-item',
  styleUrl: 'ki-breadcrumb-item.css',
  shadow: true,
})
export class KiBreadcrumbItem {
  /**
   * Native destination for an ancestor level. Leaves the label as text when omitted.
   * The final text-label level is presented as the current page.
   * @format url
   */
  @Prop({ reflect: true }) href?: string;

  /**
   * Explicitly marks the final level as current. The owning breadcrumb treats
   * its final level as current by position, including when this marker is omitted.
   * @default false
   */
  @Prop({ reflect: true }) current = false;

  render() {
    return <slot />;
  }
}
