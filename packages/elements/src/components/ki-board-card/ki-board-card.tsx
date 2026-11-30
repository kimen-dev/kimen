import '../../../icons/ellipsis.js';
import '../../../icons/grip-vertical.js';

import { Component, Element, Prop, State, h } from '@stencil/core';
import type { BoardMenuRequest } from '../ki-board/ki-board';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';

/**
 * A work item with keyboard, drag, and menu movement controls.
 *
 * @whenToUse Place a work item inside a ki-board-column.
 * @whenNotToUse For a standalone container or a regular list item.
 * @slot - Visible content. Supply the card title here when the heading prop is absent.
 * @slot labels - Badges that categorize the item.
 * @slot assignee - Avatar or other assignee information.
 * @part heading - Work item title.
 * @part card - Card surface.
 * @part handle - Drag and keyboard movement control.
 */
@Component({ tag: 'ki-board-card', styleUrl: 'ki-board-card.css', shadow: true })
export class KiBoardCard {
  /** Stable application ID. In HTML, the host id also works. @catalogRequired */
  @Prop({ reflect: true }) cardId?: string;

  @Element() private host!: HTMLElement;

  /** Visible card title and movement control name. @catalogRequired */
  @Prop() heading?: string;

  /** Localized keyboard and pointer handle name. */
  @Prop() moveLabel = 'Move {card}';

  /** Localized keyboard instructions. */
  @Prop() instructionsLabel =
    'Use Space to pick up, arrows to choose a position, Space to drop, or Escape to cancel.';

  /** Localized menu trigger and popover label. */
  @Prop() menuLabel = 'Move to: {card}';

  /** Localized message when there are no other positions. */
  @Prop() noMovesLabel = 'No other positions';

  @State() private content = '';
  @State() private menu?: BoardMenuRequest;
  private popover: HTMLKiPopoverElement | undefined;

  componentWillLoad(): void {
    this.readContent();
  }

  private readContent = (): void => {
    this.content = Array.from(this.host.childNodes)
      .filter((node) => !(node instanceof globalThis.Element && node.hasAttribute('slot')))
      .map((node) => node.textContent ?? '')
      .join('')
      .trim();
  };

  private choices = (): void => {
    const request: BoardMenuRequest = { choices: [] };
    this.host.dispatchEvent(
      new CustomEvent('ki-board-menu', { detail: request, bubbles: true, composed: true }),
    );
    this.menu = request;
  };

  render() {
    const title = this.heading?.trim() ? this.heading.trim() : this.content;
    const menuLabel = this.menuLabel.replaceAll('{card}', title);
    return (
      <article part="card">
        <div class="top">
          <button
            type="button"
            part="handle"
            aria-label={this.moveLabel.replaceAll('{card}', title)}
            aria-describedby="instructions"
            aria-keyshortcuts="Space Enter ArrowLeft ArrowRight ArrowUp ArrowDown Escape"
            tabIndex={0}
            onKeyDown={startKeyboardPress}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
          >
            <ki-icon name="grip-vertical" size="inherit" />
          </button>
          <div class="content">
            {this.heading && <span part="heading">{this.heading}</span>}
            <slot onSlotchange={this.readContent} />
          </div>
          <ki-icon-button
            id="move"
            size="xs"
            variant="quaternary"
            label={menuLabel}
            onClick={this.choices}
          >
            <ki-icon name="ellipsis" />
          </ki-icon-button>
        </div>
        <div class="meta">
          <slot name="labels" />
          <slot name="assignee" />
        </div>
        <span hidden id="instructions">
          {this.instructionsLabel}
        </span>
        <ki-popover
          for="move"
          label={menuLabel}
          ref={(element) => {
            this.popover = element;
          }}
        >
          {this.menu?.choices.length
            ? this.menu.choices.map((choice) => (
                <ki-button
                  key={`${choice.column}:${String(choice.index)}`}
                  size="sm"
                  variant="quaternary"
                  type="button"
                  onClick={() => {
                    if (this.popover) this.popover.open = false;
                    this.host.shadowRoot?.querySelector<HTMLElement>('[part="handle"]')?.focus();
                    this.menu?.commit?.(choice);
                  }}
                >
                  {choice.label}
                </ki-button>
              ))
            : this.noMovesLabel}
        </ki-popover>
      </article>
    );
  }
}
