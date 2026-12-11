import {
  Component,
  Element,
  Event,
  type EventEmitter,
  Fragment,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { chipControl, isChip, type KiChipType } from '../ki-chip/ki-chip.dom.js';
import { gapPosition } from './ki-chip-group.drag.js';
import { adjacentIndex, positionAnnouncement } from './ki-chip-group.keyboard.js';
import { localizer, watchLocale } from '../../utils/locale';

export interface KiChipReorderDetail {
  value: string;
  fromIndex: number;
  toIndex: number;
}

type ChipGroupText = 'reorderAnnouncement';

/**
 * A named collection of filter, input or assist chips, with optional ordering.
 *
 * @whenToUse label related chips or let people change their reading order.
 * @whenNotToUse choose exactly one option or submit a form value.
 * @slot - Direct ki-chip children in reading order.
 * @part group - The wrapping chip layout.
 */
@Component({ tag: 'ki-chip-group', styleUrl: 'ki-chip-group.css', shadow: true })
export class KiChipGroup {
  @Element() private readonly host!: HTMLElement;

  /** Accessible name for the group or list. */
  @Prop({ reflect: true }) label = '';

  /** Shared chip kind and collection semantics. Input chips are presented as a list. */
  @Prop({ reflect: true }) type: KiChipType = 'filter';

  /** Enables dragging pills into gaps, pointer pick-and-place and Alt+Left/Right. */
  @Prop({ reflect: true }) reorderable = false;

  /**
   * ID of the entry field in the same document or shadow root for focus after the last chip.
   * @format idref
   */
  @Prop({ reflect: true }) focusTarget?: string;

  /** Localized polite message using {label}, {position} and {total}. Position is one-based. */
  @Prop({ reflect: true }) reorderAnnouncement = '{label} moved to position {position} of {total}.';

  /** Emitted after moving a chip. Indices are zero-based positions in the visible chip collection. */
  @Event({ eventName: 'ki-reorder', cancelable: false })
  kiReorder!: EventEmitter<KiChipReorderDetail>;

  @State() private announcement = '';

  private picked: HTMLElement | undefined;
  private dragged: HTMLElement | undefined;
  private marked: HTMLElement | undefined;

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.resetMove();
  }

  @Watch('reorderable')
  protected resetMove(): void {
    this.clearPicked();
    this.handleDragEnd();
  }

  private chips(): HTMLElement[] {
    return Array.from(this.host.children).filter(
      (child): child is HTMLElement => isChip(child) && !child.hidden,
    );
  }

  private eventChip(event: Event): HTMLElement | undefined {
    if (!this.reorderable) {
      return undefined;
    }
    return event
      .composedPath()
      .find(
        (target): target is HTMLElement =>
          isChip(target) && target.parentElement === this.host && !target.hidden,
      );
  }

  private fromHandle(event: Event, chip: HTMLElement): boolean {
    return event
      .composedPath()
      .some(
        (target) =>
          target instanceof HTMLElement &&
          target.getRootNode() === chip.shadowRoot &&
          target.getAttribute('part') === 'drag-handle',
      );
  }

  private clearPicked(): void {
    this.picked?.removeAttribute('data-ki-chip-picked');
    this.picked = undefined;
  }

  private move(source: HTMLElement, target: HTMLElement, after?: boolean): void {
    const chips = this.chips();
    const fromIndex = chips.indexOf(source);
    const targetIndex = chips.indexOf(target);
    const forward = fromIndex < targetIndex;
    const placeAfter = after ?? forward;
    const toIndex = targetIndex + Number(placeAfter) - Number(forward);
    const control = chipControl(source);
    if (
      fromIndex < 0 ||
      targetIndex < 0 ||
      source === target ||
      fromIndex === toIndex ||
      !control
    ) {
      return;
    }
    const label = Array.from(source.childNodes)
      .filter((node) => !(node instanceof globalThis.Element && node.hasAttribute('slot')))
      .map((node) => node.textContent ?? '')
      .join('')
      .trim();
    const active = source.shadowRoot?.activeElement;
    this.host.insertBefore(source, placeAfter ? target.nextSibling : target);
    (active instanceof HTMLElement ? active : control).focus();
    this.announcement = positionAnnouncement(
      this.t('reorderAnnouncement'),
      label,
      toIndex,
      chips.length,
    );
    this.kiReorder.emit({ value: source.getAttribute('value') ?? '', fromIndex, toIndex });
  }

  @Listen('keydown')
  protected handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.clearPicked();
      return;
    }
    const chip = this.eventChip(event);
    if (
      !chip ||
      !chipControl(chip) ||
      event.defaultPrevented ||
      !event.altKey ||
      event.shiftKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
    ) {
      return;
    }
    event.preventDefault();
    this.clearPicked();
    const chips = this.chips();
    const next =
      chips[
        adjacentIndex(
          event.key,
          getComputedStyle(this.host).direction,
          chips.indexOf(chip),
          chips.length,
        )
      ];
    if (next) {
      this.move(chip, next);
    }
  }

  @Listen('click')
  protected handleClick(event: MouseEvent): void {
    const chip = this.eventChip(event);
    const picked = this.picked;
    this.clearPicked();
    if (!chip || !this.fromHandle(event, chip)) {
      return;
    }
    if (picked?.parentElement === this.host) {
      this.move(picked, chip);
    } else {
      this.picked = chip;
      chip.setAttribute('data-ki-chip-picked', '');
    }
  }

  @Listen('dragstart')
  protected handleDragStart(event: DragEvent): void {
    const chip = this.eventChip(event);
    const pill = chip?.shadowRoot?.querySelector<HTMLElement>('[part="chip"]');
    if (!chip || !pill || !pill.draggable || !event.dataTransfer) {
      return;
    }
    if (!event.composedPath().includes(pill) && !this.fromHandle(event, chip)) {
      return;
    }
    this.clearPicked();
    this.dragged = chip;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('application/x-kimen-chip', 'move');
    const { width, height } = chip.getBoundingClientRect();
    event.dataTransfer.setDragImage(chip, width / 2, height / 2);
  }

  private dropPosition(event: DragEvent, source: HTMLElement) {
    const target = this.eventChip(event);
    if (target) {
      const after = Boolean(
        source.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      return { target, after };
    }
    const chips = this.chips();
    const position = gapPosition(
      chips.map((chip) => chip.getBoundingClientRect()),
      event.clientX,
      event.clientY,
      getComputedStyle(this.host).direction === 'rtl',
    );
    return position && { target: chips[position.index], after: position.after };
  }

  private markDrop(target?: HTMLElement, after = false): void {
    if (this.marked !== target) {
      this.marked?.removeAttribute('data-ki-chip-insert');
      this.marked = target;
    }
    target?.setAttribute('data-ki-chip-insert', after ? 'after' : 'before');
  }

  @Listen('dragover', { passive: false })
  protected handleDragOver(event: DragEvent): void {
    if (this.dragged?.parentElement !== this.host) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    const position = this.dropPosition(event, this.dragged);
    this.markDrop(position?.target, position?.after);
  }

  @Listen('dragleave')
  protected handleDragLeave(event: DragEvent): void {
    const next = event.relatedTarget;
    if (
      !(next instanceof Node) ||
      (!this.host.contains(next) && !this.host.shadowRoot?.contains(next))
    ) {
      this.markDrop();
    }
  }

  @Listen('drop', { passive: false })
  protected handleDrop(event: DragEvent): void {
    const source = this.dragged;
    const position =
      source?.parentElement === this.host ? this.dropPosition(event, source) : undefined;
    this.handleDragEnd();
    if (source && position?.target) {
      event.preventDefault();
      this.move(source, position.target, position.after);
    }
  }

  @Listen('dragend')
  protected handleDragEnd(): void {
    this.dragged = undefined;
    this.markDrop();
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: ChipGroupText): string {
    this.localized ??= localizer(this.host, 'ki-chip-group');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-chip-group');
    return (
      <>
        <div
          part="group"
          tabindex={-1}
          role={this.type === 'input' ? 'list' : 'group'}
          aria-label={this.label}
        >
          <slot />
        </div>
        <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {this.announcement}
        </span>
      </>
    );
  }
}
