import { Component, Element, Event, Host, Listen, Prop, Watch, h } from '@stencil/core';
import { announce } from '../../utils/announcer';
import { localizer, watchLocale } from '../../utils/locale';
import { defaultSlotAnchor } from '../../utils/default-slot-anchor';
import {
  consumeRepeatedEnter,
  getVerticalKeyboardIntent,
  isNavigationIntent,
} from '../../utils/keyboard-intent';
import { rovingFocusIndex } from '../../utils/roving-focus';
import { extendTypeahead, typeaheadIndex } from '../../utils/typeahead';
import {
  CHILDREN_SLOT,
  itemChildren,
  itemControl,
  itemFlag,
  itemFocusTarget,
  itemLabel,
  itemLink,
  rowReady,
} from './ki-tree.dom';
import {
  currentPosition,
  keyboardDestination,
  moveAnnouncement,
  moveDirection,
  pointerDestination,
  pointerPlacement,
  samePosition,
  type Destination,
  type DropPlacement,
} from './ki-tree.move';
import { canExpandTreeRow, reconcileTreeChecks, type TreeCheck } from './ki-tree.selection';

export type KiTreeSelection = 'none' | 'single' | 'multiple';

const MOVE_SHORTCUTS = 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight';

interface EventEmitter<T> {
  emit(detail: T): CustomEvent<T>;
}

/** A position among the item children of one parent. A null parent is the tree itself. */
export interface KiTreePosition {
  parent: HTMLKiTreeItemElement | null;
  index: number;
}

export interface KiTreeMoveDetail {
  item: HTMLKiTreeItemElement;
  from: KiTreePosition;
  to: KiTreePosition;
}

type TreeText = 'cancelLabel' | 'destinationLabel' | 'label' | 'pickupLabel' | 'requestLabel';

interface Drag {
  row: Row;
  id: number;
  x: number;
  y: number;
  active: boolean;
  target?: Destination<Row> | undefined;
  marked?: HTMLKiTreeItemElement | undefined;
}

interface Row {
  item: HTMLKiTreeItemElement;
  parent: Row | undefined;
  children: Row[];
  label: string;
  level: number;
  branch: boolean;
  expanded: boolean;
  visible: boolean;
  disabled: boolean;
  checked: TreeCheck;
}

/**
 * A named hierarchy with collapsible branches and independent keyboard focus.
 *
 * @whenToUse browse nested files, categories or an outline, select items in
 * a hierarchy, or navigate through linked destinations.
 * @whenNotToUse flat lists of peers, menus of commands, or submitted form values.
 * @slot - Direct ki-tree-item children in reading order.
 * @part base - The surface around the hierarchy.
 */
// Shadow encloses the surface. Items supply their own focusable semantic rows.
@Component({ tag: 'ki-tree', styleUrl: 'ki-tree.css', shadow: true })
export class KiTree {
  @Element() private readonly host!: HTMLElement;

  /** Accessible name of the hierarchy. Localize it and make it distinct among nearby trees. */
  @Prop() label = 'Tree';

  /** Use none for navigation, single for one selected item, or multiple for checkable branches. */
  @Prop() selection: KiTreeSelection = 'single';

  /**
   * Lets people reorder items by dragging a row or with Alt and the arrow
   * keys. The tree only requests each move. Apply it to your own list of items.
   */
  @Prop({ reflect: true }) reorderable?: boolean = false;

  /** Localized announcement when a drag picks up an item. Uses {item}. */
  @Prop() pickupLabel?: string = 'Picked up {item}';

  /** Localized announcement of the position a drag points at. Uses {parent} and {position}. */
  @Prop() destinationLabel?: string = '{parent}, position {position}';

  /** Localized announcement of a requested move. Uses {item}, {parent} and {position}. */
  @Prop() requestLabel?: string = 'Move requested: {item} to {parent}, position {position}';

  /** Localized announcement of a move that was cancelled or refused. Uses {item}. */
  @Prop() cancelLabel?: string = 'Move cancelled: {item}';

