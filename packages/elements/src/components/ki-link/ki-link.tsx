import { Component, Element, Prop, State, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

export type KiLinkVariant = 'primary' | 'neutral';
export type KiLinkUnderline = 'always' | 'hover';

/**
 * A native navigation link with Kimen ink, underline, and focus styles.
 * For script-free HTML, author a direct `<a href>` in the default slot.
 * It supplies all navigation attributes and content, including any trailing
 * icon or new-tab announcement. `variant` and `underline` still apply.
 *
 * @whenToUse navigate to a page, section, or resource. Use a descriptive label and keep the default underline in running text. Leave the action binding unset for native navigation.
 * @whenNotToUse perform an action on the current page. Use ki-button variant="ghost" for that. For script-free navigation, use a native anchor directly or in the default slot.
 * @slot - A native a[href] for script-free navigation, or descriptive phrasing content for the href prop. Keep interactive controls out of the link.
 * @slot end - Trailing icon before the external marker in attribute mode. In native anchor mode, put the icon inside the anchor.
 * @part link - The internal anchor when the default slot has no direct a[href].
 */
@Component({
  tag: 'ki-link',
  styleUrl: 'ki-link.css',
  shadow: true,
})
export class KiLink {
  @Element() private readonly host!: HTMLElement;
  @State() private hasNativeAnchor = false;

  /**
   * Destination URL in attribute mode. Required in guarded surfaces.
   * @format url
   * @catalogRequired
   */
  @Prop() href?: string;

  /**
   * Ink role. Primary uses accent ink and neutral uses body ink.
   * @default 'primary'
   */
  @Prop({ reflect: true }) variant: KiLinkVariant = 'primary';

  /**
   * Keep the underline in running text. Use hover for standalone navigation,
   * where placement identifies the link and keyboard focus still underlines it.
   * @default 'always'
   */
  @Prop({ reflect: true }) underline: KiLinkUnderline = 'always';

  /**
   * Requests a new tab with noopener and adds an icon and an accessible
   * announcement. An explicit download still follows native download rules.
   * @default false
   */
  @Prop() external = false;

  /**
   * Localizable text appended to the accessible name in external mode.
   * @default '(opens in a new tab)'
   */
  @Prop() externalLabel = '(opens in a new tab)';

  /**
   * Native download attribute. Set it to an empty string to let the browser
   * choose the file name, or supply a suggested file name.
   */
  @Prop() download?: string;

  /**
   * Native browsing-context name. External links use _blank.
   */
  @Prop() target?: string;

  /**
   * Space-separated native link relationships. External links always include noopener.
   */
  @Prop() rel?: string;

  private observer?: MutationObserver;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.syncNativeAnchor();
    this.observer = new MutationObserver(this.syncNativeAnchor);
    this.observer.observe(this.host, { childList: true, subtree: true, attributeFilter: ['href'] });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
  }

  private syncNativeAnchor = (): void => {
    this.hasNativeAnchor = this.host.querySelector(':scope > a[href]') !== null;
  };

  private get externalRel(): string {
    const tokens = this.rel?.split(/[\t\n\f\r ]+/u).filter(Boolean) ?? [];
    if (!tokens.some((token) => token.toLowerCase() === 'noopener')) tokens.push('noopener');
    return tokens.join(' ');
  }

  render() {
    const text = localizer(this.host, 'ki-link');
    if (this.hasNativeAnchor) return <slot />;

    const target = this.external ? '_blank' : this.target;
    const rel = this.external ? this.externalRel : this.rel;
    return (
      <a
        part="link"
        {...(this.href !== undefined ? { href: this.href } : {})}
        {...(this.download !== undefined ? { download: this.download } : {})}
        {...(target !== undefined ? { target } : {})}
        {...(rel !== undefined ? { rel } : {})}
      >
        <slot />
        <slot name="end" />
        {this.external && (
          <svg
            class="external-icon"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M11 2h7v7h-2V5.4l-6.3 6.3-1.4-1.4L14.6 4H11V2ZM4 5h5v2H5v8h8v-4h2v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
          </svg>
        )}
        {this.external && (
          <span class="external-label">{` ${text('externalLabel', this.externalLabel)}`}</span>
        )}
      </a>
    );
  }
}
