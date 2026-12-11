import '../../../icons/arrow-down.js';

import { Component, Element, h, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { isServer } from '../../utils/is-server';
import {
  conversationAwayFromEnd,
  isAtConversationEnd,
  shouldFollowConversation,
} from './ki-conversation.scroll';

const SCROLL_SETTLE_MS = 150;

/**
 * An accessible chat transcript with optional following as messages arrive.
 *
 * @whenToUse Display chronological user, assistant and event messages. Give
 * the host a block-size constraint to keep scrolling within the transcript.
 * @whenNotToUse Collect input, send messages or present a static sequence of
 * cards. Place the composer outside the transcript.
 *
 * @slot - The chronological transcript, normally ki-message elements.
 * @part log - The named polite live region and keyboard-focusable scrollport.
 * @part messages - The stack of slotted messages inside the scrollport.
 * @part jump - The Jump to latest button shown while following is paused.
 */
@Component({
  tag: 'ki-conversation',
  styleUrl: 'ki-conversation.css',
  shadow: true,
})
export class KiConversation {
  @Element() private readonly host!: HTMLElement;

  /** Accessible name of the transcript. Supply a distinct label when several logs share a page. */
  @Prop() label = 'Conversation';

  /** Follow new or growing messages until the reader scrolls away from the end. */
  @Prop({ reflect: true }) stickToBottom = false;

  /** Visible and accessible label for the control that resumes following. */
  @Prop() jumpLabel = 'Jump to latest';

  @State() private awayFromEnd = false;

  private viewport: HTMLDivElement | undefined;
  private messages: HTMLDivElement | undefined;
  private jump: HTMLElement | undefined;
  private resizeObserver?: ResizeObserver;
  private followedOffset: number | undefined;
  private jumpTarget: number | undefined;
  private jumpTimer: number | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.observeTranscript();
  }

  componentDidLoad(): void {
    this.observeTranscript();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.resizeObserver?.disconnect();
    this.stopTrackingJump();
  }

  @Watch('stickToBottom')
  protected followingChanged(): void {
    this.stopTrackingJump();
    this.setAwayFromEnd(false);
    this.observeTranscript();
  }

  private observeTranscript(): void {
    if (isServer) return;
    this.resizeObserver?.disconnect();
    if (!this.stickToBottom || !this.viewport || !this.messages) return;

    // The stack grows when slotted text wraps, streams, or loads an asset.
    // The viewport also changes when its parent layout or controls resize.
    this.resizeObserver ??= new ResizeObserver(this.followTranscript);
    this.resizeObserver.observe(this.messages);
    this.resizeObserver.observe(this.viewport);
    this.followTranscript();
  }

  private atEnd(viewport: HTMLDivElement): boolean {
    return isAtConversationEnd(viewport.scrollTop, viewport.scrollHeight, viewport.clientHeight);
  }

  private setAwayFromEnd(away: boolean): void {
    if (away === this.awayFromEnd) return;
    if (!away && this.jump?.matches(':focus-within')) {
      this.viewport?.focus({ preventScroll: true });
    }
    this.awayFromEnd = away;
  }

  private followTranscript = (): void => {
    const viewport = this.viewport;
    if (
      !viewport ||
      !shouldFollowConversation(
        this.stickToBottom,
        this.awayFromEnd,
        this.awayFromEnd && this.atEnd(viewport),
        this.jumpTarget !== undefined,
      )
    )
      return;

    this.goToEnd();
  };

  private onScroll = (): void => {
    const viewport = this.viewport;
    if (!this.stickToBottom || !viewport) return;
    if (this.jumpTarget !== undefined) {
      // Finish at the latest message even if the transcript grew during the glide.
      if (this.atEnd(viewport) || viewport.scrollTop >= this.jumpTarget - 1) this.goToEnd();
      else if (!('onscrollend' in viewport)) {
        window.clearTimeout(this.jumpTimer);
        this.jumpTimer = window.setTimeout(this.stopTrackingJump, SCROLL_SETTLE_MS);
      }
      return;
    }
    // A queued scroll can arrive after more text changes the scroll height.
    // Accept the reader's return offset just like an automatic scroll.
    if (!this.awayFromEnd && viewport.scrollTop === this.followedOffset) return;
    const atEnd = this.atEnd(viewport);
    if (atEnd) this.followedOffset = viewport.scrollTop;
    this.setAwayFromEnd(
      conversationAwayFromEnd(this.awayFromEnd, atEnd, viewport.scrollTop, this.followedOffset),
    );
  };

  private stopTrackingJump = (): void => {
    this.jumpTarget = undefined;
    window.clearTimeout(this.jumpTimer);
  };

  private goToEnd(): void {
    const viewport = this.viewport;
    if (!viewport) return;

    this.stopTrackingJump();
    viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'instant' });
    this.followedOffset = viewport.scrollTop;
    this.setAwayFromEnd(false);
  }

  private jumpToEnd = (): void => {
    const viewport = this.viewport;
    if (!viewport) return;
    if (this.atEnd(viewport) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.goToEnd();
      return;
    }
    this.stopTrackingJump();
    this.jumpTarget = viewport.scrollHeight - viewport.clientHeight;
    viewport.scrollTo({ top: this.jumpTarget, behavior: 'smooth' });
  };

  render() {
    const text = localizer(this.host, 'ki-conversation');
    // The named scrollport is a keyboard stop so its native scrolling keys work.
    const scrollFocus = { tabindex: '0' };
    // Explicit keys keep Stencil's automatic key sequence stable for other tags.
    return (
      <div key="transcript" class="transcript">
        <div
          key="log"
          part="log"
          role="log"
          aria-label={text('label', this.label)}
          aria-live="polite"
          {...scrollFocus}
          onScroll={this.onScroll}
          ref={(element) => {
            this.viewport = element;
            element?.addEventListener('scrollend', this.stopTrackingJump);
          }}
        >
          <div
            key="messages"
            part="messages"
            ref={(element) => {
              this.messages = element;
            }}
          >
            <slot key="transcript-slot" />
          </div>
        </div>
        {this.stickToBottom && this.awayFromEnd && (
          <ki-button
            key="jump"
            part="jump"
            type="button"
            variant="secondary"
            size="sm"
            onClick={this.jumpToEnd}
            ref={(element) => {
              this.jump = element;
            }}
          >
            <ki-icon key="jump-icon" name="arrow-down" slot="start" />
            {text('jumpLabel', this.jumpLabel)}
          </ki-button>
        )}
      </div>
    );
  }
}
