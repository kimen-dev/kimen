import { Component, Prop, h } from '@stencil/core';

/**
 * Declares one named source for a `ki-sources` list.
 *
 * @whenToUse As a direct child of `ki-sources`. In HTML provide an `id`,
 * `title` and either a destination or a local excerpt. In guarded specs
 * use `source-id` as the identifier on both the source and its citations.
 * @whenNotToUse For standalone links outside a source list; use `ki-link`.
 * For static pages, search engines and agents, give the source an id and a
 * direct `<a href="https://example.org/study">Study</a>`. Its name and
 * destination take precedence over the title and href on ki-source.
 * @slot - Direct native source link. Use a named HTTP(S) or relative web link.
 */
@Component({ tag: 'ki-source', styleUrl: 'ki-source.css', shadow: true })
export class KiSource {
  /**
   * Source identifier in this document or shadow root. Overrides the native
   * HTML `id` when set. Use this value in guarded specs and in citation refs.
   * @default undefined
   */
  @Prop({ reflect: true }) sourceId?: string;

  /**
   * Source destination. Accepts HTTP(S) URLs and relative web references.
   * The source list shows the resolved hostname. The attribute form links
   * after registration. A direct child anchor owns its own URL and link attributes.
   * Omit for a local excerpt with no navigation destination.
   * @format url
   */
  @Prop({ reflect: true }) href?: string;

  /**
   * Plain-text title of the generated source link. In HTML use the `title`
   * attribute. A direct anchor supplies its own visible and accessible name.
   * @catalogRequired Required for the generated control in guarded specs.
   */
  @Prop({ attribute: 'title', reflect: true }) sourceTitle?: string;

  /**
   * Plain-text excerpt displayed in the source card. Required when there is no destination.
   * @default undefined
   */
  @Prop({ reflect: true }) snippet?: string;

  render() {
    return <slot />;
  }
}
