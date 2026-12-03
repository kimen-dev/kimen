import '../../../icons/chevrons-up-down.js';
import '../../../icons/log-out.js';
import '../../../icons/monitor.js';
import '../../../icons/moon.js';
import '../../../icons/sun.js';
import { Component, Element, Event, type EventEmitter, h, Prop, Watch } from '@stencil/core';
import { AnchoredOverlay } from '../../utils/anchored-overlay';
import { anchoredOverlayPosition } from '../../utils/anchored-overlay-layout';
import { getVerticalKeyboardIntent, isNavigationIntent } from '../../utils/keyboard-intent';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { rovingFocusIndex } from '../../utils/roving-focus';
import { extendTypeahead, typeaheadIndex } from '../../utils/typeahead';
import { menuItemLabel } from '../ki-menu/ki-menu.keyboard';

export type KiUserMenuTheme = 'light' | 'dark' | 'system';

export interface KiUserMenuSelectDetail {
  /** Menu item value, workspace, a scheme choice, or sign-out. */
  value: string;
}

const menuItemTag = ['ki', 'menu', 'item'].join('-');
const themes = [
  { value: 'light', icon: 'sun' },
  { value: 'dark', icon: 'moon' },
  { value: 'system', icon: 'monitor' },
] as const;

/**
 * An avatar-triggered menu for account actions and appearance preferences.
 *
 * @whenToUse Offer a signed-in identity, workspace, scheme choices, and account actions.
 * @whenNotToUse Object actions or a full settings page.
 * @slot - Direct plain ki-menu-item actions (type omitted or item) placed before Sign out.
 * @part trigger - Avatar button.
 * @part panel - Anchored account menu surface.
 * @part identity - Name and email header.
 * @part menu - Keyboard-operated menu.
 * @part theme - Labelled group of exclusive appearance choices.
 * @part workspace - Workspace switcher action.
 * @part sign-out - Final account action.
 * @catalogAction ki-select
 */
@Component({ tag: 'ki-user-menu', styleUrl: 'ki-user-menu.css', shadow: true })
export class KiUserMenu {
  @Element() private host!: HTMLElement;

  /**
   * Account name displayed in the identity header.
   * @catalogRequired
   */
  @Prop() name = '';

  /** Account email displayed below the name. */
  @Prop() email = '';

  /** Image URL, relative image path, or initials for trusted application data. */
  @Prop({ attribute: null }) avatar: string & {} = '';

  /**
   * Avatar image URL. Takes precedence over the convenience avatar property.
   * @format url
   */
  @Prop() avatarSrc?: string;

  /** Avatar initials. Defaults to the first two initials of the name. */
  @Prop() avatarInitials?: string;

  /** Workspace name. Omit to hide the workspace switcher action. */
  @Prop() workspace = '';

  /** Current appearance choice. Omit to hide the theme controls. */
  @Prop({ mutable: true, reflect: true }) theme?: KiUserMenuTheme;

  /** Whether the anchored account menu is open. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Accessible name of the popup. */
  @Prop() menuLabel = 'Account';

  /** Accessible trigger label. The component replaces {name} and includes any avatar initials. */
  @Prop() triggerLabel = 'Account: {name}';

  /** Visible and accessible label for the appearance choice group. */
  @Prop() themeLabel = 'Theme';

  /** Accessible label of the light scheme action. */
  @Prop() lightLabel = 'Light';

  /** Accessible label of the dark scheme action. */
  @Prop() darkLabel = 'Dark';

  /** Accessible label of the system scheme action. */
  @Prop() systemLabel = 'System';

  /** Visible label of the final account action. */
  @Prop() signOutLabel = 'Sign out';

  /** Last selected action value. Writing it does not activate an action. */
  @Prop({ mutable: true }) value = '';

  /** Reports the selected account action. The application performs it. */
  @Event({ eventName: 'ki-select', composed: true, bubbles: true, cancelable: false })
  selection!: EventEmitter<KiUserMenuSelectDetail>;

  private trigger: HTMLButtonElement | undefined;
  private panel: HTMLElement | undefined;
  private menu: HTMLElement | undefined;
  private actions: HTMLSlotElement | undefined;
  private loaded = false;
  private openingEdge: 'first' | 'last' | undefined;
  private focusFrame: number | undefined;
  private typed = '';
  private lastTypedAt = 0;
  private overlay = new AnchoredOverlay();
  private overlayOptions = {
    position: anchoredOverlayPosition({
      placement: 'bottom-end',
      offset: (popup) => Number.parseFloat(getComputedStyle(popup).scrollMarginBlock) || 0,
    }),
    outsidePointer: true as const,
    escape: true,
    onDismiss: (reason: string) => {
      if (reason === 'escape') this.overlay.hide(true);
      this.open = false;
    },
  };