  /** Emitted after a user selection changes. Selected items are in tree order. */
  @Event({ eventName: 'ki-selection-change', bubbles: true, composed: true, cancelable: false })
  kiSelectionChange!: EventEmitter<{ selectedItems: HTMLKiTreeItemElement[] }>;

  /**
   * Requests moving an item to a new position. Positions are zero-based among
   * the item children of one parent, and `to.index` counts after the item is
   * taken out. The tree does not move anything itself. Reorder your own items
   * to confirm. Call `preventDefault()` to refuse the move, which
   * announces its cancellation.
   */
  @Event({ eventName: 'ki-move', bubbles: true, composed: true, cancelable: true })
  kiMove!: EventEmitter<KiTreeMoveDetail>;

  private observer?: MutationObserver;
  private rows: Row[] = [];
  private tabStop: HTMLKiTreeItemElement | undefined;
  private entered = false;
  private readonly nativeTabStops = new Map<
    HTMLKiTreeItemElement,
    { anchor: HTMLAnchorElement; authored: string | null }
  >();
  private readonly resolvedSelections = new WeakMap<HTMLKiTreeItemElement, boolean>();
  private typed = '';
  private lastTypedAt = -Infinity;
  private drag: Drag | undefined;
  private refocus: HTMLKiTreeItemElement | undefined;
  private suppressClick = false;

