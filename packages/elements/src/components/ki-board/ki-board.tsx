import {
  Component,
  Element,
  Event,
  type EventEmitter,
  Listen,
  Prop,
  State,
  h,
} from '@stencil/core';

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import { keyboardDestination, type BoardPosition } from './ki-board.move';
import { localizer, watchLocale } from '../../utils/locale';

export interface KiBoardColumnData {
  id: string;
  label: string;
  wipLimit?: number;
  addable?: boolean;
}

export interface KiBoardCardData {
  id: string;
  column: string;
  title: string;
  labels?: string[];
  assignee?: string;
  initials?: string;
  description?: string;
}

export interface KiBoardMoveDetail {
  id: string;
  from: string;
  to: string;
  index: number;
}

type BoardCardElement = HTMLElement & { heading?: string };
type BoardColumnElement = HTMLElement & { label?: string };

interface Lane {
  element: BoardColumnElement;
  id: string;
  cards: BoardCardElement[];
}

interface Move {
  card: BoardCardElement;
  id: string;
  name: string;
  origin: BoardPosition;
  target: BoardPosition;
}

interface Drag {
  move: Move;
  handle: HTMLElement;
  id: number;
  x: number;
  y: number;
  active: boolean;
  point?: Pick<PointerEvent, 'clientX' | 'clientY'>;
}

type PointerPoint = Pick<PointerEvent, 'clientX' | 'clientY'>;
interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function inside(point: PointerPoint, { left, right, top, bottom }: Bounds): boolean {
  return (
    point.clientX >= left && point.clientX < right && point.clientY >= top && point.clientY < bottom
  );
}

function flatParent(element: HTMLElement): HTMLElement | null {
  const parent = element.assignedSlot ?? element.parentNode;
  const ancestor = parent instanceof ShadowRoot ? parent.host : parent;
  return ancestor instanceof HTMLElement ? ancestor : null;
}

function edgeDelta(coordinate: number, start: number, end: number): number {
  const edge = Math.min(32, (end - start) / 4);
  if (coordinate < start + edge) return -10;
  if (coordinate >= end - edge) return 10;
  return 0;
}

export interface BoardChoice extends BoardPosition {
  label: string;
}

export interface BoardMenuRequest {
  choices: BoardChoice[];
  commit?: (choice: BoardChoice) => void;
}

type BoardText = 'cancelLabel' | 'destinationLabel' | 'label' | 'pickupLabel' | 'requestLabel';

/**
 * Displays work items in lanes and requests ordered card moves.
 *
 * @whenToUse Track items through stages of a workflow.
 * @whenNotToUse Use a data table for records with many fields or a stepper for a single sequence.
 * @slot - Direct ki-board-column children with direct ki-board-card children.
 * @part lanes - Scrollable lane layout.
 * @part status - Polite move announcements.
 */
@Component({ tag: 'ki-board', styleUrl: 'ki-board.css', shadow: true })
export class KiBoard {
  @Element() private host!: HTMLElement;

  /** Lane data. Takes precedence over slotted columns when supplied. */
  @Prop({ attribute: null }) columns?: KiBoardColumnData[];

  /** Card data in insertion order. Use stable IDs within the board. */
  @Prop({ attribute: null }) cards?: KiBoardCardData[];

  /** Accessible name of the board. @catalogRequired */
  @Prop() label = 'Board';

  /** Localized pickup announcement. */
  @Prop() pickupLabel = 'Picked up {card}';

  /** Localized destination announcement. */
  @Prop() destinationLabel = '{column}, position {position}';

  /** Localized move request announcement. */
  @Prop() requestLabel = 'Move requested: {card} to {column}, position {position}';

  /** Localized cancellation announcement. */
  @Prop() cancelLabel = 'Move cancelled: {card}';

  /** Requests a zero-based insertion after excluding the moving card. Update data or markup to confirm. */
  @Event({ eventName: 'ki-card-move', bubbles: true, composed: true, cancelable: false })
  kiCardMove!: EventEmitter<KiBoardMoveDetail>;

  @State() private announcement = '';

