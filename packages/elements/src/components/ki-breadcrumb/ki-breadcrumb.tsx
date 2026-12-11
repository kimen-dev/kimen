import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import '../../../icons/more-horizontal.js';
import { Component, Element, Prop, State, Watch, h } from '@stencil/core';

import { AnchoredOverlay } from '../../utils/anchored-overlay';
import { anchoredOverlayPosition } from '../../utils/anchored-overlay-layout';
import { defaultSlotAnchor } from '../../utils/default-slot-anchor';
import { getVerticalKeyboardIntent, isNavigationIntent } from '../../utils/keyboard-intent';
import { rovingFocusIndex } from '../../utils/roving-focus';
import { typeaheadIndex } from '../../utils/typeahead';
import {
  formatMoreLabel,
  getCollapsedRange,
  selectBreadcrumbOverflow,
} from './ki-breadcrumb.layout';
import { localizer, watchLocale } from '../../utils/locale';

let nextDestination = 0;
const ITEM_TAG = 'ki-breadcrumb-item';
const DEFAULT_LABEL = 'Breadcrumb';
const DEFAULT_MORE_LABEL = 'Show {n} more levels';
const positionMenu = anchoredOverlayPosition({ placement: 'bottom-start' });

function resolveLabel(value: string | null | undefined, fallback: string): string {
  const label = value?.trim();
  return label === undefined || label.length === 0 ? fallback : label;
}

interface BreadcrumbLevel {
  label: string;
  href: string | null;
  anchor: HTMLAnchorElement | undefined;
  slot: string | undefined;
}

type BreadcrumbText = 'label' | 'moreLabel';

/**
 * A path of ancestor links ending at the current page, with optional overflow.
 *
 * @whenToUse show the current page in a deeper hierarchy using direct ki-breadcrumb-item children ordered from root to current.
 * @whenNotToUse switch between peer routes, toggle peer panels, or display progress through a form.
 * @slot - Direct ki-breadcrumb-item children in hierarchy order.
 * @part navigation - The named navigation landmark.
 * @part list - The ordered list of visible levels.
 * @part list-item - A list entry for a level or the overflow control.
 * @part link - A visible native ancestor link.
 * @part current - The current page label.
 * @part label - The label of an ancestor with no destination.
 * @part more-button - The overflow menu button.
 * @part menu - The anchored menu of collapsed levels.
 * @part menu-item - A destination or unavailable level in the overflow menu.
 */
@Component({
  tag: 'ki-breadcrumb',
  styleUrl: 'ki-breadcrumb.css',
  shadow: true,
})
export class KiBreadcrumb {
  @Element() private readonly host!: HTMLElement;
  @State() private levels: BreadcrumbLevel[] = [];
  @State() private open = false;

  /** Accessible name of the navigation landmark. @default 'Breadcrumb' */
  @Prop() label = DEFAULT_LABEL;

  /**
   * Optional overflow threshold. Above it, keep the first and last two levels
   * visible. Positive values are rounded down and clamped to four. Omit this
   * prop, or pass a non-positive or non-finite value, to show the full trail.
   */
  @Prop() maxItems?: number;

  /**
   * Localizable name of the overflow control. Use {n} for the hidden level count.
   * @default 'Show {n} more levels'
   */
  @Prop() moreLabel = DEFAULT_MORE_LABEL;