  connectedCallback(): void {
    this.syncOverlay();
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.syncOverlay();
  }

  disconnectedCallback(): void {
    this.cancelEntryFocus();
    this.overlay.hide();
  }

  @Watch('open')
  protected syncOpen(): void {
    if (this.open && this.loaded) this.openingEdge ??= 'first';
    if (!this.open) {
      this.openingEdge = undefined;
      this.cancelEntryFocus();
    }
    this.syncOverlay();
  }

  private syncOverlay(): void {
    const { panel, trigger } = this;
    if (!panel || !trigger || !this.host.isConnected) return;
    if (this.open) {
      if (!panel.matches(':popover-open')) this.overlay.show(panel, trigger, this.overlayOptions);
      this.scheduleEntryFocus();
    } else {
      this.overlay.hide();
      this.typed = '';
    }
  }

  private items(): HTMLElement[] {
    const builtIn = Array.from(
      this.menu?.querySelectorAll<HTMLElement>('[data-account-item]') ?? [],
    );
    const last = builtIn.pop();
    const slotted = (this.actions?.assignedElements({ flatten: true }) ?? []).filter(
      (child): child is HTMLKiMenuItemElement =>
        child.localName === menuItemTag &&
        !child.hasAttribute('hidden') &&
        (!child.hasAttribute('type') || child.getAttribute('type') === 'item'),
    );
    return last ? [...builtIn, ...slotted, last] : [];
  }

  private itemControl(item?: HTMLElement): HTMLElement | undefined {
    return item?.localName === menuItemTag
      ? (item.shadowRoot?.querySelector('button') ?? undefined)
      : item;
  }

  private cancelEntryFocus(): void {
    if (this.focusFrame === undefined) return;
    cancelAnimationFrame(this.focusFrame);
    this.focusFrame = undefined;
  }

  private scheduleEntryFocus(): void {
    if (this.openingEdge && this.host.isConnected && this.focusFrame === undefined) {
      this.focusFrame = requestAnimationFrame(this.applyEntryFocus);
    }
  }

  private readonly applyEntryFocus = (): void => {
    this.focusFrame = undefined;
    const { openingEdge, panel, trigger } = this;
    if (!openingEdge || !this.open || !this.host.isConnected) return;
    const items = this.items();
    const item = openingEdge === 'first' ? items[0] : items.at(-1);
    const target = item ? this.itemControl(item) : this.menu;
    if (
      !trigger?.isConnected ||
      !trigger.getClientRects().length ||
      !panel?.matches(':popover-open') ||
      !target?.getClientRects().length
    ) {
      this.scheduleEntryFocus();
      return;
    }
    this.openingEdge = undefined;
    target.focus();
  };

  private openAt(edge: 'first' | 'last'): void {
    this.openingEdge = edge;
    this.open = true;
    this.syncOverlay();
  }

  private closeWithFocus(): void {
    this.overlay.hide(true);
    this.open = false;
  }

  private onTriggerKeyDown = (event: KeyboardEvent): void => {
    startKeyboardPress(event);
    const intent = getVerticalKeyboardIntent(event.key);
    if (event.isComposing || (intent !== 'next' && intent !== 'previous')) return;
    event.preventDefault();
    this.openAt(intent === 'previous' ? 'last' : 'first');
  };

