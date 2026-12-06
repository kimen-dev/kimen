import { Component, Element, Event, type EventEmitter, h, Prop, State } from '@stencil/core';

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import { anchorChild, observeAnchorChildren } from '../../utils/anchor-child';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import type { KiFabVariant } from '../ki-fab/ki-fab';
import type { KiFabMenuSelectDetail } from '../ki-fab-menu/ki-fab-menu';
import { fabMenuActionValue } from '../ki-fab-menu/ki-fab-menu.actions';

/**
 * A labeled command or native link within a floating action menu.
 *
 * @whenToUse as a direct child of ki-fab-menu, with a short, visible action label.
 * @whenNotToUse for a standalone action, a form control, or a container of interactive content.
 * For static pages, search engines and agents, put a direct `<a href="/events/new">New event</a>`
 * in the label slot. It is a native link before registration. Inside the
 * registered menu it receives menuitem semantics and arrow-key focus.
 * @slot - The visible action label or a direct native anchor.
 * @part control - The native action button or link.
 * @part icon - The decorative glyph next to the label.
 */
@Component({ tag: 'ki-fab-menu-item', styleUrl: 'ki-fab-menu-item.css', shadow: true })
export class KiFabMenuItem {
  @Element() private readonly host!: HTMLElement;

  /** Registered Lucide glyph. Import the desired icon before rendering. */
  @Prop() iconName?: string;

  /**
   * A nonempty destination renders a native link after registration. A
   * direct author anchor takes precedence and keeps its own attributes.
   * @format url
   */
  @Prop() href?: string;

  /** Stable selection identifier. When omitted, the menu reports the trimmed visible label. */
  @Prop() value?: string;

  /** Color variant of this action. The default uses the theme's menu action palette. */
  @Prop({ reflect: true }) variant: KiFabVariant = 'secondary';

  /** Local command selection for a direct action binding. Links use native navigation. */
  @Event({ eventName: 'ki-select', bubbles: false, composed: false, cancelable: false })
  selected!: EventEmitter<KiFabMenuSelectDetail>;

  @State() private anchor: HTMLAnchorElement | undefined;

  private observer?: MutationObserver;
  private restoreAnchor: (() => void) | undefined;

  connectedCallback(): void {
    this.observer = observeAnchorChildren(this.host, this.syncAnchor);
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.restoreAnchor?.();
    this.anchor = undefined;
  }

  private readonly syncAnchor = (): void => {
    const anchor = anchorChild(this.host);
    if (anchor === this.anchor) return;
    this.restoreAnchor?.();
    this.anchor = anchor;
    if (!anchor) return;

    const attributes = { role: 'menuitem', tabindex: '-1' };
    const previous = Object.entries(attributes).map(([name, value]) => {
      const original = anchor.getAttribute(name);
      anchor.setAttribute(name, value);
      return { name, original, value };
    });
    anchor.addEventListener('keydown', this.onLinkKeyDown);
    this.restoreAnchor = () => {
      anchor.removeEventListener('keydown', this.onLinkKeyDown);
      for (const { name, original, value } of previous) {
        if (anchor.getAttribute(name) !== value) continue;
        if (original === null) anchor.removeAttribute(name);
        else anchor.setAttribute(name, original);
      }
      this.restoreAnchor = undefined;
    };
  };

  private readonly onCommandClick = (event: MouseEvent): void => {
    if (!event.defaultPrevented) {
      this.selected.emit({ value: fabMenuActionValue(this.value, this.host.textContent) });
    }
  };

  private readonly onLinkKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing || consumeRepeatedEnter(event)) return;
    if (event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat && event.currentTarget instanceof HTMLAnchorElement) {
      event.currentTarget.click();
    }
  };

  render() {
    const href = this.href?.trim();
    const attributes = { part: 'control', role: 'menuitem', tabIndex: -1 };
    const icon = this.iconName && (
      <ki-icon key="icon" part="icon" name={this.iconName} aria-hidden="true" />
    );
    if (this.anchor) {
      return (
        <div class={{ authored: true, 'has-icon': Boolean(this.iconName) }}>
          {icon}
          <slot />
        </div>
      );
    }
    const content = [
      icon,
      <span key="label" class="label">
        <slot />
      </span>,
    ];
    return href ? (
      <a {...attributes} href={href} onKeyDown={this.onLinkKeyDown}>
        {content}
      </a>
    ) : (
      <button
        {...attributes}
        type="button"
        onClick={this.onCommandClick}
        onKeyDown={startKeyboardPress}
        onKeyUp={releaseKeyboardPress}
        onBlur={endKeyboardPress}
      >
        {content}
      </button>
    );
  }
}