  private readonly overlay = new AnchoredOverlay();
  private observer?: MutationObserver;
  private readonly destinationSlots = new Map<Element, { name: string; authored: string | null }>();
  private menu: HTMLElement | undefined;
  private trigger: HTMLButtonElement | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.refreshLevels();
    this.observer = new MutationObserver(this.refreshLevels);
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['href', 'hidden', 'slot'],
    });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.closeMenu();
    for (const item of this.destinationSlots.keys()) this.releaseDestinationSlot(item);
  }

  @Watch('maxItems')
  protected thresholdChanged(): void {
    this.closeMenu(getCollapsedRange(this.levels.length, this.maxItems) !== undefined);
  }

  private useDestinationSlot(item: Element): string {
    let slot = this.destinationSlots.get(item);
    if (!slot) {
      slot = {
        name: `destination-${String(++nextDestination)}`,
        authored: item.getAttribute('slot'),
      };
      this.destinationSlots.set(item, slot);
    }
    if (item.getAttribute('slot') !== slot.name) item.setAttribute('slot', slot.name);
    return slot.name;
  }

  private releaseDestinationSlot(item: Element): void {
    const slot = this.destinationSlots.get(item);
    if (item.getAttribute('slot') === slot?.name) {
      if (slot.authored === null) item.removeAttribute('slot');
      else item.setAttribute('slot', slot.authored);
    }
    this.destinationSlots.delete(item);
  }

  private readonly refreshLevels = (): void => {
    const levels: BreadcrumbLevel[] = [];
    const nativeItems = new Set<Element>();
    for (const child of this.host.children) {
      if (child.localName !== ITEM_TAG || child.hasAttribute('hidden')) continue;
      const anchor = defaultSlotAnchor(child.children);
      if (anchor) nativeItems.add(child);
      levels.push({
        label: [...child.childNodes]
          .filter((node) => !(node instanceof globalThis.Element && node.getAttribute('slot')))
          .map((node) => node.textContent ?? '')
          .join('')
          .trim()
          .replace(/\s+/gu, ' '),
        href: (child as HTMLElement & { href?: string }).href ?? child.getAttribute('href'),
        anchor,
        slot: anchor ? this.useDestinationSlot(child) : undefined,
      });
    }
    for (const item of this.destinationSlots.keys()) {
      if (!nativeItems.has(item)) this.releaseDestinationSlot(item);
    }
    if (
      levels.length === this.levels.length &&
      levels.every((level, index) => {
        const previous = this.levels[index];
        return (
          level.label === previous?.label &&
          level.href === previous.href &&
          level.anchor === previous.anchor &&
          level.slot === previous.slot
        );
      })
    ) {
      return;
    }
    this.closeMenu(getCollapsedRange(levels.length, this.maxItems) !== undefined);
    this.levels = levels;
  };

  private get menuItems(): HTMLElement[] {
    return [...(this.menu?.querySelectorAll<HTMLElement>('[part="menu-item"], slot') ?? [])]
      .map((item) => {
        if (item instanceof HTMLSlotElement) {
          const level = item.assignedElements()[0];
          return (level && defaultSlotAnchor(level.children)) ?? item;
        }
        return item;
      })
      .filter((item) => item instanceof HTMLAnchorElement || item.hasAttribute('tabindex'));
  }

  private openMenu(edge: 'first' | 'last'): void {
    if (
      !this.trigger ||
      !this.overlay.show(this.menu, this.trigger, {
        position: positionMenu,
        outsidePointer: true,
        escape: true,
        onDismiss: (reason) => {
          this.closeMenu(reason === 'escape');
        },
      })
    ) {
      return;
    }

    this.open = true;
    const items = this.menuItems;
    items.at(edge === 'first' ? 0 : -1)?.focus();
  }

  private closeMenu(restoreFocus = false): void {
    if (this.open) {
      this.open = false;
      this.overlay.hide(restoreFocus ? true : undefined);
    }
  }

  private readonly handleTriggerClick = (): void => {
    if (this.open) {
      this.closeMenu(true);
    } else {
      this.openMenu('first');
    }
  };

  private readonly handleTriggerKeyDown = (event: KeyboardEvent): void => {
    startKeyboardPress(event);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.openMenu(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  };

  private readonly handleOverflowFocusOut = (event: FocusEvent): void => {
    const boundary = event.currentTarget as HTMLLIElement;
    const next = event.relatedTarget;
    if (!boundary.contains(next as Node | null) && !this.menuItems.includes(next as HTMLElement)) {
      this.closeMenu();
    }
  };

  private readonly handleMenuKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Tab') {
      // Resume the browser's sequential focus order from the menu button.
      this.closeMenu(true);
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      if (event.target instanceof HTMLAnchorElement) {
        event.target.click();
      }
      return;
    }

    const items = this.menuItems;
    const current = items.findIndex((item) => item === event.target);
    const intent = getVerticalKeyboardIntent(event.key);
    if (isNavigationIntent(intent)) {
      event.preventDefault();
      const index = rovingFocusIndex(items, current, intent, { wrap: true });
      if (index !== null) items[index]?.focus();
    } else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) {
      const index = typeaheadIndex(
        items.map((item) => ({ label: item.textContent || '' })),
        event.key,
        current,
      );
      items[index]?.focus();
    }
  };

  private readonly handleDestination = (event: MouseEvent): void => {
    if (event.composedPath().some((target) => target instanceof HTMLAnchorElement)) {
      this.closeMenu(true);
    }
  };

  private renderLevel(level: BreadcrumbLevel, index: number) {
    const current = index === this.levels.length - 1;
    return (
      <li key={level.slot ?? index} part="list-item">
        {level.slot ? (
          <slot name={level.slot} />
        ) : current ? (
          <span part="current" aria-current="page">
            <span>{level.label}</span>
          </span>
        ) : level.href !== null ? (
          <a part="link" href={level.href} tabIndex={0}>
            <span>{level.label}</span>
          </a>
        ) : (
          <span part="label">
            <span>{level.label}</span>
          </span>
        )}
      </li>
    );
  }

  private renderOverflow(levels: BreadcrumbLevel[]) {
    const name = formatMoreLabel(
      resolveLabel(
        this.t('moreLabel'),
        localizer(this.host, 'ki-breadcrumb')('moreLabel', DEFAULT_MORE_LABEL),
      ),
      levels.length,
    );
    const menuRole = levels.some((level) => level.anchor) ? undefined : 'menu';
    const itemRole = menuRole ? 'menuitem' : undefined;
    return (
      <li key="overflow" part="list-item" onFocusout={this.handleOverflowFocusOut}>
        <button
          part="more-button"
          ref={(trigger) => {
            this.trigger = trigger;
          }}
          type="button"
          tabIndex={0}
          aria-label={name}
          aria-haspopup={menuRole}
          aria-controls="overflow-menu"
          aria-expanded={this.open ? 'true' : 'false'}
          onClick={this.handleTriggerClick}
          onKeyDown={this.handleTriggerKeyDown}
          onKeyUp={releaseKeyboardPress}
          onBlur={endKeyboardPress}
        >
          <ki-icon name="more-horizontal" aria-hidden="true" />
        </button>
        <div
          part="menu"
          ref={(menu) => {
            this.menu = menu;
          }}
          id="overflow-menu"
          role={menuRole ?? 'group'}
          tabIndex={-1}
          aria-label={name}
          popover="manual"
          onKeyDown={this.handleMenuKeyDown}
          onClick={this.handleDestination}
        >
          {levels.map((level, index) =>
            level.slot ? (
              <slot key={level.slot} name={level.slot} />
            ) : level.href !== null ? (
              <a
                key={index}
                part="menu-item"
                {...(itemRole ? { role: itemRole } : {})}
                href={level.href}
                tabIndex={-1}
              >
                <span>{level.label}</span>
              </a>
            ) : (
              <span
                key={index}
                part="menu-item"
                {...(itemRole ? { role: itemRole, 'aria-disabled': 'true', tabIndex: -1 } : {})}
              >
                <span>{level.label}</span>
              </span>
            ),
          )}
        </div>
      </li>
    );
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: BreadcrumbText): string {
    this.localized ??= localizer(this.host, 'ki-breadcrumb');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-breadcrumb');
    const range = getCollapsedRange(this.levels.length, this.maxItems);
    const levels = this.levels.map((level, index) => this.renderLevel(level, index));
    if (range) {
      levels.splice(
        range.start,
        range.end - range.start,
        this.renderOverflow(selectBreadcrumbOverflow(this.levels, range)),
      );
    }
    return [
      <nav
        key="trail"
        part="navigation"
        aria-label={resolveLabel(
          this.t('label'),
          localizer(this.host, 'ki-breadcrumb')('label', DEFAULT_LABEL),
        )}
      >
        <ol part="list">{levels}</ol>
      </nav>,
      <div key="levels" hidden>
        <slot />
      </div>,
    ];
  }
}