  private onMenuKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    const intent = getVerticalKeyboardIntent(event.key);
    if (event.key === 'Tab') {
      this.closeWithFocus();
      return;
    }
    const items = this.items();
    const path = event.composedPath();
    const from = items.findIndex((item) => path.includes(item));
    if (isNavigationIntent(intent)) {
      event.preventDefault();
      this.typed = '';
      const next = rovingFocusIndex(items, from, intent, { wrap: true });
      if (next !== null) this.itemControl(items[next])?.focus();
    } else if (
      event.key.length === 1 &&
      event.key !== ' ' &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      this.typed = extendTypeahead(this.typed, event.key, event.timeStamp - this.lastTypedAt);
      this.lastTypedAt = event.timeStamp;
      const labels = items.map((item) => ({
        label: item.getAttribute('aria-label') ?? menuItemLabel(item),
      }));
      this.itemControl(items[typeaheadIndex(labels, this.typed, from)])?.focus();
    }
  };

  private onMenuClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    const item = this.items().find((candidate) => path.includes(candidate));
    if (!item || event.defaultPrevented) return;
    const theme = item.dataset.theme as KiUserMenuTheme | undefined;
    if (theme) {
      if (theme !== this.theme) {
        this.theme = theme;
        this.report(theme);
      }
      return;
    }
    const value =
      item.localName === menuItemTag
        ? (item as HTMLKiMenuItemElement).value
        : item.dataset.accountItem;
    this.closeWithFocus();
    if (value) this.report(value);
  };

  private report(value: string): void {
    this.value = value;
    this.selection.emit({ value });
  }

  render() {
    const avatar = this.avatar.trim();
    const isImage = /^(?:https?:\/\/|[./])|\/|\.(?:png|jpe?g|gif|webp|svg)(?:[?#]|$)/iu.test(
      avatar,
    );
    const src = this.avatarSrc ?? (isImage ? avatar : undefined);
    const initials =
      this.avatarInitials ??
      (avatar && !isImage
        ? avatar
        : this.name
            .trim()
            .split(/\s+/u)
            .slice(0, 2)
            .map((part) => part.charAt(0))
            .join(''));
    const labels = { light: this.lightLabel, dark: this.darkLabel, system: this.systemLabel };
    const triggerLabel = this.name
      ? this.triggerLabel.replace('{name}', () => this.name)
      : this.menuLabel;
    return (
      <div>
        <div class="avatar-trigger">
          <button
            type="button"
            part="trigger"
            tabIndex={0}
            aria-label={initials ? `${triggerLabel}, ${initials}` : triggerLabel}
            aria-haspopup="menu"
            aria-expanded={String(this.open)}
            aria-controls="account-menu"
            ref={(element) => {
              this.trigger = element;
            }}
            onClick={() => {
              if (this.open) this.open = false;
              else this.openAt('first');
            }}
            onKeyDown={this.onTriggerKeyDown}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
          />
          <ki-avatar size="sm" {...(src ? { src } : {})} initials={initials} aria-hidden="true" />
        </div>
        <div
          part="panel"
          popover="manual"
          ref={(element) => {
            this.panel = element;
          }}
        >
          <div part="identity">
            <ki-avatar size="md" {...(src ? { src } : {})} initials={initials} aria-hidden="true" />
            <div class="identity-text">
              <strong>{this.name}</strong>
              {this.email && <span class="email">{this.email}</span>}
            </div>
          </div>
          <div
            part="menu"
            id="account-menu"
            role="menu"
            aria-label={this.menuLabel}
            tabIndex={-1}
            ref={(element) => {
              this.menu = element;
            }}
            onKeyDown={this.onMenuKeyDown}
            onClick={this.onMenuClick}
          >
            {this.workspace && (
              <ki-menu-item part="workspace" data-account-item="" value="workspace">
                <ki-avatar
                  slot="start"
                  size="sm"
                  initials={this.workspace.trim().charAt(0)}
                  aria-hidden="true"
                />
                {this.workspace}
                <ki-icon
                  class="workspace-icon"
                  name="chevrons-up-down"
                  aria-hidden="true"
                  size="sm"
                />
              </ki-menu-item>
            )}
            {this.theme && (
              <div part="theme" role="group" aria-label={this.themeLabel}>
                <span aria-hidden="true">{this.themeLabel}</span>
                {themes.map(({ value, icon }) => (
                  <button
                    key={value}
                    type="button"
                    role="menuitemradio"
                    tabIndex={-1}
                    aria-label={labels[value]}
                    aria-checked={String(this.theme === value)}
                    data-account-item=""
                    data-theme={value}
                    onKeyDown={startKeyboardPress}
                    onKeyUp={releaseKeyboardPress}
                    onBlur={endKeyboardPress}
                  >
                    <ki-icon name={icon} aria-hidden="true" size="sm" />
                  </button>
                ))}
              </div>
            )}
            <slot
              ref={(element) => {
                this.actions = element;
              }}
            />
            <ki-menu-item part="sign-out" data-account-item="" value="sign-out">
              <ki-icon slot="start" name="log-out" />
              {this.signOutLabel}
            </ki-menu-item>
          </div>
        </div>
      </div>
    );
  }
}
