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

import { keyboardDestination, type BoardPosition } from './ki-board.move';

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
  id: number;
  x: number;
  y: number;
  active: boolean;
  point?: Pick<PointerEvent, 'clientX' | 'clientY'>;
}

export interface BoardChoice extends BoardPosition {
  label: string;
}

export interface BoardMenuRequest {
  choices: BoardChoice[];
  commit?: (choice: BoardChoice) => void;
}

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
  private edgeFrame: number | undefined;
  private fallbackIds = new WeakMap<HTMLElement, string>();
  private fallbackId = 0;

  disconnectedCallback(): void {
    this.cancel();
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
    this.say(this.pickupLabel, move);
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
      this.say(this.cancelLabel, move);
      return;
    }
    const column = destination.id;
    const index = Math.min(
      move.target.index,
      destination.cards.filter((card) => card !== move.card).length,
    );
    if (move.origin.column === column && move.origin.index === index) {
      this.say(this.cancelLabel, move);
      return;
    }
    move.target = { column, index };
    const focusWasOnCard = move.card.matches(':focus-within');
    this.say(this.requestLabel, move);
    this.kiCardMove.emit({ id: move.id, from: move.origin.column, to: column, index });
    if (focusWasOnCard) {
      requestAnimationFrame(() => {
        const active = this.host.ownerDocument.activeElement;
        if (!move.card.matches(':focus-within') && active === this.host.ownerDocument.body) {
          this.lanes()
            .flatMap(({ cards }) => cards)
            .find((card) => this.idOf(card) === move.id)
            ?.shadowRoot?.querySelector<HTMLElement>('[part="handle"]')
            ?.focus();
        }
      });
    }
  }

  private cancel = (): void => {
    this.stopEdgeScroll();
    const move = this.keyboard ?? (this.drag?.active ? this.drag.move : undefined);
    this.keyboard = undefined;
    this.drag = undefined;
    this.clearMarker();
    if (move) {
      move.card.removeAttribute('data-board-picked');
      this.say(this.cancelLabel, move);
    }
  };

  @Listen('keydown')
  protected onKey(event: KeyboardEvent): void {
    const handle = event
      .composedPath()
      .find((node) => node instanceof HTMLElement && node.getAttribute('part') === 'handle');
    if (!handle || event.defaultPrevented) return;
    const candidate = this.start(event);
    if (!candidate) return;
    if (event.key === ' ' || event.key === 'Enter') {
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
      if (event.key === 'Escape') event.preventDefault();
      this.cancel();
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
    this.say(this.destinationLabel, move);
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
        label: this.destinationLabel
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
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      active: false,
    };
    if (event.isTrusted) handle.setPointerCapture(event.pointerId);
  }

  private pointerTarget(
    event: Pick<PointerEvent, 'clientX' | 'clientY'>,
    move: Move,
  ): BoardPosition | undefined {
    const viewport = this.host.shadowRoot?.querySelector('[part="lanes"]')?.getBoundingClientRect();
    if (!viewport || event.clientX < viewport.left || event.clientX > viewport.right)
      return undefined;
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

  private previewPointer(drag: Drag): void {
    const target = drag.point && this.pointerTarget(drag.point, drag.move);
    if (target) {
      const changed =
        target.column !== drag.move.target.column || target.index !== drag.move.target.index;
      drag.move.target = target;
      if (changed) this.say(this.destinationLabel, drag.move);
      this.mark(drag.move, false);
    } else {
      this.clearMarker();
    }
  }

  private scrollAtEdge = (): void => {
    this.edgeFrame = undefined;
    const drag = this.drag;
    const point = drag?.point;
    const lanes = this.host.shadowRoot?.querySelector<HTMLElement>('[part="lanes"]');
    if (!drag || !point || !lanes || lanes.scrollWidth <= lanes.clientWidth) return;
    const { left, right, top, bottom } = lanes.getBoundingClientRect();
    if (point.clientY < top || point.clientY > bottom) return;
    const edge = Math.min(32, lanes.clientWidth / 4);
    const step =
      point.clientX >= left && point.clientX < left + edge
        ? -10
        : point.clientX <= right && point.clientX > right - edge
          ? 10
          : 0;
    if (!step) return;
    const start = lanes.scrollLeft;
    lanes.scrollLeft += step;
    if (start === lanes.scrollLeft) return;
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
    this.stopEdgeScroll();
    this.drag = undefined;
    drag.move.target = target;
    this.finish(drag.move);
  }

  @Listen('pointercancel')
  @Listen('lostpointercapture')
  protected onPointerCancel(event: PointerEvent): void {
    if (event.pointerId === this.drag?.id) this.cancel();
  }

  render() {
    return [
      <section key="lanes" part="lanes" aria-label={this.label}>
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