  private keyboard: Move | undefined;
  private drag: Drag | undefined;
  private marker: HTMLElement | undefined;
  private stopFocusTracking?: (() => void) | undefined;
  private edgeFrame: number | undefined;
  private fallbackIds = new WeakMap<HTMLElement, string>();
  private fallbackId = 0;

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.cancel();
    this.stopFocusTracking?.();
  }

  private idOf(element: HTMLElement): string {
    const declared = [
      element.getAttribute('card-id'),
      element.getAttribute('column-id'),
      element.id,
    ].find((value) => value?.trim());
    if (declared) return declared;
    const existing = this.fallbackIds.get(element);
    if (existing) return existing;
    const id = `__board-${String(++this.fallbackId)}`;
    this.fallbackIds.set(element, id);
    return id;
  }

  private lanes(): Lane[] {
    const root = this.columns ? this.host.shadowRoot?.querySelector('[part="lanes"]') : this.host;
    return Array.from(
      root?.querySelectorAll<BoardColumnElement>(':scope > ki-board-column') ?? [],
      (element) => ({
        element,
        id: this.idOf(element),
        cards: Array.from(element.querySelectorAll<BoardCardElement>(':scope > ki-board-card')),
      }),
    );
  }

  private start(event: globalThis.Event): Move | undefined {
    const card = event
      .composedPath()
      .find(
        (element): element is BoardCardElement =>
          element instanceof HTMLElement && element.localName === 'ki-board-card',
      );
    if (!card) return undefined;
    const lane = this.lanes().find(({ cards }) => cards.includes(card));
    if (!lane) return undefined;
    const position = { column: lane.id, index: lane.cards.indexOf(card) };
    return {
      card,
      id: this.idOf(card),
      name:
        [card.heading, card.textContent].find((text) => text?.trim())?.trim() ?? this.idOf(card),
      origin: position,
      target: position,
    };
  }

  private say(template: string, move: Move): void {
    const lane = this.lanes().find(({ id }) => id === move.target.column);
    const values: Record<string, string> = {
      card: move.name,
      column: lane?.element.label ?? '',
      position: String(move.target.index + 1),
    };
    this.announcement = template.replace(
      /\{(card|column|position)\}/gu,
      (token, key: string) => values[key] ?? token,
    );
  }

  private mark(move: Move, scroll: boolean): void {
    this.clearMarker();
    const lane = this.lanes().find(({ id }) => id === move.target.column);
    if (!lane) return;
    const before = lane.cards.filter((card) => card !== move.card)[move.target.index];
    const marker = before ?? lane.element;
    this.marker = marker;
    marker.setAttribute('data-board-drop', before ? 'before' : 'end');
    if (scroll) marker.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  private clearMarker(): void {
    this.marker?.removeAttribute('data-board-drop');
    this.marker = undefined;
  }

  private pickup(move: Move): void {
    move.card.setAttribute('data-board-picked', '');
    this.say(this.t('pickupLabel'), move);
  }

  private finish(move: Move): void {
    move.card.removeAttribute('data-board-picked');
    this.clearMarker();
    const lanes = this.lanes();
    const currentLane = lanes.find(({ cards }) => cards.includes(move.card));
    const destination = lanes.find(({ id }) => id === move.target.column);
    if (
      currentLane?.id !== move.origin.column ||
      currentLane.cards.indexOf(move.card) !== move.origin.index ||
      !destination
    ) {
      this.say(this.t('cancelLabel'), move);
      return;
    }
    const column = destination.id;
    const index = Math.min(
      move.target.index,
      destination.cards.filter((card) => card !== move.card).length,
    );
    if (move.origin.column === column && move.origin.index === index) {
      this.say(this.t('cancelLabel'), move);
      return;
    }
    move.target = { column, index };
    this.stopFocusTracking?.();
    if (move.card.matches(':focus-within')) this.trackConfirmation(move);
    this.say(this.t('requestLabel'), move);
    this.kiCardMove.emit({ id: move.id, from: move.origin.column, to: column, index });
  }

  private trackConfirmation(move: Move): void {
    const doc = this.host.ownerDocument;
    const observer = new MutationObserver(() => {
      const lane = this.lanes().find(({ id }) => id === move.target.column);
      const card = lane?.cards[move.target.index];
      if (!card || this.idOf(card) !== move.id) return;
      const shadow = card.shadowRoot;
      const grip = shadow?.querySelector<HTMLElement>('[part="handle"]');
      if (!grip && shadow) {
        observer.observe(shadow, { childList: true, subtree: true });
        return;
      }
      stop();
      if (doc.activeElement === doc.body || move.card.matches(':focus-within')) grip?.focus();
    });
    const movedFocus = (event: FocusEvent): void => {
      if (!event.composedPath().includes(move.card)) stop();
    };
    const stop = (): void => {
      observer.disconnect();
      doc.removeEventListener('focusin', movedFocus, true);
      this.stopFocusTracking = undefined;
    };
    this.stopFocusTracking = stop;
    const root = this.columns ? this.host.shadowRoot : this.host;
    if (root)
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['card-id', 'id'],
      });
    doc.addEventListener('focusin', movedFocus, true);
  }

  private clearDrag(): void {
    this.stopEdgeScroll();
    const drag = this.drag;
    this.drag = undefined;
    if (drag?.handle.hasPointerCapture(drag.id)) drag.handle.releasePointerCapture(drag.id);
  }

  private cancel = (): void => {
    const move = this.keyboard ?? (this.drag?.active ? this.drag.move : undefined);
    this.keyboard = undefined;
    this.clearDrag();
    this.clearMarker();
    if (move) {
      move.card.removeAttribute('data-board-picked');
      this.say(this.t('cancelLabel'), move);
    }
  };

  @Listen('keydown', { target: 'document', capture: true })
  protected onDragKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented || !this.drag?.active) return;
    event.preventDefault();
    this.cancel();
  }

  @Listen('keydown')
  protected onKey(event: KeyboardEvent): void {
    const handle = event
      .composedPath()
      .find((node) => node instanceof HTMLElement && node.getAttribute('part') === 'handle');
    if (!handle || event.defaultPrevented) return;
    const candidate = this.start(event);
    if (!candidate) return;
    if (event.key === ' ' || event.key === 'Enter') {
      if (consumeRepeatedEnter(event)) return;
      event.preventDefault();
      if (event.repeat) return;
      if (this.keyboard?.card === candidate.card) {
        const move = this.keyboard;
        this.keyboard = undefined;
        this.finish(move);
      } else {
        this.cancel();
        this.keyboard = candidate;
        this.pickup(candidate);
      }
      return;
    }
    const move = this.keyboard;
    if (move?.card !== candidate.card) return;
    if (event.key === 'Escape' || event.key === 'Tab') {
      this.cancel();
      if (event.key === 'Escape' && handle instanceof HTMLElement) {
        event.preventDefault();
        handle.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      return;
    }
    const lanes = this.lanes().map(({ id, cards }) => ({
      id,
      cardIds: cards.map((card) => this.idOf(card)),
    }));
    const target = keyboardDestination(
      lanes,
      move.id,
      move.target,
      event.key,
      getComputedStyle(this.host).direction === 'rtl',
    );
    if (!target) return;
    event.preventDefault();
    move.target = target;
    this.mark(move, true);
    this.say(this.t('destinationLabel'), move);
  }

  @Listen('ki-board-menu')
  protected onMenu(event: CustomEvent<BoardMenuRequest>): void {
    const move = this.start(event);
    if (!move) return;
    event.stopPropagation();
    const lanes = this.lanes();
    event.detail.choices = lanes.flatMap(({ id, element, cards }) => {
      const count = cards.filter((card) => card !== move.card).length;
      return Array.from({ length: count + 1 }, (_, index) => ({
        column: id,
        index,
        label: this.t('destinationLabel')
          .replaceAll('{column}', element.label ?? '')
          .replaceAll('{position}', String(index + 1)),
      })).filter(({ index }) => id !== move.origin.column || index !== move.origin.index);
    });
    event.detail.commit = (choice) => {
      move.target = choice;
      this.finish(move);
    };
  }

  @Listen('pointerdown')
  protected onPointerDown(event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0 || this.drag) return;
    const path = event.composedPath();
    const handle = path.find(
      (node): node is HTMLElement =>
        node instanceof HTMLElement && node.getAttribute('part') === 'handle',
    );
    if (!handle) return;
    const move = this.start(event);
    if (!move) return;
    this.cancel();
    this.drag = {
      move,
      handle,
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      active: false,
    };
    if (event.isTrusted) handle.setPointerCapture(event.pointerId);
  }

  private scrollRegion() {
    const lanes = this.host.shadowRoot?.querySelector<HTMLElement>('[part="lanes"]');
    if (!lanes) return undefined;
    const document = this.host.ownerDocument;
    const viewport = document.documentElement;
    const viewportBounds = {
      left: 0,
      right: viewport.clientWidth,
      top: 0,
      bottom: viewport.clientHeight,
    };
    const bounds = { ...viewportBounds };
    const scrollers: {
      element: HTMLElement;
      edges: Bounds;
      horizontal: boolean;
      vertical: boolean;
    }[] = [];
    for (let element: HTMLElement | null = lanes; element; element = flatParent(element)) {
      if (element === document.scrollingElement) {
        scrollers.push({ element, edges: viewportBounds, horizontal: true, vertical: true });
        break;
      }
      const { overflowX, overflowY } = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const left = rect.left + element.clientLeft;
      const top = rect.top + element.clientTop;
      const edges = {
        left,
        top,
        right: left + element.clientWidth,
        bottom: top + element.clientHeight,
      };
      if (element === lanes || overflowX !== 'visible') {
        bounds.left = Math.max(bounds.left, edges.left);
        bounds.right = Math.min(bounds.right, edges.right);
      }
      if (element === lanes || overflowY !== 'visible') {
        bounds.top = Math.max(bounds.top, edges.top);
        bounds.bottom = Math.min(bounds.bottom, edges.bottom);
      }
      const horizontal = /^(auto|scroll|overlay)$/u.test(overflowX);
      const vertical = /^(auto|scroll|overlay)$/u.test(overflowY);
      if (horizontal || vertical) scrollers.push({ element, edges, horizontal, vertical });
    }
    return { bounds, scrollers };
  }

  private pointerTarget(
    event: PointerPoint,
    move: Move,
    bounds = this.scrollRegion()?.bounds,
  ): BoardPosition | undefined {
    if (!bounds || !inside(event, bounds)) return undefined;
    for (const lane of this.lanes()) {
      const rect = lane.element.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        continue;
      const candidates = lane.cards.filter((card) => card !== move.card);
      const before = candidates.findIndex((card) => {
        const box = card.getBoundingClientRect();
        return event.clientY < box.top + box.height / 2;
      });
      return { column: lane.id, index: before === -1 ? candidates.length : before };
    }
    return undefined;
  }

  private stopEdgeScroll(): void {
    if (this.edgeFrame !== undefined) cancelAnimationFrame(this.edgeFrame);
    this.edgeFrame = undefined;
  }

  private previewPointer(drag: Drag, bounds?: Bounds): void {
    const target = drag.point && this.pointerTarget(drag.point, drag.move, bounds);
    if (target) {
      const changed =
        target.column !== drag.move.target.column || target.index !== drag.move.target.index;
      drag.move.target = target;
      if (changed) this.say(this.t('destinationLabel'), drag.move);
      this.mark(drag.move, false);
    } else {
      this.clearMarker();
    }
  }

  private scrollAtEdge = (): void => {
    this.edgeFrame = undefined;
    const drag = this.drag;
    const point = drag?.point;
    if (!drag || !point) return;
    const region = this.scrollRegion();
    if (!region || !inside(point, region.bounds)) return;
    let movedX = false;
    let movedY = false;
    for (const { element, edges, horizontal, vertical } of region.scrollers) {
      if (!inside(point, edges)) continue;
      if (horizontal && !movedX) {
        const previous = element.scrollLeft;
        element.scrollLeft += edgeDelta(point.clientX, edges.left, edges.right);
        movedX = element.scrollLeft !== previous;
      }
      if (vertical && !movedY) {
        const previous = element.scrollTop;
        element.scrollTop += edgeDelta(point.clientY, edges.top, edges.bottom);
        movedY = element.scrollTop !== previous;
      }
      if (movedX && movedY) break;
    }
    if (!movedX && !movedY) return;
    this.previewPointer(drag);
    this.edgeFrame = requestAnimationFrame(this.scrollAtEdge);
  };

  @Listen('pointermove')
  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    if (!drag.active) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      drag.active = true;
      this.pickup(drag.move);
    }
    drag.point = { clientX: event.clientX, clientY: event.clientY };
    this.previewPointer(drag);
    this.edgeFrame ??= requestAnimationFrame(this.scrollAtEdge);
  }

  @Listen('pointerup')
  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;
    if (event.pointerId !== drag?.id) return;
    const target = drag.active && this.pointerTarget(event, drag.move);
    if (!target) {
      this.cancel();
      return;
    }
    this.clearDrag();
    drag.move.target = target;
    this.finish(drag.move);
  }

  @Listen('pointercancel')
  @Listen('lostpointercapture')
  protected onPointerCancel(event: PointerEvent): void {
    if (event.pointerId === this.drag?.id) this.cancel();
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: BoardText): string {
    this.localized ??= localizer(this.host, 'ki-board');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-board');
    return [
      <section key="lanes" part="lanes" aria-label={this.t('label')}>
        {this.columns ? (
          this.columns.map((column) => (
            <ki-board-column
              key={column.id}
              columnId={column.id}
              label={column.label}
              wipLimit={column.wipLimit ?? -1}
              addable={column.addable ?? false}
            >
              {this.cards
                ?.filter((card) => card.column === column.id)
                .map((card) => (
                  <ki-board-card key={card.id} cardId={card.id} heading={card.title}>
                    {card.labels?.map((label) => (
                      <ki-badge key={label} slot="labels" size="xs">
                        {label}
                      </ki-badge>
                    ))}
                    {card.description}
                    {card.assignee && (
                      <ki-avatar
                        slot="assignee"
                        size="xxs"
                        label={card.assignee}
                        initials={card.initials ?? ''}
                      />
                    )}
                  </ki-board-card>
                ))}
            </ki-board-column>
          ))
        ) : (
          <slot />
        )}
      </section>,
      <span key="status" part="status" role="status">
        {this.announcement}
      </span>,
    ];
  }
}
