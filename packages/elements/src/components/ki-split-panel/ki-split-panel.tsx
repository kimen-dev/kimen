import '../../../icons/ellipsis.js';

import { Component, Element, Event, Prop, h, type EventEmitter } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { isWithinOverlay } from '../../utils/overlay-dismissal';
import type { KiMenuSelectDetail } from '../ki-menu/ki-menu';
import { splitPosition } from './split-position';

const generatedEndSlots = new WeakMap<Element, HTMLElement>();
const MENU_TRIGGER = 'split-options';

/** The expanded start-pane percentage and the current state of the panes. */
export interface KiSplitPanelResizeDetail {
  position: number;
  collapsed: boolean;
  /** Present when the end pane is collapsed. */
  endCollapsed?: true;
}

interface Drag {
  id: number;
  initial: KiSplitPanelResizeDetail;
  position: number;
  start: number;
  coordinate: number;
  available: number;
  direction: number;
  vertical: boolean;
}

/**
 * Displays two panes separated by a user-resizable handle.
 *
 * @whenToUse let a reader balance a list and detail view or an editor and preview.
 * @whenNotToUse render fixed columns or the main navigation of an application.
 * @slot - Two unnamed elements in start then end order, or only the start pane when the end is named.
 * @slot start - Explicit start pane content.
 * @slot end - Explicit end pane content.
 * @part start - The start pane, controlled by the separator.
 * @part end - The end pane.
 * @part separator - The focusable resize and collapse handle.
 * @part menu-trigger - The button that opens the resize menu.
 * @part grip - The decorative resize grip.
 */
@Component({ tag: 'ki-split-panel', styleUrl: 'ki-split-panel.css', shadow: true })
export class KiSplitPanel {
  @Element() private readonly host!: HTMLElement;

  /** Expanded start-pane size as a percentage of the space available to the panes. */
  @Prop({ mutable: true, reflect: true }) position = 40;

  /** Smallest expanded start-pane percentage. */
  @Prop() min = 20;

  /** Largest expanded start-pane percentage. */
  @Prop() max = 80;

  /** Horizontal arranges the panes side by side. Vertical stacks them. */
  @Prop({ reflect: true }) orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** Accessible name of the separator. Use the start pane's name where possible. */
  @Prop() handleLabel = 'Resize panels';

  /** Accessible name of the resize menu button. */
  @Prop() menuLabel = 'Resize options';

  /** Label for the minimum expanded position. */
  @Prop() minimumLabel = 'Minimum';

  /** Label for the 25 percent preset. */
  @Prop({ attribute: 'position-25-label' }) position25Label = '25%';

  /** Label for the 50 percent preset. */
  @Prop({ attribute: 'position-50-label' }) position50Label = '50%';

  /** Label for the 75 percent preset. */
  @Prop({ attribute: 'position-75-label' }) position75Label = '75%';

  /** Label for the maximum expanded position. */
  @Prop() maximumLabel = 'Maximum';

  /** Action label for hiding the start pane. */
  @Prop() collapseStartLabel = 'Collapse start pane';

  /** Action label for restoring the start pane. */
  @Prop() restoreStartLabel = 'Restore start pane';

  /** Action label for hiding the end pane. */
  @Prop() collapseEndLabel = 'Collapse end pane';

  /** Action label for restoring the end pane. */
  @Prop() restoreEndLabel = 'Restore end pane';

  /** Hides the start pane while retaining its expanded position. */
  @Prop({ mutable: true, reflect: true }) collapsed = false;

  /** Hides the end pane while retaining the expanded position. The start pane takes precedence if both collapse props are set. */
  @Prop({ mutable: true, reflect: true }) endCollapsed = false;

  /** User-committed resize or collapse. Persist position and collapsed in the application. */
  @Event({ eventName: 'ki-resize', bubbles: true, composed: true, cancelable: false })
  kiResize!: EventEmitter<KiSplitPanelResizeDetail>;

