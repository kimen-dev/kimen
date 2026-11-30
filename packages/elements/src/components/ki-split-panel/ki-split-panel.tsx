import { Component, Element, Event, Prop, h, type EventEmitter } from '@stencil/core';

import { splitPosition } from './split-position';

/** The expanded start-pane percentage and its current collapsed state. */
export interface KiSplitPanelResizeDetail {
  position: number;
  collapsed: boolean;
}

interface Drag {
  id: number;
  initial: KiSplitPanelResizeDetail;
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

  /** Hides the start pane while retaining its expanded position. */
  @Prop({ mutable: true, reflect: true }) collapsed = false;

  /** User-committed resize or collapse. Persist position and collapsed in the application. */
  @Event({ eventName: 'ki-resize', bubbles: true, composed: true, cancelable: false })
  kiResize!: EventEmitter<KiSplitPanelResizeDetail>;

  private observer?: MutationObserver;
  private autoEnd: Element | undefined;
  private drag: Drag | undefined;

  connectedCallback(): void {
    this.syncPanes();
    this.observer ??= new MutationObserver(this.syncPanes);
    this.observer.observe(this.host, { childList: true });
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.drag = undefined;
  }

  private readonly syncPanes = (): void => {
    const children = Array.from(this.host.children);
    const hasNamedEnd = children.some(
      (child) => child !== this.autoEnd && child.getAttribute('slot') === 'end',
    );
    const unnamed = children.filter(
      (child) => !child.getAttribute('slot') || child === this.autoEnd,
    );
    const nextEnd = hasNamedEnd ? undefined : unnamed[1];
    if (nextEnd === this.autoEnd) return;
    if (
      this.autoEnd?.getAttribute('slot') === 'end' &&
      (!this.autoEnd.parentElement || this.autoEnd.parentElement === this.host)
    ) {
      this.autoEnd.removeAttribute('slot');
    }
    this.autoEnd = nextEnd;
    nextEnd?.setAttribute('slot', 'end');
  };

  private get expandedPosition(): number {
    return splitPosition(this.position, this.min, this.max);
  }

  private get vertical(): boolean {
    return this.orientation === 'vertical';
  }

  private get direction(): number {
    return !this.vertical && this.host.matches(':dir(rtl)') ? -1 : 1;
  }

  private get snapshot(): KiSplitPanelResizeDetail {
    return { position: this.expandedPosition, collapsed: this.collapsed };
  }

  private commit(previous: KiSplitPanelResizeDetail): void {
    const next = this.snapshot;
    if (next.position !== previous.position || next.collapsed !== previous.collapsed) {
      this.kiResize.emit(next);
    }
  }

  private readonly handleKey = (event: KeyboardEvent): void => {
    if (this.drag) return;
    const previous = this.snapshot;
    const step = event.shiftKey ? 10 : 2;
    const increase = this.vertical ? 'ArrowDown' : 'ArrowRight';
    const decrease = this.vertical ? 'ArrowUp' : 'ArrowLeft';
    const current = previous.collapsed ? 0 : previous.position;
    switch (event.key) {
      case 'Enter':
        if (event.repeat) return;
        this.collapsed = !this.collapsed;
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
        const next = splitPosition(requested, this.min, this.max);
        if (!this.collapsed || requested > 0 || event.key === 'Home') {
          this.position = next;
          this.collapsed = false;
        }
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
    const panes = handle.parentElement;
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
    if (drag.initial.collapsed && delta <= 0) return;
    const start = drag.initial.collapsed ? 0 : drag.initial.position;
    this.position = splitPosition(start + (delta / drag.available) * 100, this.min, this.max);
    this.collapsed = false;
  };

  private readonly finishDrag = (event: PointerEvent): void => {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    this.drag = undefined;
    this.commit(drag.initial);
  };

  private readonly cancelDrag = (event: PointerEvent): void => {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    this.drag = undefined;
    this.position = drag.initial.position;
    this.collapsed = drag.initial.collapsed;
  };

  /* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- A focusable separator is the ARIA window splitter control. */
  render() {
    const position = this.collapsed ? 0 : this.expandedPosition;
    return (
      <div
        class="panes"
        style={{ '--_start': `${String(position)}fr`, '--_end': `${String(100 - position)}fr` }}
      >
        <div class="pane" part="start" id="start" hidden={this.collapsed}>
          <slot name="start">
            <slot />
          </slot>
        </div>
        <div
          part="separator"
          role="separator"
          tabIndex={0}
          aria-label={this.handleLabel}
          aria-controls="start"
          aria-orientation={this.vertical ? 'horizontal' : 'vertical'}
          aria-valuemin={0}
          aria-valuemax={splitPosition(100, this.min, this.max)}
          aria-valuenow={Number(position.toFixed(2))}
          onKeyDown={this.handleKey}
          onPointerDown={this.startDrag}
          onPointerMove={this.moveDrag}
          onPointerUp={this.finishDrag}
          onPointerCancel={this.cancelDrag}
          onLostPointerCapture={this.cancelDrag}
        >
          <span part="grip" aria-hidden="true" />
        </div>
        <div class="pane" part="end">
          <slot name="end" />
        </div>
      </div>
    );
  }
}
/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */
