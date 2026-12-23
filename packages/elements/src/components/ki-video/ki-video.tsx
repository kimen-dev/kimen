import { Build, Component, Element, h, Prop, State } from '@stencil/core';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { localizer, watchLocale } from '../../utils/locale';

/**
 * The media elements a facade holds out of the Tab order, each with the
 * facade holding it and the `tabindex` its consumer wrote (null: none).
 * Module-wide, not per instance: media moved unplayed from one ki-video to
 * another must not hand the second the first one's temporary -1 as the
 * consumer's value, whichever of the two hears its slot change first.
 */
const heldMedia = new WeakMap<HTMLVideoElement, { authored: string | null; owner: object }>();
const serverTabIndex = 'data-ki-ssr-video-tabindex';

function holdOutOfTabOrder(media: HTMLVideoElement, owner: object): void {
  const held = heldMedia.get(media);
  const saved = media.getAttribute(serverTabIndex);
  const authored = held
    ? held.authored
    : saved === null
      ? media.getAttribute('tabindex')
      : saved || null;
  heldMedia.set(media, { authored, owner });
  if (Build.isBrowser) media.removeAttribute(serverTabIndex);
  else media.setAttribute(serverTabIndex, authored ?? '');
  media.setAttribute('tabindex', '-1');
}

/** Gives the media its consumer's tabindex back, if `owner` is the facade holding it. */
function releaseToTabOrder(media: HTMLVideoElement, owner: object): void {
  const held = heldMedia.get(media);
  if (held?.owner !== owner) {
    return;
  }
  heldMedia.delete(media);
  if (held.authored === null) {
    media.removeAttribute('tabindex');
  } else {
    media.setAttribute('tabindex', held.authored);
  }
}

/**
 * A themed video surface: a calm poster facade with exactly one accessible
 * play control over a slotted native `<video>` element. From the first
 * activation on, playback, scrubbing, volume, captions and fullscreen belong
 * to the native player — Kimen ships no custom chrome.
 *
 * @whenToUse playable content the person deliberately chooses to watch —
 * product tours, talks, tutorials, announcements — presented as a poster
 * with one play control. Slot exactly one native `<video>` carrying its own
 * `poster`, sources and `<track>` captions, omit `controls` (the component
 * enables the native chrome the moment the facade yields), and give
 * the control a `label` (required: the accessible name of the play button).
 * @whenNotToUse decorative background or ambient loops (plain CSS and
 * `<video>` are the tool), audio-only recordings (use ki-audio),
 * embeds from streaming platforms that ship their own player chrome (use
 * their embed), or static imagery (use an image, not a video). `autoplay`
 * on the slotted media is unsupported: the facade's contract is that
 * playback begins only by explicit user activation — never on scroll,
 * hover or visibility — so preexisting `autoplay` and `controls` on the
 * slotted media are cleared when it arrives, and any playback already
 * running is paused (the native chrome returns at activation).
 *
 * @slot - Exactly one native `<video>` element carrying its own poster, sources and `<track>` captions.
 *
 * @part frame - The media frame: radius, clipping, the themed surface.
 * @part play - The play control: overlay scrim, glass container and glyph.
 * @part status - Loading or playback failure message.
 */
@Component({
  tag: 'ki-video',
  styleUrl: 'ki-video.css',
  shadow: true,
})
export class KiVideo {
  /**
   * Accessible name of the play control ("Play the product tour"). The
   * control is a real button exposing role button with exactly this name;
   * the frame contributes no role, name or state of its own. Documented as
   * required: no default human-language string is baked in, and an unlabeled
   * control renders but fails the accessibility audit. The label is never
   * rendered visually.
   */
  @Prop() label!: string;

  /** Message shown if the clip fails to load or cannot be played. @default 'Video could not be played' */
  @Prop() errorLabel = 'Video could not be played';

  @State() private failed = false;

  /**
   * Facade state: flips exactly once, on the first activation of
   * the play control, and never back — the facade does not reappear during
   * the session; end-of-media and replay are the native player's states.
   */
  @State() private playing = false;

  @Element() host!: HTMLElement;

  private frame: HTMLDivElement | undefined;

  /** The media this facade holds out of the Tab order, until it plays or leaves. */
  private held: HTMLVideoElement | undefined;