  private observer?: MutationObserver;
  private autoEnd: Element | undefined;
  private drag: Drag | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.syncPanes();
    this.observer ??= new MutationObserver(this.syncPanes);
    this.observer.observe(this.host, { childList: true, subtree: true, attributeFilter: ['slot'] });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.cancelDrag();
  }

  componentWillRender(): void {
    const position = this.visiblePosition;
    if (position !== 0 && position !== 100) return;
    const shadow = this.host.shadowRoot;
    const root = this.host.getRootNode();
    const focused =
      shadow?.activeElement ??
      (root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null);
    const pane = shadow?.getElementById(position === 0 ? 'start' : 'end');
    if (pane && focused && isWithinOverlay(focused, pane)) {
      shadow?.querySelector<HTMLElement>('[part="separator"]')?.focus({ preventScroll: true });
    }
  }

  private clearGeneratedEnd(child: Element): void {
    generatedEndSlots.delete(child);
    if (child.getAttribute('slot') === 'end') child.removeAttribute('slot');
  }

  private readonly syncPanes = (): void => {
    const children = Array.from(this.host.children);
    for (const child of children) {
      const owner = generatedEndSlots.get(child);
      if (owner && owner !== this.host) this.clearGeneratedEnd(child);
    }
    const automatic = (child: Element) => generatedEndSlots.get(child) === this.host;
    const hasNamedEnd = children.some(
      (child) => !automatic(child) && child.getAttribute('slot') === 'end',
    );
    const unnamed = children.filter(
      (child) =>
        !child.getAttribute('slot') || (automatic(child) && child.getAttribute('slot') === 'end'),
    );
    const nextEnd = hasNamedEnd
      ? undefined
      : unnamed[children.some((child) => child.getAttribute('slot') === 'start') ? 0 : 1];
    if (this.autoEnd && this.autoEnd !== nextEnd && automatic(this.autoEnd)) {
      this.clearGeneratedEnd(this.autoEnd);
    }
    this.autoEnd = nextEnd;
    if (nextEnd && nextEnd.getAttribute('slot') !== 'end') {
      generatedEndSlots.set(nextEnd, this.host);
      nextEnd.setAttribute('slot', 'end');
    }
  };

  private get expandedPosition(): number {
    return splitPosition(this.position, this.min, this.max);
  }

  private get vertical(): boolean {
    return this.orientation === 'vertical';
  }

  private get direction(): number {
    const grid = this.host.shadowRoot?.querySelector('.panes');
    return !this.vertical && grid && getComputedStyle(grid).direction === 'rtl' ? -1 : 1;
  }

  private get collapsedAtEnd(): boolean {
    return !this.collapsed && this.endCollapsed;
  }

  private get visiblePosition(): number {
    return this.collapsed ? 0 : this.collapsedAtEnd ? 100 : this.expandedPosition;
  }

  private get snapshot(): KiSplitPanelResizeDetail {
    return {
      position: this.expandedPosition,
      collapsed: this.collapsed,
      ...(this.collapsedAtEnd ? { endCollapsed: true as const } : {}),
    };
  }

  private commit(previous: KiSplitPanelResizeDetail): void {
    const next = this.snapshot;
    if (
      next.position !== previous.position ||
      next.collapsed !== previous.collapsed ||
      next.endCollapsed !== previous.endCollapsed
    ) {
      this.kiResize.emit(next);
    }
  }

  private expandAt(position: number): void {
    this.position = splitPosition(position, this.min, this.max);
    this.collapsed = false;
    this.endCollapsed = false;
  }

  private readonly choosePosition = (event: CustomEvent<KiMenuSelectDetail>): void => {
    event.stopPropagation();
    if (this.drag) return;
    const previous = this.snapshot;
    const action = event.detail.value;
    if (action === 'start') {
      this.collapsed = !this.collapsed;
      this.endCollapsed = false;
    } else if (action === 'end') {
      this.endCollapsed = !this.collapsedAtEnd;
      this.collapsed = false;
    } else {
      this.expandAt(Number(action));
    }
    this.commit(previous);
  };

  private readonly handleKey = (event: KeyboardEvent): void => {
    if (this.drag) return;
    const previous = this.snapshot;
    const step = event.shiftKey ? 10 : 2;
    const increase = this.vertical ? 'ArrowDown' : 'ArrowRight';
    const decrease = this.vertical ? 'ArrowUp' : 'ArrowLeft';
    const current = this.visiblePosition;
    switch (event.key) {
      case 'Enter':
        if (consumeRepeatedEnter(event)) return;
        this.collapsed = !this.collapsed;
        this.endCollapsed = false;
        break;
      case 'Home':
      case 'End':
      case increase:
      case decrease: {
        const requested =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? 100
              : current + (event.key === increase ? step : -step) * this.direction;
        const outward =
          event.key !== 'Home' &&
          event.key !== 'End' &&
          ((this.collapsed && requested <= 0) || (this.collapsedAtEnd && requested >= 100));
        if (!outward) this.expandAt(requested);
        break;
      }
      default:
        return;
    }
    event.preventDefault();
    this.commit(previous);
  };

  private readonly startDrag = (event: PointerEvent): void => {
    if (!event.isPrimary || event.button !== 0 || this.drag) return;
    const handle = event.currentTarget as HTMLElement;
    const panes = handle.parentElement?.parentElement;
    if (!panes) return;
    const available = this.vertical
      ? panes.clientHeight - handle.offsetHeight
      : panes.clientWidth - handle.offsetWidth;
    if (available <= 0) return;
    handle.setPointerCapture(event.pointerId);
    handle.focus({ preventScroll: true });
    this.drag = {
      id: event.pointerId,
      initial: this.snapshot,
      position: this.position,
      start: this.visiblePosition,
      coordinate: this.vertical ? event.clientY : event.clientX,
      available,
      direction: this.direction,
      vertical: this.vertical,
    };
  };

  private readonly moveDrag = (event: PointerEvent): void => {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    const coordinate = drag.vertical ? event.clientY : event.clientX;
    const delta = (coordinate - drag.coordinate) * drag.direction;
    if ((drag.initial.collapsed && delta <= 0) || (drag.initial.endCollapsed && delta >= 0)) {
      this.restoreDrag(drag);
      return;
    }
    this.expandAt(drag.start + (delta / drag.available) * 100);
  };

  private readonly finishDrag = (event: PointerEvent): void => {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    this.drag = undefined;
    this.commit(drag.initial);
  };

  private restoreDrag(drag: Drag): void {
    this.position = drag.position;
    this.collapsed = drag.initial.collapsed;
    this.endCollapsed = drag.initial.endCollapsed === true;
  }

  private readonly cancelDrag = (event?: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || (event && drag.id !== event.pointerId)) return;
    this.drag = undefined;
    this.restoreDrag(drag);
  };

  private renderResizeMenu(text: ReturnType<typeof localizer>) {
    const presets = [
      ['0', text('minimumLabel', this.minimumLabel)],
      ['25', text('position25Label', this.position25Label)],
      ['50', text('position50Label', this.position50Label)],
      ['75', text('position75Label', this.position75Label)],
      ['100', text('maximumLabel', this.maximumLabel)],
      [
        'start',
        this.collapsed
          ? text('restoreStartLabel', this.restoreStartLabel)
          : text('collapseStartLabel', this.collapseStartLabel),
      ],
      [
        'end',
        this.collapsedAtEnd
          ? text('restoreEndLabel', this.restoreEndLabel)
          : text('collapseEndLabel', this.collapseEndLabel),
      ],
    ] as const;
    return [
      <button
        id={MENU_TRIGGER}
        part="menu-trigger"
        type="button"
        tabIndex={0}
        aria-label={text('menuLabel', this.menuLabel)}
        onKeyDown={startKeyboardPress}
        onKeyUp={releaseKeyboardPress}
        onBlur={endKeyboardPress}
      >
        <ki-icon name="ellipsis" aria-hidden="true" />
      </button>,
      <ki-menu anchor={MENU_TRIGGER} onKi-select={this.choosePosition}>
        {presets.map(([value, label]) => (
          <ki-menu-item key={value} value={value}>
            {label}
          </ki-menu-item>
        ))}
      </ki-menu>,
    ];
  }

  /* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- A focusable separator is the ARIA window splitter control. */
  render() {
    const text = localizer(this.host, 'ki-split-panel');
    const position = this.visiblePosition;
    const startHidden = position === 0;
    const endHidden = position === 100;
    return (
      <div
        class="panes"
        style={{ '--_start': `${String(position)}fr`, '--_end': `${String(100 - position)}fr` }}
      >
        <div class="pane" part="start" id="start" hidden={startHidden} inert={startHidden}>
          <slot name="start">
            <slot />
          </slot>
        </div>
        <div class="separator-track">
          <div
            part="separator"
            role="separator"
            tabIndex={0}
            aria-label={text('handleLabel', this.handleLabel)}
            aria-controls="start"
            aria-orientation={this.vertical ? 'horizontal' : 'vertical'}
            aria-valuemin={0}
            aria-valuemax={this.collapsedAtEnd ? 100 : splitPosition(100, this.min, this.max)}
            aria-valuenow={position}
            onKeyDown={this.handleKey}
            onPointerDown={this.startDrag}
            onPointerMove={this.moveDrag}
            onPointerUp={this.finishDrag}
            onPointerCancel={this.cancelDrag}
            onLostPointerCapture={this.cancelDrag}
          >
            <span part="grip" aria-hidden="true" />
          </div>
          {this.renderResizeMenu(text)}
        </div>
        <div class="pane" part="end" id="end" hidden={endHidden} inert={endHidden}>
          <slot name="end" />
        </div>
      </div>
    );
  }
}
/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */
