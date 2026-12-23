import { Component, Element, Listen, Prop, State, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import {
  defaultSlotAnchor,
  isNativeAnchorCurrent,
  isNativeAnchorFocusVisible,
  watchDefaultSlotAnchor,
} from '../../utils/default-slot-anchor';
import { formatCount } from '../ki-counter/ki-counter.count';
import { currentDestination } from './ki-mobile-nav-item.current';

/**
 * An icon and visible label for one mobile navigation destination.
 *
 * For static pages, put one native a[href] in the default slot. It works
 * before registration and owns its link attributes, current state and name.
 * The host href and current only apply to the generated link.
 *
 * @whenToUse Place directly in ki-mobile-nav. Register a decorative icon and supply a short visible text label. Leave the catalog click action unset for native navigation.
 * @whenNotToUse For a command on the current page, use a button. For inline navigation outside a bottom bar, use ki-link.
 * @slot - The native destination or its visible label.
 * @part link - The native anchor and focus target.
 * @part indicator - The icon holder and optional current destination pill.
 * @part label - The always-visible destination label.
 */
@Component({
  tag: 'ki-mobile-nav-item',
  styleUrl: 'ki-mobile-nav-item.css',
  shadow: true,
})
export class KiMobileNavItem {
  @Element() private readonly host!: HTMLElement;
  @State() private nativeLink = false;
  @State() private nativeCurrent = false;
  @State() private nativeFocusVisible = false;
  private observer?: MutationObserver;

  /**
   * Destination URL. Relative paths and fragments use native anchor resolution.
   * @catalogRequired Required for the generated control in guarded specs.
   * @format url
   */
  @Prop() href?: string;

  /** Registered icon name. The visible destination text supplies the link name. */
  @Prop() iconName!: string;

  /**
   * Marks this link as the current page.
   * @default false
   */
  @Prop({ reflect: true }) current = false;

  /**
   * Optional count of new items. Only finite counts of at least one are shown.
   * The painted count is abbreviated above 99.
   * @default undefined
   */
  @Prop() count?: number;

  /**
   * Localized suffix for the link name. Use {count} for the full rounded count.
   * @default '{count} new'
   */
  @Prop() countLabel = '{count} new';

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.observer = watchDefaultSlotAnchor(this.host, (anchor) => {
      this.nativeLink = Boolean(anchor);
      this.nativeCurrent = isNativeAnchorCurrent(anchor);
      this.nativeFocusVisible = isNativeAnchorFocusVisible(anchor);
    });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
  }

  @Listen('focusin')
  @Listen('focusout')
  private nativeFocusChanged(event: FocusEvent): void {
    this.nativeFocusVisible = isNativeAnchorFocusVisible(
      defaultSlotAnchor(this.host.children),
      event,
    );
  }

  render() {
    const text = localizer(this.host, 'ki-mobile-nav-item');
    const value = this.count;
    const count = formatCount(value, Number.MAX_VALUE);

    const Tag = this.nativeLink ? 'div' : 'a';
    const current = currentDestination(
      this.current,
      this.nativeLink ? this.nativeCurrent : undefined,
    );

    return (
      <Tag
        part="link"
        class={{
          'native-link': this.nativeLink,
          'native-current': this.nativeLink && current,
          'native-focus-visible': this.nativeFocusVisible,
        }}
        {...(!this.nativeLink && this.href !== undefined ? { href: this.href, tabIndex: 0 } : {})}
        aria-current={!this.nativeLink && current ? 'page' : undefined}
      >
        <span part="indicator" aria-hidden="true">
          <ki-icon name={this.iconName} />
          {value !== undefined && count !== undefined && <ki-counter value={value} />}
        </span>
        <span part="label">
          <slot />
          {!this.nativeLink && count !== undefined && (
            <span class="count-announcement">{`, ${text(count === '1' ? 'countLabelOne' : 'countLabel', this.countLabel).replace('{count}', count)}`}</span>
          )}
        </span>
      </Tag>
    );
  }
}