  private get mode(): KiTreeSelection {
    return this.selection === 'none' || this.selection === 'multiple' ? this.selection : 'single';
  }

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    rowReady.set(this.host, (item) => {
      const row = this.rows.find((entry) => entry.item === item);
      if (row) this.updateRow(row);
    });
    this.observer = new MutationObserver(() => {
      // Leaf text and direct hierarchy changes matter. Stencil's shadow
      // rendering is outside this observer.
      this.reconcile();
    });
    this.observer.observe(this.host, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        'aria-checked',
        'aria-disabled',
        'aria-expanded',
        'aria-label',
        'aria-level',
        'aria-selected',
        'disabled',
        'expanded',
        'hidden',
        'href',
        'lazy',
        'selected',
        'slot',
      ],
    });
    this.reconcile();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.cancelDrag(false);
    rowReady.delete(this.host);
    for (const item of this.nativeTabStops.keys()) this.restoreNativeTabStop(item);
  }

  componentDidLoad(): void {
    this.reconcile();
  }

  @Watch('selection')
  protected selectionChanged(): void {
    this.reconcile();
  }

  @Watch('reorderable')
  protected reorderableChanged(): void {
    this.cancelDrag(false);
    this.reconcile();
  }

  private readChildren(parent: Row | undefined, rows: Row[]): Row[] {
    return itemChildren(parent?.item ?? this.host).map((item) => {
      // Direct nested items use a managed slot so the row's own label and
      // the branch's accessible group occupy separate shadow elements.
      if (parent && item.getAttribute('slot') !== CHILDREN_SLOT)
        item.setAttribute('slot', CHILDREN_SLOT);
      if (!parent && item.getAttribute('slot') === CHILDREN_SLOT) item.removeAttribute('slot');

      const row: Row = {
        item,
        parent,
        children: [],
        label: itemLabel(item),
        level: (parent?.level ?? 0) + 1,
        branch: itemFlag(item, 'lazy'),
        expanded: itemFlag(item, 'expanded'),
        visible: !item.hidden && (!parent || (parent.visible && parent.expanded)),
        disabled: itemFlag(item, 'disabled'),
        checked: itemFlag(item, 'selected') ? 'true' : 'false',
      };
      rows.push(row);
      row.children = this.readChildren(row, rows);
      row.branch ||= row.children.length > 0;
      return row;
    });
  }

  private reconcile(): void {
    const previous = this.entered ? this.tabStop : undefined;
    const previousRow = this.rows.find(({ item }) => item === previous);
    const hadFocus = previous?.matches(':focus-within') ?? false;
    const rows: Row[] = [];
    this.readChildren(undefined, rows);
    this.rows = rows;
    this.resolveChecks();

    const visible = rows.filter((row) => row.visible);
    let candidate = previousRow;
    let tabStop = visible.find(({ item }) => item === previous);
    // If a live edit hides the current item, preserve its closest visible
    // ancestor as the entry point and return focus there while it is inside.
    while (!tabStop && candidate?.parent) {
      candidate = candidate.parent;
      tabStop = visible.find(({ item }) => item === candidate?.item);
    }
    tabStop ??= visible.find((row) => row.checked === 'true' && this.mode !== 'none') ?? visible[0];
    this.tabStop = tabStop?.item;

    for (const [item, { anchor }] of this.nativeTabStops) {
      if (!rows.some((row) => row.item === item) || defaultSlotAnchor(item.children) !== anchor) {
        this.restoreNativeTabStop(item);
      }
    }
    for (const row of rows) this.updateRow(row);
    if (hadFocus && this.tabStop && previous !== this.tabStop) {
      itemFocusTarget(this.tabStop)?.focus();
    }
    this.restoreMovedFocus(visible);
  }

  // The app confirms a keyboard move by moving the item, which drops focus
  // to the page. Give it back to the item once it is in its new place.
  private restoreMovedFocus(visible: Row[]): void {
    const moved = this.refocus;
    if (!moved || moved.matches(':focus-within')) return;
    const row = visible.find(({ item }) => item === moved);
    if (!row) return;
    this.refocus = undefined;
    this.moveFocus(row, true);
  }

  private restoreNativeTabStop(item: HTMLKiTreeItemElement): void {
    const entry = this.nativeTabStops.get(item);
    if (!entry) return;
    if (entry.authored === null) entry.anchor.removeAttribute('tabindex');
    else entry.anchor.setAttribute('tabindex', entry.authored);
    this.nativeTabStops.delete(item);
  }

  private updateRow(row: Row): void {
    const { item } = row;
    const control = itemControl(item);
    if (!control) return;
    control.role = 'treeitem';
    const open = row.branch && row.expanded;
    const group = item.shadowRoot?.querySelector<HTMLElement>('[part="group"]');
    if (group) group.hidden = !open;
    if (open) control.setAttribute('aria-owns', 'children');
    else control.removeAttribute('aria-owns');
    const label = item.getAttribute('aria-label');
    // IDREFs stay inside the item's shadow root. An explicit author name
    // takes precedence over the default name from the visible label. A row
    // with end content takes its name from its own content instead: the end
    // text is hidden from it and described separately, and a name that points
    // at the label would make the visible end text look like a mismatch.
    const ended = Array.from(item.children).some((child) => child.getAttribute('slot') === 'end');
    if (label || ended) control.removeAttribute('aria-labelledby');
    else control.setAttribute('aria-labelledby', 'label');
    control.ariaLabel = label;
    control.ariaLevel = item.ariaLevel ?? String(row.level);
    control.ariaExpanded = item.ariaExpanded ?? (row.branch ? String(row.expanded) : null);
    control.ariaDisabled = item.ariaDisabled ?? (row.disabled ? 'true' : null);
    control.ariaSelected = item.ariaSelected ?? (this.mode === 'single' ? row.checked : null);
    control.ariaChecked = item.ariaChecked ?? (this.mode === 'multiple' ? row.checked : null);
    item.style.setProperty('--_ki-tree-depth', String(row.level - 1));
    const movable = this.reorderable && !row.disabled;
    item.toggleAttribute('data-ki-reorderable', Boolean(this.reorderable));
    if (movable) control.setAttribute('aria-keyshortcuts', MOVE_SHORTCUTS);
    else control.removeAttribute('aria-keyshortcuts');
    const native = defaultSlotAnchor(item.children);
    const tabIndex = item === this.tabStop ? 0 : -1;
    if (native) {
      if (!this.nativeTabStops.has(item)) {
        this.nativeTabStops.set(item, {
          anchor: native,
          authored: native.getAttribute('tabindex'),
        });
      }
      const transferFocus = item.shadowRoot?.activeElement === control;
      control.removeAttribute('tabindex');
      native.tabIndex = tabIndex;
      if (transferFocus) native.focus();
    } else {
      control.tabIndex = tabIndex;
    }
  }

  private setSelected(item: HTMLKiTreeItemElement, selected: boolean): void {
    if (typeof item.selected === 'boolean') {
      if (item.selected !== selected) item.selected = selected;
    } else item.toggleAttribute('selected', selected);
  }

  private resolveChecks(): void {
    const mode = this.mode;
    if (mode === 'none') return;

    const rows = this.rows;
    // Distinguish author writes from our last reflected branch summary.
    const requested = rows.filter(
      ({ item, checked, disabled }) =>
        !disabled && (this.resolvedSelections.get(item) === true) !== (checked === 'true'),
    );
    reconcileTreeChecks(rows, mode, requested);

    for (const row of rows) {
      const selected = row.checked === 'true';
      this.resolvedSelections.set(row.item, selected);
      this.setSelected(row.item, selected);
    }
  }

  private select(row: Row): void {
    const before = this.rows.filter(({ checked }) => checked === 'true');
    this.setSelected(row.item, this.mode === 'single' || row.checked !== 'true');
    this.reconcile();
    const selected = this.rows.filter(({ checked }) => checked === 'true');
    if (
      selected.length !== before.length ||
      selected.some(({ item }, index) => item !== before[index]?.item)
    ) {
      this.kiSelectionChange.emit({ selectedItems: selected.map(({ item }) => item) });
    }
  }

  private setExpanded(row: Row, expanded: boolean): void {
    if (canExpandTreeRow(row, expanded)) {
      row.item.expanded = expanded;
      this.reconcile();
    }
  }

  private rowFrom(path: EventTarget[]): Row | undefined {
    const item = path.find(
      (part) => part instanceof HTMLElement && part.localName === 'ki-tree-item',
    );
    return this.rows.find((row) => row.item === item && row.visible);
  }

  private moveFocus(row: Row | undefined, focus: boolean): void {
    if (!row) return;
    const control = itemFocusTarget(row.item);
    if (!control) return;
    this.entered = true;
    if (this.tabStop && this.tabStop !== row.item) {
      const previous = itemFocusTarget(this.tabStop);
      if (previous) previous.tabIndex = -1;
    }
    this.tabStop = row.item;
    control.tabIndex = 0;
    if (focus) control.focus();
  }

  private readonly onFocusIn = (event: FocusEvent): void => {
    const row = this.rowFrom(event.composedPath());
    if (row?.item !== this.refocus) this.refocus = undefined;
    this.moveFocus(row, false);
  };

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: TreeText): string {
    return localizer(this.host, 'ki-tree')(
      key,
      key === 'label' ? this.label || 'Tree' : (this[key] ?? ''),
    );
  }

  private roots(): Row[] {
    return this.rows.filter((row) => !row.parent);
  }

  private say(template: string, row: Row, destination?: Destination<Row>): void {
    announce(
      moveAnnouncement(template, {
        item: row.label,
        parent: destination?.parent?.label ?? this.t('label'),
        position: (destination?.index ?? 0) + 1,
      }),
    );
  }

  private markDrop(row: Row | undefined, placement: DropPlacement | undefined): void {
    const drag = this.drag;
    const next = row?.item;
    if (drag?.marked && drag.marked !== next) drag.marked.removeAttribute('data-ki-tree-drop');
    if (drag) drag.marked = next;
    if (next && placement) {
      next.setAttribute(
        'data-ki-tree-drop',
        placement === 'start' || placement === 'end' ? 'inside' : placement,
      );
    }
  }

  /** Emits the move request and reports whether the host app left it standing. */
  private request(row: Row, destination: Destination<Row>): boolean {
    const origin = currentPosition(this.roots(), row);
    if (samePosition(origin, destination)) {
      this.say(this.t('cancelLabel'), row);
      return false;
    }
    const position = ({ parent, index }: Destination<Row>): KiTreePosition => ({
      parent: parent?.item ?? null,
      index,
    });
    const event = this.kiMove.emit({
      item: row.item,
      from: position(origin),
      to: position(destination),
    });
    if (event.defaultPrevented) {
      this.say(this.t('cancelLabel'), row);
      return false;
    }
    this.say(this.t('requestLabel'), row, destination);
    return true;
  }

  private cancelDrag(announce = true): void {
    const drag = this.drag;
    if (!drag) return;
    this.markDrop(undefined, undefined);
    this.drag = undefined;
    drag.row.item.removeAttribute('data-ki-tree-picked');
    if (this.host.hasPointerCapture(drag.id)) this.host.releasePointerCapture(drag.id);
    if (announce && drag.active) this.say(this.t('cancelLabel'), drag.row);
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.suppressClick = false;
    if (!this.reorderable || !event.isPrimary || event.button !== 0 || this.drag) return;
    const path = event.composedPath();
    const row = this.rowFrom(path);
    if (!row || row.disabled) return;
    const withinRow = path.slice(0, path.indexOf(row.item));
    const named = (name: string) =>
      withinRow.some((part) => part instanceof HTMLElement && part.getAttribute('part') === name);
    if (!named('row') || named('disclosure') || named('checkbox')) return;
    this.drag = { row, id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
  };

  private pointerTarget(x: number, y: number): { row: Row; placement: DropPlacement } | undefined {
    const bounds = this.host.getBoundingClientRect();
    if (x < bounds.left || x >= bounds.right || y < bounds.top || y >= bounds.bottom) {
      return undefined;
    }
    for (const row of this.rows) {
      if (!row.visible) continue;
      const box = itemControl(row.item)?.getBoundingClientRect();
      if (!box || y < box.top || y >= box.bottom) continue;
      const placement = pointerPlacement(y - box.top, box.height, row.branch, row.expanded);
      return { row, placement };
    }
    return undefined;
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    if (!drag.active) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      drag.active = true;
      if (event.isTrusted) this.host.setPointerCapture(event.pointerId);
      drag.row.item.setAttribute('data-ki-tree-picked', '');
      this.say(this.t('pickupLabel'), drag.row);
    }
    const over = this.pointerTarget(event.clientX, event.clientY);
    if (!over) {
      // A gap between rows keeps the last destination. Leaving the tree clears it.
      const bounds = this.host.getBoundingClientRect();
      const inside =
        event.clientX >= bounds.left &&
        event.clientX < bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY < bounds.bottom;
      if (!inside) {
        drag.target = undefined;
        this.markDrop(undefined, undefined);
      }
      return;
    }
    const destination = pointerDestination(this.roots(), drag.row, over.row, over.placement);
    if (!destination) {
      drag.target = undefined;
      this.markDrop(undefined, undefined);
      return;
    }
    const changed =
      !drag.target ||
      drag.target.parent !== destination.parent ||
      drag.target.index !== destination.index;
    drag.target = destination;
    this.markDrop(over.row, over.placement);
    if (changed) this.say(this.t('destinationLabel'), drag.row, destination);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    if (!drag.active) {
      this.cancelDrag(false);
      return;
    }
    this.suppressClick = true;
    const { row, target } = drag;
    this.cancelDrag(false);
    if (target) this.request(row, target);
    else this.say(this.t('cancelLabel'), row);
  };

  private readonly onPointerCancel = (event: PointerEvent): void => {
    if (event.pointerId === this.drag?.id) this.cancelDrag();
  };

  private readonly onDragStart = (event: DragEvent): void => {
    // A native link inside a row would start a browser drag and end the
    // pointer events this tree reorders with.
    if (this.reorderable && this.rowFrom(event.composedPath())) event.preventDefault();
  };

  @Listen('keydown', { target: 'document', capture: true })
  protected onDragKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented || !this.drag?.active) return;
    event.preventDefault();
    this.cancelDrag();
  }

  private moveByKey(event: KeyboardEvent, row: Row): void {
    const direction = moveDirection(event.key, row.item.matches(':dir(rtl)'));
    if (!direction) return;
    event.preventDefault();
    this.refocus = undefined;
    if (row.disabled) return;
    const destination = keyboardDestination(this.roots(), row, direction);
    if (destination && this.request(row, destination)) this.refocus = row.item;
  }

  private readonly onClick = (event: MouseEvent): void => {
    if (this.suppressClick) {
      // The click that ends a drag belongs to the drag, not to the row under it.
      this.suppressClick = false;
      return;
    }
    const path = event.composedPath();
    const row = this.rowFrom(path);
    if (!row || event.defaultPrevented || event.button !== 0) return;
    const withinRow = path.slice(0, path.indexOf(row.item));
    if (
      withinRow.length > 0 &&
      !withinRow.some((part) => part instanceof HTMLElement && part.getAttribute('part') === 'row')
    ) {
      return;
    }
    this.moveFocus(row, true);
    if (itemFlag(row.item, 'disabled')) {
      event.preventDefault();
      return;
    }
    if (
      withinRow.some(
        (part) => part instanceof HTMLElement && part.getAttribute('part') === 'disclosure',
      )
    ) {
      this.setExpanded(row, !row.expanded);
      return;
    }
    const link = itemLink(row.item);
    if (
      link?.parentElement === row.item &&
      !withinRow.includes(link) &&
      withinRow.some((part) => part instanceof HTMLElement && part.getAttribute('part') === 'label')
    ) {
      event.stopPropagation();
      link.click();
      return;
    }
    if (this.mode !== 'none') this.select(row);
    else if (!link) this.setExpanded(row, !row.expanded);
    else if (withinRow.length === 0) link.click();
  };

  private readonly onAuxClick = (event: MouseEvent): void => {
    const row = this.rowFrom(event.composedPath());
    if (row && itemFlag(row.item, 'disabled')) event.preventDefault();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const reorder = this.reorderable && event.altKey && !event.ctrlKey && !event.metaKey;
    if (
      event.defaultPrevented ||
      event.isComposing ||
      (!reorder && (event.altKey || event.ctrlKey || event.metaKey)) ||
      (reorder && event.shiftKey)
    ) {
      return;
    }
    const row = this.rowFrom(event.composedPath());
    if (!row) return;
    if (reorder) {
      this.moveByKey(event, row);
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const towardChild =
        event.key === (row.item.matches(':dir(rtl)') ? 'ArrowLeft' : 'ArrowRight');
      if (towardChild) {
        if (row.expanded)
          this.moveFocus(
            row.children.find((child) => child.visible),
            true,
          );
        else this.setExpanded(row, true);
      } else if (row.branch && row.expanded) {
        this.setExpanded(row, false);
      } else {
        this.moveFocus(row.parent, true);
      }
      return;
    }

    const intent = getVerticalKeyboardIntent(event.key);
    const visible = this.rows.filter((entry) => entry.visible);
    const from = visible.indexOf(row);
    if (isNavigationIntent(intent)) {
      event.preventDefault();
      const to = rovingFocusIndex(visible, from, intent);
      if (to !== null) this.moveFocus(visible[to], true);
    } else if (intent === 'activate') {
      if (consumeRepeatedEnter(event)) return;
      const link = itemLink(row.item);
      const disabled = itemFlag(row.item, 'disabled');
      if (!disabled && event.key === 'Enter' && link === event.target) return;
      event.preventDefault();
      if (disabled) return;
      if (event.key === 'Enter' && link) link.click();
      else if (this.mode !== 'none') this.select(row);
      else if (!link) this.setExpanded(row, !row.expanded);
    } else if (event.key.length === 1) {
      this.typed = extendTypeahead(this.typed, event.key, event.timeStamp - this.lastTypedAt);
      this.lastTypedAt = event.timeStamp;
      const to = typeaheadIndex(visible, this.typed, from, () => true);
      if (to !== -1) {
        event.preventDefault();
        this.moveFocus(visible[to], true);
      }
    }
  };

  render() {
    const text = localizer(this.host, 'ki-tree');
    return (
      <Host
        role="tree"
        aria-label={text('label', this.label || 'Tree')}
        aria-multiselectable={this.mode === 'multiple' ? 'true' : undefined}
        onFocusin={this.onFocusIn}
        onClick={this.onClick}
        onAuxClick={this.onAuxClick}
        onKeyDown={this.onKeyDown}
        onPointerDown={this.onPointerDown}
        onPointerMove={this.onPointerMove}
        onPointerUp={this.onPointerUp}
        onPointerCancel={this.onPointerCancel}
        onLostPointerCapture={this.onPointerCancel}
        onDragStart={this.onDragStart}
      >
        <div part="base">
          <slot />
        </div>
      </Host>
    );
  }
}
