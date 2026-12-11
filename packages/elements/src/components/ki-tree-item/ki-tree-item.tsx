import { shouldRequestTreeChildren } from './ki-tree-item.loading';
import '../../../icons/check.js';
import '../../../icons/chevron-right.js';
import '../../../icons/minus.js';
import { Build, Component, Element, Event, Listen, Prop, State, Watch, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import {
  defaultSlotAnchor,
  isNativeAnchorCurrent,
  isNativeAnchorFocusVisible,
  watchDefaultSlotAnchor,
} from '../../utils/default-slot-anchor';
import { preventMultiClickSelection } from '../../utils/prevent-multi-click-selection';
import { CHILDREN_SLOT, itemChildren, rowReady } from '../ki-tree/ki-tree.dom';

interface EventEmitter<T> {
  emit(detail: T): CustomEvent<T>;
}

/**
 * An item or expandable branch inside a ki-tree.
 *
 * For static pages, use a direct native a[href] as the default-slot row
 * label. It works before registration, owns its link attributes and receives
 * the tree's keyboard focus. The host href only applies to the generated link.
 *
 * @whenToUse label a file, category or destination in a hierarchy. Nest more
 * ki-tree-item children for a branch.
 * @whenNotToUse standalone controls, form checkboxes, or a row with other
 * interactive descendants.
 * @slot - The row label or native destination, and directly nested ki-tree-item children.
 * @slot end - A short status word or badge at the end of the row, such as draft or published.
 * Assistive technology reads it as the item's description after its name, and it
 * never joins the name or the type-ahead text. Keep it non-interactive.
 * @managedSlot children - Direct child items are projected into the branch group by ki-tree.
 * @part row - The painted and focus-highlighted item row.
 * @part disclosure - Leading hit area and direction indicator of a branch.
 * @part checkbox - Check-state indicator and hit area in multiple selection.
 * @part label - Visible row text or native destination link.
 * @part end - The container of the end slot. Hidden while the slot is empty.
 * @part group - The region containing the expanded child items.
 */
// The focusable row owns its sibling group within the same shadow root.
// The group's visible text does not belong to the row's label.
@Component({ tag: 'ki-tree-item', styleUrl: 'ki-tree-item.css', shadow: true })
export class KiTreeItem {
  @Element() private readonly host!: HTMLKiTreeItemElement;

  /** Whether a branch reveals its children. Has no visible effect on a leaf. */
  @Prop({ mutable: true, reflect: true }) expanded = false;

  /** Selected state. The tree keeps it in sync with single selection or fully checked branches. */
  @Prop({ mutable: true, reflect: true }) selected = false;

  /** Keep the row discoverable by keyboard while preventing user activation. */
  @Prop({ reflect: true }) disabled = false;

  /** Request children on the first empty expansion. Clear it to finish an empty load. */
  @Prop({ reflect: true }) lazy = false;

  /** Native destination of the row. Prefer selection="none" for navigation trees.
   * @format url
   */
  @Prop() href?: string;

  /** Optional decorative icon. Import the named Kimen glyph before mounting the tree. */
  @Prop() iconName?: string;

  /** Localized text for the spinner status during an outstanding lazy request. */
  @Prop() loadingLabel = 'Loading';

  /**
   * Emitted when an existing branch expands, also when `expanded` is set: it
   * can fire without a gesture.
   */
  @Event({ eventName: 'ki-expand', bubbles: true, composed: true, cancelable: false })
  kiExpand!: EventEmitter<{ item: HTMLKiTreeItemElement }>;

  /**
   * Emitted when an existing branch collapses, also when `expanded` is
   * cleared: it can fire without a gesture.
   */
  @Event({ eventName: 'ki-collapse', bubbles: true, composed: true, cancelable: false })
  kiCollapse!: EventEmitter<{ item: HTMLKiTreeItemElement }>;

  /**
   * Emitted once when an empty lazy branch first opens, also one rendered
   * expanded: it can fire without a gesture. The listener supplies the children.
   */
  @Event({ eventName: 'ki-load', bubbles: true, composed: true, cancelable: false })
  kiLoad!: EventEmitter<{ item: HTMLKiTreeItemElement }>;

  @State() private hasEnd = false;
  @State() private nativeLink = false;
  @State() private nativeCurrent = false;
  @State() private nativeFocusVisible = false;
  private observer?: MutationObserver;
  private disabledAnchor: { element: HTMLAnchorElement; previous: string | null } | undefined;
  private serverBranch = false;

  private unwatchLocale: (() => void) | undefined;

  private readEnd = (): void => {
    this.hasEnd = Array.from(this.host.children).some(
      (child) => child.getAttribute('slot') === 'end',
    );
  };

  componentWillLoad(): void {
    this.readEnd();
  }

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    if (Build.isServer) {
      const children = itemChildren(this.host);
      this.serverBranch = this.lazy || children.length > 0;
      for (const child of children) child.setAttribute('slot', CHILDREN_SLOT);
    }
    this.observer = watchDefaultSlotAnchor(this.host, (anchor) => {
      this.nativeLink = Boolean(anchor);
      this.nativeCurrent = isNativeAnchorCurrent(anchor);
      this.nativeFocusVisible = isNativeAnchorFocusVisible(anchor);
      this.syncAnchorDisabled(anchor);
    });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.syncAnchorDisabled(undefined);
  }

  @Watch('disabled')
  private disabledChanged(): void {
    this.syncAnchorDisabled(defaultSlotAnchor(this.host.children));
  }

  private syncAnchorDisabled(anchor: HTMLAnchorElement | undefined): void {
    const next = this.disabled ? anchor : undefined;
    const previous = this.disabledAnchor;
    if (previous?.element === next) return;
    if (previous) {
      if (previous.previous === null) previous.element.removeAttribute('aria-disabled');
      else previous.element.setAttribute('aria-disabled', previous.previous);
    }
    this.disabledAnchor = undefined;
    if (next) {
      this.disabledAnchor = { element: next, previous: next.getAttribute('aria-disabled') };
      next.setAttribute('aria-disabled', 'true');
    }
  }

  @State() private loading = false;
  private loadRequested = false;

  componentDidLoad(): void {
    this.syncAnchorDisabled(defaultSlotAnchor(this.host.children));
    const tree = this.host.closest<HTMLElement>('ki-tree');
    if (tree) rowReady.get(tree)?.(this.host);
    this.requestChildren();
  }

  @Watch('expanded')
  protected expandedChanged(expanded: boolean): void {
    if (!this.lazy && itemChildren(this.host).length === 0) return;
    const event = expanded ? this.kiExpand : this.kiCollapse;
    event.emit({ item: this.host });
    this.requestChildren();
  }

  @Watch('lazy')
  @Watch('disabled')
  protected loadConditionsChanged(): void {
    if (!this.lazy) this.loading = false;
    this.requestChildren();
  }

  private requestChildren(): void {
    if (
      shouldRequestTreeChildren(
        this.loadRequested,
        this.expanded,
        this.lazy,
        this.disabled,
        itemChildren(this.host).length,
      )
    ) {
      this.loadRequested = true;
      this.loading = true;
      this.kiLoad.emit({ item: this.host });
    }
  }

  private readonly onChildrenChanged = (): void => {
    if (this.loading && itemChildren(this.host).length > 0) this.loading = false;
  };

  @Listen('focusin')
  @Listen('focusout')
  private nativeFocusChanged(event: FocusEvent): void {
    this.nativeFocusVisible = isNativeAnchorFocusVisible(
      defaultSlotAnchor(this.host.children),
      event,
    );
  }

  private serverLevel(): number {
    let level = 1;
    let parent = this.host.parentElement?.closest('ki-tree-item') ?? null;
    while (parent) {
      level += 1;
      parent = parent.parentElement?.closest('ki-tree-item') ?? null;
    }
    return level;
  }

  render() {
    const text = localizer(this.host, 'ki-tree-item');
    const icon = this.iconName && <ki-icon class="item-icon" name={this.iconName} size="sm" />;
    const open = this.serverBranch && this.expanded;
    const authoredLabel = this.host.getAttribute('aria-label');
    const serverAttributes = Build.isServer
      ? {
          role: 'treeitem',
          'aria-label': authoredLabel,
          'aria-labelledby': authoredLabel || this.hasEnd ? null : 'label',
          'aria-level': this.host.getAttribute('aria-level') ?? this.serverLevel(),
          'aria-expanded':
            this.host.getAttribute('aria-expanded') ??
            (this.serverBranch ? String(this.expanded) : null),
          'aria-disabled':
            this.host.getAttribute('aria-disabled') ?? (this.disabled ? 'true' : null),
          'aria-owns': open ? 'children' : null,
        }
      : {};
    return [
      <div
        part="row"
        key="row"
        aria-describedby={this.hasEnd ? 'end' : undefined}
        {...Object.fromEntries(
          Object.entries(serverAttributes).filter(([, value]) => value !== null),
        )}
        class={{
          'native-current': this.nativeCurrent,
          'native-focus-visible': this.nativeFocusVisible,
        }}
      >
        <span part="disclosure" aria-hidden="true">
          <ki-icon name="chevron-right" size="sm" />
        </span>
        <span part="checkbox" aria-hidden="true">
          <span class="box">
            <ki-icon name="check" size="sm" class="checked" />
            <ki-icon name="minus" size="sm" class="mixed" />
          </span>
        </span>
        {!this.nativeLink && this.href && !this.disabled ? (
          <a
            id="label"
            part="label"
            onMouseDown={preventMultiClickSelection}
            href={this.href}
            tabIndex={-1}
          >
            {icon}
            <slot />
          </a>
        ) : (
          // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- The tree owns activation. This handler controls selection.
          <span
            id="label"
            part="label"
            class={{ 'native-link': this.nativeLink }}
            onMouseDown={preventMultiClickSelection}
          >
            {icon}
            <slot />
          </span>
        )}
        <span id="end" part="end" aria-hidden="true" hidden={!this.hasEnd}>
          <slot name="end" onSlotchange={this.readEnd} />
        </span>
      </div>,
      <div id="children" part="group" role="group" key="group" hidden={!open}>
        {this.loading && (
          <div
            class="loading"
            role="treeitem"
            aria-disabled="true"
            aria-selected="false"
            aria-label={text('loadingLabel', this.loadingLabel)}
          >
            <ki-spinner size="sm" label={text('loadingLabel', this.loadingLabel)} showLabel />
          </div>
        )}
        <slot name={CHILDREN_SLOT} onSlotchange={this.onChildrenChanged} />
      </div>,
    ];
  }
}
