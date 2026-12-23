import {
  Build,
  Component,
  Element,
  Listen,
  Prop,
  State,
  forceUpdate,
  h,
  type VNode,
} from '@stencil/core';
import {
  defaultSlotAnchor,
  isNativeAnchorCurrent,
  isNativeAnchorFocusVisible,
} from '../../utils/default-slot-anchor';
import { getIcon, subscribeIcons } from '../../utils/icon-registry.mjs';
import { localizer, watchLocale } from '../../utils/locale';
import {
  DEFAULT_COUNT_LABEL,
  normalizeSidebarCount,
  sidebarCountLabelParts,
} from './ki-sidebar-item.label';

const sidebarTag = ['ki', 'sidebar'].join('-');
// The library loader supplies the overlay. Direct imports register it once
// alongside the sidebar instead of pulling the overlay into each item bundle.
const tooltipTag = ['ki', 'tooltip'].join('-');

/**
 * One destination in a sidebar.
 *
 * For static pages, put one native a[href] in the default slot. It works
 * before registration and owns its link attributes, current state and name.
 * The host href and current only apply to the generated link.
 *
 * @whenToUse link to a named destination in ki-sidebar or ki-sidebar-group.
 * Register ki-tooltip once when using direct component imports for a rail.
 * @whenNotToUse for commands, nested controls, or standalone links outside the sidebar.
 * @slot - The destination as a native anchor, text or static inline content.
 * @slot start - One decorative icon that overrides icon-name. SVGs use the sidebar icon size.
 * @part item - Navigation link or static row.
 * @part start - Leading icon holder.
 * @part label - Destination text.
 * @part count - Expanded pill or rail dot.
 */
@Component({
  tag: 'ki-sidebar-item',
  styleUrl: 'ki-sidebar-item.css',
  shadow: true,
})
export class KiSidebarItem {
  @Element() private readonly host!: HTMLElement;

  /**
   * Destination resolved by a native link. Omit for a static row.
   * @format url
   */
  @Prop() href?: string;

  /** Mark this destination as the current page. */
  @Prop({ reflect: true }) current = false;

  /** Positive unread count. Fractional values round down. */
  @Prop() count?: number;

  /** Accessible count template, using the {label} and {count} placeholders. */
  @Prop() countLabel = DEFAULT_COUNT_LABEL;

  /** Name of a registered Lucide glyph. Import its per-icon entry point first. */
  @Prop() iconName?: string;

  @State() private rail = false;
  @State() private name = '';
  @State() private hasStart = false;
  @State() private nativeLink = false;
  @State() private nativeCurrent = false;
  @State() private nativeFocusVisible = false;

  private observer?: MutationObserver;
  private unwatchLocale: (() => void) | undefined;
  private stopListening: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    const sidebar = this.host.closest(sidebarTag);
    this.readContent();
    const readMode = () => {
      this.rail = this.host.toggleAttribute(
        'data-rail',
        (sidebar?.hasAttribute('collapsed') && !sidebar.hasAttribute('data-ki-drawer')) ?? false,
      );
    };
    readMode();
    this.observer = new MutationObserver(() => {
      readMode();
      this.readContent();
    });
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['href', 'slot', 'aria-current'],
    });
    if (sidebar)
      this.observer.observe(sidebar, {
        attributes: true,
        attributeFilter: ['collapsed', 'data-ki-drawer'],
      });
    // The glyph can register after the first render, for example when the lazy loader imports it.
    if (Build.isBrowser) {
      this.stopListening = subscribeIcons((name) => {
        if (name === this.iconName) forceUpdate(this.host);
      });
    }
    forceUpdate(this.host);
  }

  componentWillLoad(): void {
    if (!this.host.hasAttribute('role')) this.host.setAttribute('role', 'listitem');
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.stopListening?.();
    this.stopListening = undefined;
  }

  @Listen('focusin')
  @Listen('focusout')
  private nativeFocusChanged(event: FocusEvent): void {
    this.nativeFocusVisible = isNativeAnchorFocusVisible(
      defaultSlotAnchor(this.host.children),
      event,
    );
  }

  private readContent(): void {
    const text: string[] = [];
    let hasStart = false;
    for (const node of this.host.childNodes) {
      const isElement = node.nodeType === Node.ELEMENT_NODE;
      const slot = isElement ? (node as globalThis.Element).getAttribute('slot') : null;
      if (slot) {
        hasStart ||= slot === 'start';
      } else if (isElement || node.nodeType === Node.TEXT_NODE) {
        text.push(node.textContent ?? '');
      }
    }
    const anchor = defaultSlotAnchor(this.host.children);
    this.nativeLink = Boolean(anchor);
    this.nativeCurrent = isNativeAnchorCurrent(anchor);
    this.nativeFocusVisible = isNativeAnchorFocusVisible(anchor);
    this.hasStart = hasStart;
    this.name = text.join('').replace(/\s+/gu, ' ').trim();
  }

  // Typed, so its declaration names the runtime types the package ships
  // instead of the Stencil compiler, which consumers do not install.
  render(): VNode {
    const count = normalizeSidebarCount(this.count);
    const [before, after] = sidebarCountLabelParts(
      this.name,
      this.nativeLink ? undefined : count,
      localizer(this.host, 'ki-sidebar-item')(
        count === 1 ? 'countLabelOne' : 'countLabel',
        this.countLabel,
      ),
    );
    const icon = this.iconName && getIcon(this.iconName) ? this.iconName : undefined;
    const isLink = !this.nativeLink && typeof this.href === 'string';
    const glyph = icon ? h('ki-icon', { name: icon }) : (Array.from(this.name)[0] ?? '');

    const start = h(
      'span',
      { part: 'start', 'aria-hidden': 'true', class: { 'no-start': !this.hasStart && !icon } },
      h('slot', { name: 'start' }, glyph),
    );
    // The generated link names the count through adjacent text. An authored
    // link includes its own count text inside the anchor.
    const countText = (text: string) =>
      isLink && text ? h('span', { class: { 'sr-only': true } }, text) : null;
    const text = h('span', { part: 'label' }, [countText(before), h('slot'), countText(after)]);
    const marker =
      count === undefined
        ? null
        : h(
            'span',
            { part: 'count' },
            h('ki-counter', { tone: 'neutral', value: count, dot: this.rail }),
          );

    const item = h(
      isLink ? 'a' : 'span',
      {
        part: 'item',
        class: {
          'native-link': this.nativeLink,
          'native-current': this.nativeCurrent,
          'native-focus-visible': this.nativeFocusVisible,
        },
        href: this.nativeLink ? undefined : this.href,
        tabIndex: isLink ? 0 : undefined,
        'aria-current': isLink && this.current ? 'page' : undefined,
      },
      [start, text, marker],
    );

    return h(
      tooltipTag,
      { label: this.rail ? `${before}${this.name}${after}` : '', placement: 'end' },
      item,
    );
  }
}
