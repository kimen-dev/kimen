import { Component, Host, Prop, h } from '@stencil/core';

/**
 * Declares an image and caption in a ki-lightbox.
 *
 * @whenToUse Supply a gallery image in HTML or in a guarded UI spec.
 * @whenNotToUse Use ki-image when the image belongs inline on the page.
 */
@Component({ tag: 'ki-lightbox-item', styleUrl: 'ki-lightbox-item.css', shadow: true })
export class KiLightboxItem {
  /** Relative or HTTP(S) image URL. @format url @catalogRequired */
  @Prop({ reflect: true }) src = '';

  /** Image description and modal name. @catalogRequired */
  @Prop({ reflect: true }) alt = '';

  /** Optional plain-text caption. */
  @Prop({ reflect: true }) caption?: string;

  render() {
    return <Host hidden />;
  }
}
