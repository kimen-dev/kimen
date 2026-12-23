import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { localizer, watchLocale } from '../../utils/locale';
import { isServer } from '../../utils/is-server';
import '../../../icons/panel-left.js';
import { Component, Element, Event, Prop, forceUpdate, h } from '@stencil/core';

interface EventEmitter<T> {
  emit(detail: T): CustomEvent<T>;
}

const IN_DRAWER = 'data-ki-drawer';

/**
 * Side navigation with an expanded panel and an optional icon rail.
 *
 * @whenToUse navigate more than five top-level destinations or organize
 * application destinations in named groups.
 * @whenNotToUse for a few destinations, use top navigation. For mobile
 * navigation, use a mobile navigation pattern or a drawer.
 * @slot - Navigation routes and groups, in reading order.
 * @slot brand - Presentational brand content for the expanded panel.
 * @slot footer - Account trigger or other app-owned content available in both modes.
 * @part nav - Navigation landmark and surface.
 * @part header - Brand and toggle layout.
 * @part brand - Expanded brand region.
 * @part toggle - Native expand and collapse button.
 * @part list - List of top-level items and groups.
 * @part footer - Region at the foot of the sidebar.
 */
@Component({
  tag: 'ki-sidebar',
  styleUrl: 'ki-sidebar.css',
  shadow: true,
})
export class KiSidebar {
  @Element() private readonly host!: HTMLElement;

  /** Accessible name for the navigation landmark. */
  @Prop() label = 'Main';

  /** Show the expand and collapse control. */
  @Prop() collapsible = false;

  /** Display the icon rail. May also be assigned by the application. */
  @Prop({ mutable: true, reflect: true }) collapsed = false;

  /** Accessible toggle name while the sidebar is expanded. */
  @Prop() collapseLabel = 'Collapse sidebar';

  /** Accessible toggle name while the sidebar is collapsed. */
  @Prop() expandLabel = 'Expand sidebar';

  /**
   * Optional local storage key scoped by the application to one profile and
   * sidebar. The saved state is restored at initialization. User toggles write
   * the preference. Use a stable key for the lifetime of the element.
   */
  @Prop({ attribute: null }) preference?: { storageKey: string };

  /** Reports the new collapsed state after a user toggle. Programmatic writes are silent. */
  @Event({ eventName: 'ki-sidebar-change', bubbles: true, composed: true, cancelable: false })
  sidebarChange!: EventEmitter<{ collapsed: boolean }>;

  private get preferenceKey(): string | undefined {
    const value = this.preference?.storageKey;
    const key = typeof value === 'string' ? value.trim() : '';
    return key ? `kimen.sidebar:${key}` : undefined;
  }

  private unwatchLocale: (() => void) | undefined;
  private drawerObserver: MutationObserver | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    // ki-app-shell marks a sidebar it shows in its mobile drawer.
    if (isServer) return;
    this.drawerObserver = new MutationObserver(() => {
      forceUpdate(this.host);
    });
    this.drawerObserver.observe(this.host, { attributeFilter: [IN_DRAWER] });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.drawerObserver?.disconnect();
    this.drawerObserver = undefined;
  }

  componentWillLoad(): void {
    const key = this.preferenceKey;
    if (!key) return;

    try {
      const preference = this.host.ownerDocument.defaultView?.localStorage.getItem(key);
      if (preference === 'true' || preference === 'false') {
        this.collapsed = preference === 'true';
      }
    } catch {
      // Storage can be disabled for the document. The current state still works.
    }
  }

  private readonly toggle = (): void => {
    this.collapsed = !this.collapsed;
    const key = this.preferenceKey;
    if (key) {
      try {
        this.host.ownerDocument.defaultView?.localStorage.setItem(key, String(this.collapsed));
      } catch {
        // A denied or full store must not interrupt navigation or suppress the event.
      }
    }
    this.sidebarChange.emit({ collapsed: this.collapsed });
  };

  render() {
    const text = localizer(this.host, 'ki-sidebar');
    // In a drawer there is no rail to collapse to: show everything, keep the state.
    const inDrawer = this.host.hasAttribute(IN_DRAWER);
    const collapsed = this.collapsed && !inDrawer;
    return (
      <nav part="nav" aria-label={text('label', this.label)}>
        <div part="header">
          <div part="brand" hidden={collapsed}>
            <slot name="brand" />
          </div>
          {this.collapsible && !inDrawer && (
            <button
              part="toggle"
              type="button"
              tabIndex={0}
              aria-label={
                collapsed
                  ? text('expandLabel', this.expandLabel)
                  : text('collapseLabel', this.collapseLabel)
              }
              aria-expanded={String(!collapsed)}
              aria-controls="sidebar-list"
              onClick={this.toggle}
              onKeyDown={startKeyboardPress}
              onKeyUp={releaseKeyboardPress}
              onBlur={endKeyboardPress}
            >
              <ki-icon name="panel-left" />
            </button>
          )}
        </div>
        <div part="list" id="sidebar-list" role="list">
          <slot />
        </div>
        <div part="footer">
          <slot name="footer" />
        </div>
      </nav>
    );
  }
}