  private readonly setFrameRef = (frame?: HTMLDivElement): void => {
    this.frame = frame;
  };

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    // Media events do not bubble, and a failing <source> fires its error on
    // itself: only capture hears both from here.
    this.host.addEventListener('error', this.syncFailure, true);
    this.host.addEventListener('loadstart', this.clearFailure, true);
    this.host.addEventListener('emptied', this.clearFailure, true);
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.host.removeEventListener('error', this.syncFailure, true);
    this.host.removeEventListener('loadstart', this.clearFailure, true);
    this.host.removeEventListener('emptied', this.clearFailure, true);
  }

  componentDidLoad(): void {
    this.neutralizeSlottedMedia();
    // A source may have failed before this element could hear it. The task
    // lets a resource selection that only just began leave NO_SOURCE.
    if (Build.isBrowser) setTimeout(this.syncFailure);
  }

  /** A new load, as after a change of source, starts without a failure. */
  private readonly clearFailure = (): void => {
    this.failed = false;
  };

  /** A failure is the media's own error, or no source left to try. */
  private readonly syncFailure = (): void => {
    const media = this.slottedMedia();
    this.failed =
      media !== undefined &&
      (media.error !== null || media.networkState === media.NETWORK_NO_SOURCE);
  };

  /** The consumer's media element behind the facade: what the slot assigns. */
  private slottedMedia(): HTMLVideoElement | undefined {
    if (!Build.isBrowser) {
      // Scoped SSR replaces the slot with a marker and relocates its video.
      return (
        this.host.querySelector<HTMLVideoElement>(':scope > video') ??
        this.frame?.querySelector<HTMLVideoElement>(':scope > video') ??
        undefined
      );
    }
    const slot = this.frame?.querySelector('slot');
    const assigned: readonly Element[] = slot?.assignedElements({ flatten: true }) ?? [];
    return assigned.find((element): element is HTMLVideoElement => element.localName === 'video');
  }

  /**
   * The facade owns the pre-activation surface (the play control is the
   * only interactive element) and playback never self-starts,
   * so preexisting `controls` and `autoplay` on the slotted media — common
   * markup, and muted autoplay is broadly permitted — are cleared the
   * moment it arrives, and playback already underway is paused. From the
   * first activation on the media is the native player's and the
   * component never touches it again.
   */
  private readonly neutralizeSlottedMedia = (): void => {
    if (Build.isBrowser && this.frame) setTimeout(this.syncFailure);
    if (this.playing) {
      return;
    }
    const media = this.slottedMedia();
    // Media that left the slot unplayed is its consumer's again.
    if (this.held !== undefined && this.held !== media) {
      releaseToTabOrder(this.held, this);
      this.held = undefined;
    }
    if (!media) {
      return;
    }
    media.autoplay = false;
    media.removeAttribute('autoplay');
    media.controls = false;
    media.removeAttribute('controls');
    // Firefox keeps a <video> in the Tab order even without controls, so Tab
    // would stop on the inert media behind the facade before reaching the
    // play control (S6). It leaves the Tab order until activation, or until
    // it leaves the slot, which gives back whatever tabindex the consumer
    // wrote.
    holdOutOfTabOrder(media, this);
    this.held = media;
    if (Build.isBrowser && !media.paused) {
      media.pause();
    }
  };

  /**
   * First activation (pointer, or Enter/Space via native button semantics):
   * start playback exactly once, enable the native chrome and dismiss the
   * facade. The component only ever initiates from here — no
   * autoplay, no scroll/hover/visibility trigger exists.
   */
  private readonly handleActivate = (): void => {
    if (this.playing) {
      return;
    }
    const media = this.slottedMedia();
    if (!media) {
      // Children other than one native <video> are documented as
      // unsupported: there is no player to hand the surface to, and the
      // component does not attempt to repair foreign markup (spec edge case).
      return;
    }
    this.playing = true;
    // The facade button leaves the Tab order with this activation, ahead of
    // the render the line above schedules: until that render it would still
    // be this element's focus stop, and whoever asks for it on the next
    // keystroke (a ki-dialog wrapping Tab) would send focus to a control
    // that is about to hide — and lose it to the document.
    this.frame?.querySelector('button')?.setAttribute('tabindex', '-1');
    // The native player controls MUST be available from now on (FR-002);
    // everything else on the media element passes through untouched
    // (sources, poster, tracks, events — FR-005).
    media.controls = true;
    releaseToTabOrder(media, this);
    this.held = undefined;
    // The facade button leaves the Tab order as it yields, and focus left on
    // it would fall to the document. The play button is this shadow root's
    // only focusable, so an active element here means the person activated
    // it with focus on it: hand that focus to the native player, focusable
    // now that it carries controls. Activation from anywhere else (a script)
    // leaves focus where it is.
    if (this.host.shadowRoot?.activeElement) {
      media.focus();
    }
    // The play() promise's outcome (source availability, platform policy)
    // belongs to the consumer's element, observable through the native media
    // events they already own (FR-011); the component only initiates, so its
    // own reference must not surface a rejection.
    media.play().catch(() => undefined);
  };

  render() {
    // The facade button stays mounted and yields through a token-driven
    // fade (visibility flips after it, instantly under reduced motion —
    // FR-013): a removed node could never honor a theme's dismissal motion.
    // It leaves the Tab order the moment it yields (handleActivate writes
    // that ahead of this render), not when the fade ends: until then it
    // could still take focus and lose it as it hid.
    const text = localizer(this.host, 'ki-video');
    return [
      <div part="frame" class={{ playing: this.playing }} ref={this.setFrameRef}>
        <slot onSlotchange={this.neutralizeSlottedMedia}></slot>
        <button
          part="play"
          type="button"
          aria-label={this.label}
          tabIndex={this.playing ? -1 : 0}
          onClick={this.handleActivate}
          onKeyDown={startKeyboardPress}
          onKeyUp={releaseKeyboardPress}
          onBlur={endKeyboardPress}
        >
          <span class="control" aria-hidden="true">
            {/* The rounded play glyph occupies 15 by 18 units of its 24-unit viewBox. Its fill
             * inherits the play foreground. */}
            <svg class="glyph" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M7.04 3.21C6.11 2.63 5 3.25 5 4.35L5 19.65C5 20.75 6.11 21.37 7.04 20.79L19.3 13.26C20.23 12.68 20.23 11.32 19.3 10.74L7.04 3.21Z"
              />
            </svg>
          </span>
        </button>
      </div>,
      this.failed && (
        <div key="status" part="status" role="alert">
          {text('errorLabel', this.errorLabel)}
        </div>
      ),
    ];
  }
}
