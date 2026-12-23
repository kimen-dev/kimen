import { Component, Element, Event, type EventEmitter, h, Listen, Prop } from '@stencil/core';
import { isServer } from '../../utils/is-server';
import { localizer, watchLocale } from '../../utils/locale';
import { shortcutText } from '../ki-kbd/shortcut';

export type KiMenuItemType = 'item' | 'checkbox' | 'radio';
export type KiMenuItemTone = 'neutral' | 'danger';

/**
 * A pointer and keyboard action within a ki-menu.
 *
 * @whenToUse a command, independent checkbox action, or exclusive radio action in a menu.
 * @whenNotToUse standalone controls, navigational links, or form options.
 * @slot - The action's visible label.
 * @slot start - One decorative icon or avatar before the label.
 * @part item - The focusable action row.
 * @part shortcut - The display-only shortcut hint.
 * @part check - The indicator of a checked action.
 */
@Component({ tag: 'ki-menu-item', styleUrl: 'ki-menu-item.css', shadow: true })
export class KiMenuItem {
  @Element() private readonly host!: HTMLElement;
  private unwatchLocale: (() => void) | undefined;

  /** Action identifier reported by the parent menu. */
  @Prop() value = '';

  /** Action role. A checkbox stays open. A radio selects one action within its group. */
  @Prop({ reflect: true }) type: KiMenuItemType = 'item';

  /** Checked state for checkbox and radio actions. */
  @Prop({ mutable: true, reflect: true }) checked = false;

  /** Disabled actions remain discoverable via menu navigation. */
  @Prop({ reflect: true }) disabled = false;

  /** Apply the danger tone to a destructive action. */
  @Prop({ reflect: true }) tone: KiMenuItemTone = 'neutral';

  /**
   * Display-only keyboard shortcut, such as `Mod+,`. It prints as ki-kbd does:
   * Command on Apple platforms and Control elsewhere. Applications own
   * shortcut registration.
   */
  @Prop() shortcut = '';

  /**
   * Reports the action this item represents when someone chooses it by
   * pointer or keyboard. Disabled items stay silent. It fires on the item
   * itself, before `ki-select` on the parent. It bubbles and is composed, so
   * declarative tools can bind each item.
   */
  @Event({ eventName: 'ki-activate', bubbles: true, composed: true, cancelable: false })
  private readonly kiActivate!: EventEmitter<{ value: string }>;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  private printedShortcut(): string {
    const apple = !isServer && /Mac|iPhone|iPad|iPod/u.test(navigator.platform);
    const text = localizer(this.host, 'ki-kbd');
    return shortcutText(this.shortcut, apple, text);
  }

  @Listen('click', { capture: true })
  blockDisabledActivation(event: MouseEvent): void {
    if (this.disabled) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  @Listen('click')
  announceActivation(event: MouseEvent): void {
    if (this.disabled || event.defaultPrevented) return;
    this.kiActivate.emit({ value: this.value });
  }

  render() {
    const role =
      this.type === 'checkbox'
        ? 'menuitemcheckbox'
        : this.type === 'radio'
          ? 'menuitemradio'
          : 'menuitem';
    const checkable = role !== 'menuitem';

    return (
      <button
        type="button"
        role={role}
        part="item"
        tabIndex={-1}
        disabled={isServer && this.disabled}
        aria-disabled={this.disabled ? 'true' : undefined}
        aria-checked={checkable ? String(this.checked) : undefined}
      >
        <span class="start" aria-hidden="true">
          <slot name="start" />
        </span>
        <span class="label">
          <slot />
        </span>
        {this.shortcut && (
          <span part="shortcut" aria-hidden="true" dir="ltr">
            {this.printedShortcut()}
          </span>
        )}
        {checkable && (
          <svg
            part="check"
            aria-hidden="true"
            class={{ checked: this.checked }}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="m20 6-11 11-5-5" />
          </svg>
        )}
      </button>
    );
  }
}
