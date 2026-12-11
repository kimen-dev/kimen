import '../../../icons/plus.js';
import '../../../icons/x.js';

import {
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Host,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { anchorChild } from '../../utils/anchor-child';
import { resolveOverlayPosition } from '../../utils/anchored-overlay-position';
import { isServer } from '../../utils/is-server';
import {
  consumeRepeatedEnter,
  getVerticalKeyboardIntent,
  isNavigationIntent,
} from '../../utils/keyboard-intent';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { menuNavigationIndex } from '../ki-menu/ki-menu.keyboard';
import type { KiFabPosition, KiFabVariant } from '../ki-fab/ki-fab';
import type { KiFabMenuItem } from '../ki-fab-menu-item/ki-fab-menu-item';
import {
  FAB_MENU_MAX_ACTIONS,
  FAB_MENU_MIN_ACTIONS,
  fabMenuActionValue,
} from './ki-fab-menu.actions';

type Action = HTMLElement & Pick<KiFabMenuItem, 'value'>;
const itemTag = ['ki', 'fab', 'menu', 'item'].join('-');
const menuId = 'fab-menu';

export interface KiFabMenuSelectDetail {
  value: string;
}

/**
 * An icon FAB that opens two to six related actions above its trigger.
 *
 * @whenToUse group related creation or screen actions behind one floating button.
 * @whenNotToUse for a single primary action, long lists, or site navigation.
 * @slot - Two to six direct ki-fab-menu-item children, in top-to-bottom order.
 * @part trigger - The native floating button that opens and closes the menu.
 * @part menu - The named action list above the trigger.
 * @part scrim - The optional pointer-dismissible overlay behind the menu.
 */
// The native trigger and its controlled menu share a shadow root for the ARIA ID reference.
@Component({
  tag: 'ki-fab-menu',
  styleUrls: ['ki-fab-menu.css', '../ki-fab/ki-fab.surface.css'],
  shadow: true,
})
export class KiFabMenu {
  @Element() private readonly host!: HTMLElement;

  /** Accessible name of the closed trigger and of the menu. */
  @Prop() label!: string;

  /** Registered Lucide glyph for the closed trigger. The plus glyph ships with the component. */
  @Prop() iconName = 'plus';

  /** Localized accessible name of the trigger when it becomes the close control. */
  @Prop() closeLabel = 'Close menu';

  /** Whether the action stack is open. Reflected when the user opens or dismisses it. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Closed FAB surface. The open trigger always uses primary. */
  @Prop({ reflect: true }) variant: KiFabVariant = 'secondary';

  /** Static anchors to the host. Fixed anchors to the viewport's block-end inline-end corner. */
  @Prop({ reflect: true }) position: KiFabPosition = 'static';

  /** Dim the viewport and dismiss on a scrim click. Use the boolean property or scrim="false" to opt out. */
  @Prop() scrim = true;

  /** Emitted when the action stack opens. */
  @Event({ eventName: 'ki-open', cancelable: false }) opened!: EventEmitter<void>;

  /** Emitted when the action stack closes. */
  @Event({ eventName: 'ki-close', cancelable: false }) closed!: EventEmitter<void>;

  /** Emits the selected item's value or its trimmed label. Native links retain their destination. */
  @Event({ eventName: 'ki-select', cancelable: false })
  selected!: EventEmitter<KiFabMenuSelectDetail>;

  @State() private hasActions = false;

  private trigger: HTMLButtonElement | undefined;
  private panel: HTMLDivElement | undefined;
  private observer?: MutationObserver;
  private resize?: ResizeObserver;
  private loaded = false;
  private expanded = false;
  private openEventPending = false;
  private pendingFocus:
    | {
        intent: 'first' | 'last' | 'next' | 'previous';
        current: number;
        onPanel: boolean;
      }
    | undefined;
  private focusFrame: number | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.syncItems();
    this.observer = new MutationObserver(this.syncItems);
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'slot'],
    });
    if (this.expanded) {
      this.watchPosition();
      if (this.pendingFocus) this.applyItemFocus();
    }
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.cancelItemFocus();
    if (this.pendingFocus?.onPanel) this.pendingFocus = undefined;
    this.observer?.disconnect();
    this.unwatchPosition();
  }

  componentDidLoad(): void {
    this.loaded = true;
  }

  componentDidRender(): void {
    if (isServer) return;
    const expanded = this.open && this.hasActions;
    if (expanded === this.expanded) return;
    this.expanded = expanded;
    if (expanded) {
      this.watchPosition();
      this.openEventPending = this.loaded;
      if (this.pendingFocus) this.applyItemFocus();
      else this.emitOpened();
    } else {
      this.unwatchPosition();
      if (this.loaded) this.closed.emit();
    }
  }

  private emitOpened(): void {
    if (!this.openEventPending) return;
    this.openEventPending = false;
    this.opened.emit();
  }

  @Watch('open')
  protected onOpenChange(open: boolean): void {
    if (open) {
      if (!this.hasActions) this.open = false;
      else if (this.loaded) this.pendingFocus ??= { intent: 'first', current: -1, onPanel: false };
    } else {
      this.openEventPending = false;
      this.pendingFocus = undefined;
      this.cancelItemFocus();
      if (this.panel?.matches(':focus-within')) this.trigger?.focus({ preventScroll: true });
    }
  }

  private readonly syncItems = (): void => {
    this.hasActions = this.items().length >= FAB_MENU_MIN_ACTIONS;
    if (!this.hasActions && this.open) this.open = false;
  };

  private items(): Action[] {
    return [...this.host.children]
      .filter(
        (child): child is Action =>
          child.localName === itemTag &&
          !child.hasAttribute('hidden') &&
          !child.getAttribute('slot'),
      )
      .slice(0, FAB_MENU_MAX_ACTIONS);
  }

  private watchPosition(): void {
    if (!this.panel || !this.trigger) return;
    this.positionMenu();
    this.resize = new ResizeObserver(this.positionMenu);
    this.resize.observe(this.panel);
    this.resize.observe(this.trigger);
    this.host.ownerDocument.defaultView?.addEventListener('resize', this.positionMenu);
  }

  private unwatchPosition(): void {
    this.resize?.disconnect();
    this.host.ownerDocument.defaultView?.removeEventListener('resize', this.positionMenu);
  }

  private readonly positionMenu = (): void => {
    const { panel, trigger } = this;
    const view = this.host.ownerDocument.defaultView;
    if (!panel || !trigger || !view || !this.expanded) return;

    const dir = view.getComputedStyle(trigger).direction === 'rtl' ? 'rtl' : 'ltr';
    const popupRect = panel.getBoundingClientRect();
    const triggerRect = trigger.getBoundingClientRect();
    const { documentElement } = view.document;
    // The panel stays above the trigger. Only its inline position can shift at a viewport edge.
    const { crossAxisShift } = resolveOverlayPosition({
      placement: 'top-end',
      dir,
      triggerRect,
      popupRect,
      viewport: { width: documentElement.clientWidth, height: documentElement.clientHeight },
    });
    panel.style.setProperty(
      '--_fab-menu-shift',
      `${String(dir === 'rtl' ? -crossAxisShift : crossAxisShift)}px`,
    );
  };

  private cancelItemFocus(): void {
    if (this.focusFrame === undefined) return;
    cancelAnimationFrame(this.focusFrame);
    this.focusFrame = undefined;
  }

  private scheduleItemFocus(): void {
    if (this.pendingFocus && this.focusFrame === undefined) {
      this.focusFrame = requestAnimationFrame(this.applyItemFocus);
    }
  }

  private readonly applyItemFocus = (): void => {
    this.focusFrame = undefined;
    const { panel, pendingFocus } = this;
    if (!this.open || !this.host.isConnected || !pendingFocus || !panel) return;
    if (pendingFocus.onPanel && !panel.matches(':focus')) {
      this.pendingFocus = undefined;
      return;
    }
    if (!panel.checkVisibility({ visibilityProperty: true })) {
      this.scheduleItemFocus();
      return;
    }

    const items = this.items();
    const item =
      items[menuNavigationIndex(pendingFocus.intent, pendingFocus.current, items.length)];
    const control =
      item &&
      (anchorChild(item) ?? item.shadowRoot?.querySelector<HTMLElement>('[part="control"]'));
    const target = control?.checkVisibility({ visibilityProperty: true }) ? control : panel;
    if (!pendingFocus.onPanel || target !== panel) {
      pendingFocus.onPanel ||= target === panel;
      target.focus();
      if (this.pendingFocus !== pendingFocus) return;
      if (!target.matches(':focus')) {
        pendingFocus.onPanel = panel.matches(':focus');
        this.scheduleItemFocus();
        return;
      }
      if (target !== panel) this.pendingFocus = undefined;
    }
    this.emitOpened();
    this.scheduleItemFocus();
  };

  private readonly onPanelBlur = (): void => {
    if (!this.pendingFocus?.onPanel) return;
    this.pendingFocus = undefined;
    this.cancelItemFocus();
  };

  private focusItem(intent: 'first' | 'last' | 'next' | 'previous', current = -1): void {
    this.cancelItemFocus();
    this.pendingFocus = { intent, current, onPanel: false };
    this.applyItemFocus();
  }

  private dismiss(restoreFocus: boolean): void {
    if (restoreFocus) this.trigger?.focus({ preventScroll: true });
    this.open = false;
  }

  private readonly onTriggerClick = (): void => {
    if (this.open) this.dismiss(true);
    else if (this.hasActions) {
      this.pendingFocus = { intent: 'first', current: -1, onPanel: false };
      this.open = true;
    }
  };

  private readonly onTriggerKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    startKeyboardPress(event);
    const intent = getVerticalKeyboardIntent(event.key);
    if (intent === 'next' || intent === 'previous') {
      event.preventDefault();
      if (event.repeat || !this.hasActions) return;
      const edge = intent === 'next' ? 'first' : 'last';
      if (this.expanded) this.focusItem(edge);
      else {
        this.pendingFocus = { intent: edge, current: -1, onPanel: false };
        this.open = true;
      }
    } else if (this.open && intent === 'close') {
      event.preventDefault();
      event.stopPropagation();
      this.dismiss(true);
    } else if (this.open && event.key === 'Tab') {
      this.dismiss(false);
    }
  };

  private readonly onMenuKeyDown = (event: KeyboardEvent): void => {
    if (!this.open || event.defaultPrevented || event.isComposing || consumeRepeatedEnter(event))
      return;
    const intent = getVerticalKeyboardIntent(event.key);
    if (intent === 'close') {
      event.preventDefault();
      event.stopPropagation();
      this.dismiss(true);
    } else if (event.key === 'Tab') {
      // Continue native sequential navigation from the trigger.
      this.dismiss(true);
    } else if (isNavigationIntent(intent)) {
      event.preventDefault();
      const path = event.composedPath();
      this.focusItem(
        intent,
        this.items().findIndex((item) => path.includes(item)),
      );
    }
  };

  private readonly onMenuClick = (event: MouseEvent): void => {
    if (!this.open || event.defaultPrevented) return;
    const path = event.composedPath();
    const item = this.items().find((candidate) => path.includes(candidate));
    if (!item) return;

    const value = fabMenuActionValue(item.value, item.textContent);
    this.dismiss(true);
    this.selected.emit({ value });
  };

  private readonly onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (
      this.open &&
      next instanceof Node &&
      !this.host.contains(next) &&
      !this.host.shadowRoot?.contains(next)
    ) {
      this.dismiss(false);
    }
  };

  private readonly onScrimClick = (): void => {
    this.dismiss(true);
  };

  render() {
    const text = localizer(this.host, 'ki-fab-menu');
    const open = this.open && this.hasActions;
    return (
      <Host onFocusout={this.onFocusOut}>
        {open && this.scrim && (
          <div
            part="scrim"
            aria-hidden="true"
            onPointerDown={(event) => {
              event.preventDefault();
            }}
            onClick={this.onScrimClick}
          />
        )}
        <button
          class="fab-control"
          part="trigger"
          type="button"
          tabIndex={0}
          disabled={!this.hasActions}
          aria-label={open ? text('closeLabel', this.closeLabel) : this.label}
          aria-haspopup={open ? undefined : 'menu'}
          aria-expanded={open ? 'true' : 'false'}
          aria-controls={open ? menuId : undefined}
          data-variant={open ? 'primary' : this.variant}
          onClick={this.onTriggerClick}
          onKeyDown={this.onTriggerKeyDown}
          onKeyUp={releaseKeyboardPress}
          onBlur={endKeyboardPress}
          ref={(trigger) => {
            this.trigger = trigger;
          }}
        >
          <ki-icon name={open ? 'x' : this.iconName} aria-hidden="true" />
        </button>
        <div
          part="menu"
          id={menuId}
          role="menu"
          aria-label={this.label}
          hidden={!open}
          tabIndex={-1}
          onKeyDown={this.onMenuKeyDown}
          onBlur={this.onPanelBlur}
          onClick={this.onMenuClick}
          ref={(panel) => {
            this.panel = panel;
          }}
        >
          <slot />
        </div>
      </Host>
    );
  }
}
