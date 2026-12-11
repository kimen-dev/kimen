import '../../../icons/bell.js';
import '../../../icons/bot.js';
import '../../../icons/check-check.js';
import '../../../icons/settings.js';
import {
  Build,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { AnchoredOverlay, resolveOverlayAnchor } from '../../utils/anchored-overlay';
import { anchoredOverlayPosition } from '../../utils/anchored-overlay-layout';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { shadowFocusTarget } from '../../utils/shadow-focus';

import {
  isNotificationUnread,
  reconcileNotificationReadState,
} from './ki-notification-center.read';

export type KiNotificationFilter = 'all' | 'mentions' | 'unread';

export interface KiNotificationAction {
  /** Stable action identifier. */
  id: string;
  /** Visible and accessible name of the action. */
  label: string;
}

export interface KiNotificationItem {
  /** Stable notification identifier. */
  id: string;
  /** Visible notification title. */
  title: string;
  /** Localized timestamp or relative time. */
  time?: string;
  /** Whether this item was already read. */
  read: boolean;
  /** Optional actor initials. */
  actor?: string;
  /** Registered decorative icon name for a system notification. */
  icon?: string;
  /** Supporting text. */
  body?: string;
  /** Optional group name. */
  group?: string;
  /** Whether this event belongs in Mentions. */
  mention?: boolean;
  /** Inline actions handled by the application. */
  actions?: readonly KiNotificationAction[];
}

export interface KiNotificationSelectDetail {
  /** Action value or notification identifier for a row selection. */
  value: string;
  /** Present for a row or inline action. */
  id?: string;
  /** Present when a single row or the whole feed was marked read. */
  readIds?: string[];
}

/**
 * An anchored history of notifications with an unread count and item actions.
 *
 * @whenToUse Collect mentions and recent activity for later review.
 * @whenNotToUse Transient feedback or an inline error.
 * @slot - ki-notification declarations when the items property is omitted.
 * @part trigger - Built-in bell invoker.
 * @part panel - Non-modal dialog surface.
 * @part header - Panel heading and global actions.
 * @part filters - Notification filters.
 * @part feed - Scrollable notification groups.
 * @part item - Notification row.
 * @part row-action - Opens a notification and marks it read.
 * @catalogAction ki-select
 */
@Component({ tag: 'ki-notification-center', styleUrl: 'ki-notification-center.css', shadow: true })
export class KiNotificationCenter {
  @Element() private host!: HTMLElement;

  /** Notification data. When omitted, direct ki-notification children supply the list. */
  @Prop({ attribute: null }) items?: readonly KiNotificationItem[];

  /** Active notification filter. */
  @Prop({ mutable: true, reflect: true }) filter: KiNotificationFilter = 'all';

  /** Whether the anchored panel is open. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /**
   * ID of an external trigger in the same tree. Omit for the built-in bell.
   * @format idref
   */
  @Prop() for?: string;

  /** Visible heading and accessible name of the panel. */
  @Prop() heading = 'Notifications';

  /** Unread trigger label. The component replaces {heading} and {count}. */
  @Prop() triggerLabel = '{heading}, {count} unread';

  /** Visible label for the bulk read action. */
  @Prop() markAllLabel = 'Mark all as read';

  /** Announced after marking unread notifications read. The component replaces {count}. */
  @Prop() markedLabel = 'Notifications marked as read: {count}.';

  /** Accessible name of the filter controls. */
  @Prop() filterLabel = 'Show notifications';

  /** Visible name of the all filter. */
  @Prop() allLabel = 'All';

  /** Visible name of the mentions filter. */
  @Prop() mentionsLabel = 'Mentions';

  /** Visible name of the unread filter. The component replaces {count}. */
  @Prop() unreadFilterLabel = 'Unread · {count}';

  /** Accessible name for an unread row. The component replaces {title} with the visible row text. */
  @Prop() unreadLabel = '{title}, unread';

  /** Text shown when the selected filter has no matches. */
  @Prop() emptyLabel = 'No notifications.';

  /** Name of the optional settings action. Omit to hide it. */
  @Prop() settingsLabel = '';

  /** Label of the optional action for opening the full feed. */
  @Prop() viewAllLabel = '';

  /** Last selection as JSON. It uses the same fields as the selection event. */
  @Prop({ mutable: true }) value = '';

  /** Reports row, inline, or feed actions. The application handles their effect. */
  @Event({ eventName: 'ki-select', composed: true, bubbles: true, cancelable: false })
  selection!: EventEmitter<KiNotificationSelectDetail>;

  @State() private declarations: KiNotificationItem[] = [];
  @State() private readIds = new Set<string>();
  @State() private announcement = { text: '', revision: 0 };

  private overlay = new AnchoredOverlay();
  private loaded = false;
  private focusOnOpen = false;
  private focusFrame: number | undefined;
  private panel: HTMLElement | undefined;
  private bell: HTMLElement | undefined;
  private anchor: HTMLElement | undefined;
  private externalEvents: AbortController | undefined;
  private restoreAnchor: (() => void) | undefined;
  private anchorObserver: MutationObserver | undefined;
  private itemsObserver: MutationObserver | undefined;
  private overlayOptions = {
    outsidePointer: true as const,
    escape: true,
    position: anchoredOverlayPosition({
      placement: 'bottom-end',
      offset: (popup) => Number.parseFloat(getComputedStyle(popup).scrollMarginBlock) || 0,
    }),
    onDismiss: (reason: string) => {
      if (reason === 'escape') this.overlay.hide(true);
      this.open = false;
    },
  };

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.itemsObserver = new MutationObserver(this.readDeclarations);
    this.itemsObserver.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        'value',
        'heading',
        'time',
        'group',
        'read',
        'mention',
        'actor',
        'icon-name',
        'action-label',
      ],
    });
    this.readDeclarations();
    this.connectAnchor();
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.syncOverlay();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.cancelEntryFocus();
    this.itemsObserver?.disconnect();
    this.anchorObserver?.disconnect();
    this.unbindAnchor();
    this.overlay.hide();
  }

  @Watch('for')
  protected connectAnchor(): void {
    this.anchorObserver?.disconnect();
    if (this.for && this.host.isConnected) {
      this.anchorObserver = new MutationObserver(this.bindAnchor);
      this.anchorObserver.observe(this.host.getRootNode(), {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['id'],
      });
    }
    this.bindAnchor();
  }

  @Watch('items')
  protected reconcileReadState(): void {
    this.readIds = reconcileNotificationReadState(this.items ?? this.declarations, this.readIds);
  }

  private readDeclarations = (): void => {
    this.declarations = Array.from(
      this.host.querySelectorAll<HTMLElement>(':scope > ki-notification'),
      (element) => {
        const actionLabel = element.getAttribute('action-label') ?? '';
        return {
          id: element.getAttribute('value') ?? '',
          title: element.getAttribute('heading') ?? '',
          time: element.getAttribute('time') ?? '',
          body: element.innerText.trim(),
          group: element.getAttribute('group') ?? '',
          read: element.hasAttribute('read') && element.getAttribute('read') !== 'false',
          mention: element.hasAttribute('mention') && element.getAttribute('mention') !== 'false',
          actor: element.getAttribute('actor') ?? '',
          ...(element.getAttribute('icon-name')
            ? { icon: element.getAttribute('icon-name') ?? '' }
            : {}),
          actions: actionLabel ? [{ id: 'open', label: actionLabel }] : [],
        };
      },
    );
    if (!this.items) this.reconcileReadState();
  };

  private unbindAnchor(): void {
    this.externalEvents?.abort();
    this.restoreAnchor?.();
    this.restoreAnchor = undefined;
    this.anchor = undefined;
  }

  private bindAnchor = (): void => {
    const target = this.for ? resolveOverlayAnchor(this.host, this.for) : null;
    const external = target instanceof HTMLElement && target !== this.host ? target : undefined;
    if (external !== this.anchor) {
      this.unbindAnchor();
      this.anchor = external;
      if (external) {
        this.externalEvents = new AbortController();
        const signal = this.externalEvents.signal;
        external.addEventListener('click', this.toggle, { signal });
        external.addEventListener('focusin', this.updateAnchor, { signal });
      }
    }
    this.syncOverlay();
  };

  private updateAnchor = (): void => {
    if (!this.anchor) return;
    this.restoreAnchor?.();
    const control = shadowFocusTarget(this.anchor) ?? this.anchor;
    const previousPopup = control.getAttribute('aria-haspopup');
    const previousExpanded = control.getAttribute('aria-expanded');
    control.setAttribute('aria-haspopup', 'dialog');
    control.setAttribute(
      'aria-expanded',
      String(this.open && Boolean(this.panel?.matches(':popover-open'))),
    );
    this.restoreAnchor = () => {
      if (previousPopup === null) control.removeAttribute('aria-haspopup');
      else control.setAttribute('aria-haspopup', previousPopup);
      if (previousExpanded === null) control.removeAttribute('aria-expanded');
      else control.setAttribute('aria-expanded', previousExpanded);
    };
  };

  @Watch('open')
  protected syncOpen(): void {
    this.focusOnOpen = this.open && (this.focusOnOpen || this.loaded);
    if (!this.open) this.cancelEntryFocus();
    this.syncOverlay();
  }

  private syncOverlay(): void {
    if (!Build.isBrowser) return;
    const anchor = this.for ? this.anchor : this.bell;
    if (!this.panel || !this.host.isConnected) return;
    if (!this.open || !anchor) {
      this.overlay.hide();
      this.cancelEntryFocus();
    } else if (this.overlay.show(this.panel, anchor, this.overlayOptions)) {
      this.scheduleEntryFocus();
    }
    this.updateAnchor();
  }

  private cancelEntryFocus(): void {
    if (this.focusFrame === undefined) return;
    cancelAnimationFrame(this.focusFrame);
    this.focusFrame = undefined;
  }

  private readonly onPanelFocus = (): void => {
    this.focusOnOpen = false;
    this.cancelEntryFocus();
  };

  private scheduleEntryFocus(): void {
    if (this.focusOnOpen && this.host.isConnected && this.focusFrame === undefined) {
      this.focusFrame = requestAnimationFrame(this.applyEntryFocus);
    }
  }

  private readonly applyEntryFocus = (): void => {
    this.focusFrame = undefined;
    const anchor = this.for ? this.anchor : this.bell;
    if (!this.focusOnOpen || !this.open || !this.host.isConnected || !anchor?.isConnected) return;
    const { panel } = this;
    if (
      !panel?.matches(':popover-open') ||
      !panel.getClientRects().length ||
      !anchor.getClientRects().length
    ) {
      this.scheduleEntryFocus();
      return;
    }
    this.focusOnOpen = false;
    panel.focus({ preventScroll: true });
  };

  private toggle = (event: MouseEvent): void => {
    if (
      !event.defaultPrevented &&
      !event
        .composedPath()
        .some(
          (node) =>
            node instanceof globalThis.Element &&
            node.matches('[disabled], [aria-disabled="true"]'),
        )
    ) {
      this.focusOnOpen = !this.open;
      this.open = this.focusOnOpen;
      this.syncOverlay();
    }
  };

  private openItem(item: KiNotificationItem): void {
    const unread = isNotificationUnread(item, this.readIds);
    if (unread) {
      this.readIds = new Set([...this.readIds, item.id]);
      if (this.filter === 'unread') this.panel?.focus({ preventScroll: true });
    }
    this.report({ value: item.id, id: item.id, ...(unread ? { readIds: [item.id] } : {}) });
  }

  private markAll(unread: KiNotificationItem[]): void {
    if (!unread.length) return;
    this.panel?.focus({ preventScroll: true });
    const readIds = unread.map((item) => item.id);
    this.readIds = new Set([...this.readIds, ...readIds]);
    this.announcement = {
      text: localizer(this.host, 'ki-notification-center')('markedLabel', this.markedLabel).replace(
        '{count}',
        String(readIds.length),
      ),
      revision: this.announcement.revision + 1,
    };
    this.report({ value: 'mark-all-read', readIds });
  }

  private report(detail: KiNotificationSelectDetail): void {
    this.value = JSON.stringify(detail);
    this.selection.emit(detail);
  }

  private renderItem(item: KiNotificationItem, text: ReturnType<typeof localizer>) {
    const unread = isNotificationUnread(item, this.readIds);
    const rowText = [item.actor, item.title, item.body, item.time].filter(Boolean).join(' ');
    return (
      <li key={item.id} part="item" data-unread={unread ? '' : undefined}>
        <button
          type="button"
          class="row-action"
          part="row-action"
          tabIndex={0}
          aria-label={
            unread
              ? text('unreadLabel', this.unreadLabel).replace('{title}', () => rowText)
              : undefined
          }
          onKeyDown={startKeyboardPress}
          onKeyUp={releaseKeyboardPress}
          onBlur={endKeyboardPress}
          onClick={() => {
            this.openItem(item);
          }}
        >
          {item.actor ? (
            <ki-avatar size="sm" initials={item.actor} aria-hidden="true" />
          ) : (
            <ki-feature-icon size="sm" tone="neutral" aria-hidden="true">
              <ki-icon name={item.icon ?? 'bot'} />
            </ki-feature-icon>
          )}
          <span class="row-content">
            <strong>{` ${item.title}`}</strong>
            {item.body && <span class="supporting">{` ${item.body}`}</span>}
            {item.time && <span class="timestamp">{` ${item.time}`}</span>}
          </span>
          {unread && <span class="unread-dot" aria-hidden="true" />}
        </button>
        {!!item.actions?.length && (
          <div class="item-actions">
            {item.actions.map((action) => (
              <button
                key={action.id}
                type="button"
                class="feed-action secondary"
                tabIndex={0}
                onKeyDown={startKeyboardPress}
                onKeyUp={releaseKeyboardPress}
                onBlur={endKeyboardPress}
                onClick={() => {
                  this.report({ value: action.id, id: item.id });
                }}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </li>
    );
  }

  render() {
    const text = localizer(this.host, 'ki-notification-center');
    const seen = new Set<string>();
    const source = (this.items ?? this.declarations).filter((item) => {
      if (!item.id || !item.title || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
    const unread = source.filter((item) => isNotificationUnread(item, this.readIds));
    const visible =
      this.filter === 'mentions'
        ? source.filter((item) => item.mention)
        : this.filter === 'unread'
          ? unread
          : source;
    const groups = new Map<string, KiNotificationItem[]>();
    for (const item of visible) {
      const name = item.group ?? '';
      const group = groups.get(name) ?? [];
      group.push(item);
      groups.set(name, group);
    }
    const count = String(unread.length);
    const heading = text('heading', this.heading);
    return (
      <div>
        <div hidden>
          <slot />
        </div>
        {!this.for && (
          <ki-icon-button
            part="trigger"
            variant="quaternary"
            aria-haspopup="dialog"
            label={
              unread.length > 0
                ? text('triggerLabel', this.triggerLabel)
                    .replace('{heading}', () => heading)
                    .replace('{count}', count)
                : heading
            }
            expanded={this.open}
            onClick={this.toggle}
            ref={(element) => {
              this.bell = element;
              if (Build.isBrowser && element && this.open)
                queueMicrotask(() => {
                  this.syncOverlay();
                });
            }}
          >
            <ki-icon name="bell" />
            <ki-counter slot="counter" tone="primary" value={unread.length} />
          </ki-icon-button>
        )}
        <section
          part="panel"
          {...((Build.isBrowser || !this.open) && { popover: 'manual' as const })}
          role="dialog"
          aria-labelledby="heading"
          tabIndex={-1}
          onFocusin={this.onPanelFocus}
          ref={(element) => {
            this.panel = element;
          }}
        >
          <div part="header">
            <h2 id="heading">{heading}</h2>
            <button
              type="button"
              class="feed-action"
              tabIndex={0}
              onKeyDown={startKeyboardPress}
              onKeyUp={releaseKeyboardPress}
              onBlur={endKeyboardPress}
              disabled={unread.length === 0}
              onClick={() => {
                this.markAll(unread);
              }}
            >
              <ki-icon size="sm" name="check-check" aria-hidden="true" />
              {text('markAllLabel', this.markAllLabel)}
            </button>
            {this.settingsLabel && (
              <ki-icon-button
                variant="quaternary"
                size="xs"
                label={this.settingsLabel}
                onClick={() => {
                  this.report({ value: 'settings' });
                }}
              >
                <ki-icon name="settings" />
              </ki-icon-button>
            )}
          </div>
          <ki-segmented-control
            part="filters"
            size="xs"
            fullWidth
            label={text('filterLabel', this.filterLabel)}
            value={this.filter}
            onKi-change={(event) => {
              event.stopPropagation();
              this.filter = event.detail.value as KiNotificationFilter;
            }}
          >
            <ki-segment value="all">{text('allLabel', this.allLabel)}</ki-segment>
            <ki-segment value="mentions">{text('mentionsLabel', this.mentionsLabel)}</ki-segment>
            <ki-segment value="unread">
              {text('unreadFilterLabel', this.unreadFilterLabel).replace('{count}', count)}
            </ki-segment>
          </ki-segmented-control>
          <div part="feed">
            {!visible.length && <p class="empty">{text('emptyLabel', this.emptyLabel)}</p>}
            {[...groups].map(([group, entries]) => (
              <section key={group} aria-label={group || undefined}>
                {group && <h3>{group}</h3>}
                {/* Safari preserves list semantics with list-style: none when the role is explicit. */}
                {/* eslint-disable-next-line jsx-a11y/no-redundant-roles */}
                <ul role="list">{entries.map((item) => this.renderItem(item, text))}</ul>
              </section>
            ))}
          </div>
          {this.viewAllLabel && (
            <div>
              <button
                type="button"
                class="feed-action"
                tabIndex={0}
                onKeyDown={startKeyboardPress}
                onKeyUp={releaseKeyboardPress}
                onBlur={endKeyboardPress}
                onClick={() => {
                  this.report({ value: 'view-all' });
                }}
              >
                {this.viewAllLabel}
              </button>
            </div>
          )}
          <div role="status" class="announcement">
            {this.announcement.text && (
              <span key={this.announcement.revision}>{this.announcement.text}</span>
            )}
          </div>
        </section>
      </div>
    );
  }
}
