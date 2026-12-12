import '../../../icons/search.js';
import {
  Build,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { resolveOverlayAnchor } from '../../utils/anchored-overlay';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { offendingScheme } from '../../utils/url-scheme';
import type { KiAudio } from '../ki-audio/ki-audio';
import {
  currentCue,
  type KiTranscriptSegment,
  parseWebVtt,
  transcriptSegments,
} from './ki-transcript.model';

import {
  transcriptCopyText,
  transcriptCueAction,
  transcriptMatches,
} from './ki-transcript.playback';

const timelineEvents = ['timeupdate', 'seeking', 'loadedmetadata', 'emptied'];

/**
 * An ordered, searchable transcript synchronized to a recording.
 *
 * @whenToUse pair an audio or video recording with text readers can explore and copy.
 * @whenNotToUse closed captions over a video or a conversation thread.
 * @catalogAction ki-seek
 * @part panel - Outer transcript surface.
 * @part toolbar - Heading, search and copy tools.
 * @part list - Ordered list of cues.
 * @part cue - One cue, including a timestamp and optional speaker.
 * @part time - Timestamp or keyboard-operable seek control.
 */
@Component({ tag: 'ki-transcript', styleUrl: 'ki-transcript.css', shadow: true })
export class KiTranscript {
  @Element() host!: HTMLElement;

  /**
   * ID of a same-root ki-audio or ki-video. Video uses its authored native video.
   * @format idref
   */
  @Prop({ attribute: 'for' }) target?: string;

  /**
   * Ordered cue data with times in seconds. HTML accepts a JSON array.
   * @attributeType string
   */
  @Prop({ attribute: 'segments' }) segments?: readonly KiTranscriptSegment[] | string;

  /**
   * WebVTT source. Offline surfaces require inline segments.
   * @format url
   */
  @Prop() src?: string;

  /** Offer a search field for speaker names and words. */
  @Prop() searchable = false;

  /** Visible heading and cue list name. */
  @Prop() heading = 'Transcript';

  /** Accessible search field name. */
  @Prop() searchLabel = 'Search the transcript';

  /** Search placeholder. */
  @Prop() searchPlaceholderLabel = 'Search';

  /** Accessible cue action name. The timestamp replaces {time}. */
  @Prop() seekLabel = 'Play from {time}';

  /** Accessible copy action name. */
  @Prop() copyLabel = 'Copy transcript';

  /** Feedback after copying. */
  @Prop() copiedLabel = 'Copied';

  /** Feedback when copying fails. */
  @Prop() copyErrorLabel = 'Could not copy the transcript';

  /** Status when the transcript has no cues. */
  @Prop() emptyLabel = 'No transcript available';

  /** Status when nothing matches the current search. */
  @Prop() noResultsLabel = 'No matching transcript segments';

  /** Status while loading WebVTT. */
  @Prop() loadingLabel = 'Loading transcript';

  /** Status when a WebVTT resource cannot be read. */
  @Prop() errorLabel = 'Could not load the transcript';

  /** Reports a cue the reader chose and the requested time in seconds. */
  @Event({ eventName: 'ki-seek', cancelable: false })
  seeked!: EventEmitter<{ time: number }>;

  @State() private cues: readonly KiTranscriptSegment[] = [];
  @State() private activeCue: KiTranscriptSegment | undefined;
  @State() private query = '';
  @State() private sourceState: 'idle' | 'loading' | 'error' = 'idle';
  @State() private player:
    | (HTMLElement & Pick<KiAudio, 'getCurrentTime' | 'seek'>)
    | HTMLVideoElement
    | undefined;

  private binding: MutationObserver | undefined;
  private sourceRequest?: AbortController;
  private request = 0;
  private seconds = -1;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    if (Build.isBrowser) {
      this.binding = new MutationObserver(this.bindPlayer);
      this.binding.observe(this.host.getRootNode(), {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['id', 'slot'],
      });
      this.bindPlayer();
    }
    void this.loadCues();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.binding?.disconnect();
    this.binding = undefined;
    this.sourceRequest?.abort();
    this.unbindPlayer();
  }

  // Direct custom elements can receive prop writes before Stencil enables ordinary watchers.
  @Watch('target', { immediate: true })
  protected targetChanged(): void {
    if (this.binding) this.bindPlayer();
  }

  @Watch('segments', { immediate: true })
  @Watch('src', { immediate: true })
  protected async loadCues(): Promise<void> {
    if (Build.isBrowser && !this.binding) return;
    this.sourceRequest?.abort();
    this.sourceState = 'idle';
    const inline = transcriptSegments(this.segments);
    this.setCues(inline ?? []);
    const url = this.src?.trim();
    if (inline || !url) return;
    if (offendingScheme(url) !== null) {
      this.sourceState = 'error';
      return;
    }
    this.sourceState = 'loading';
    if (!Build.isBrowser) return;
    const controller = new AbortController();
    this.sourceRequest = controller;
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        credentials: 'omit',
        redirect: 'error',
      });
      if (!response.ok) throw new Error(String(response.status));
      const source = await response.text();
      if (!controller.signal.aborted) this.setCues(parseWebVtt(source));
    } catch {
      if (!controller.signal.aborted) this.sourceState = 'error';
    } finally {
      if (!controller.signal.aborted && this.sourceState === 'loading') this.sourceState = 'idle';
    }
  }

  @Watch('searchable')
  protected clearSearch(visible: boolean): void {
    if (!visible) this.query = '';
  }

  private setCues(cues: readonly KiTranscriptSegment[]): void {
    this.cues = cues;
    this.activeCue = currentCue(cues, this.seconds);
  }

  private readonly bindPlayer = (): void => {
    const target = this.target && resolveOverlayAnchor(this.host, this.target);
    const player =
      target && target.localName === 'ki-audio'
        ? (target as HTMLElement & Pick<KiAudio, 'getCurrentTime' | 'seek'>)
        : target && target.localName === 'ki-video'
          ? (target.querySelector<HTMLVideoElement>(
              ':scope > video:not([slot]), :scope > video[slot=""]',
            ) ?? undefined)
          : undefined;
    if (player === this.player) return;
    this.unbindPlayer();
    this.player = player;
    for (const event of timelineEvents) player?.addEventListener(event, this.syncTime);
    this.syncTime();
  };

  private unbindPlayer(): void {
    this.request += 1;
    for (const event of timelineEvents) this.player?.removeEventListener(event, this.syncTime);
    this.player = undefined;
    this.seconds = -1;
    this.activeCue = undefined;
  }

  private readonly syncTime = (): void => {
    const player = this.player;
    const request = ++this.request;
    if (player instanceof HTMLVideoElement) this.setTime(player.currentTime);
    else if (player?.getCurrentTime) {
      void player.getCurrentTime().then((time) => {
        if (request === this.request) this.setTime(time);
      });
    }
  };

  private setTime(time: number): void {
    this.seconds = time;
    this.activeCue = currentCue(this.cues, time);
  }

  private async seek(detail: { time: number }): Promise<void> {
    const player = this.player;
    if (player instanceof HTMLVideoElement) player.currentTime = detail.time;
    else if (player?.seek) await player.seek(detail.time);
    if (this.player === player) this.syncTime();
    this.seeked.emit(detail);
  }

  private readonly search = (event: globalThis.Event): void => {
    this.query = (event.currentTarget as HTMLKiInputElement).value;
  };

  render() {
    const text = localizer(this.host, 'ki-transcript');
    // WebKit removes list semantics when CSS removes the markers.
    const listRole = 'list';
    const matches = transcriptMatches(this.cues, this.query);
    const copy = transcriptCopyText(this.cues);
    const status =
      this.sourceState === 'loading'
        ? text('loadingLabel', this.loadingLabel)
        : this.sourceState === 'error'
          ? text('errorLabel', this.errorLabel)
          : this.cues.length === 0
            ? text('emptyLabel', this.emptyLabel)
            : !matches.length
              ? text('noResultsLabel', this.noResultsLabel)
              : '';
    return (
      <section
        part="panel"
        aria-label={text('heading', this.heading)}
        aria-busy={this.sourceState === 'loading' ? 'true' : undefined}
      >
        <div part="toolbar">
          <strong>{text('heading', this.heading)}</strong>
          {this.searchable && (
            <ki-input
              type="search"
              size="sm"
              label={text('searchLabel', this.searchLabel)}
              labelHidden
              placeholder={text('searchPlaceholderLabel', this.searchPlaceholderLabel)}
              value={this.query}
              onInput={this.search}
            >
              <ki-icon slot="start" name="search" />
            </ki-input>
          )}
          {copy && (
            <ki-copy-button
              size="sm"
              label={text('copyLabel', this.copyLabel)}
              value={copy}
              copiedLabel={text('copiedLabel', this.copiedLabel)}
              copyErrorLabel={text('copyErrorLabel', this.copyErrorLabel)}
            />
          )}
        </div>
        <div class="status" role="status">
          {status}
        </div>
        {matches.length > 0 && (
          <ol part="list" role={listRole} aria-label={text('heading', this.heading)}>
            {matches.map((cue, index) => {
              const { time, label, seek } = transcriptCueAction(
                cue,
                text('seekLabel', this.seekLabel),
              );
              const initials = cue.speaker
                ?.trim()
                .split(/\s+/u)
                .slice(0, 2)
                .map((word) => Array.from(word)[0])
                .join('');
              return (
                <li
                  part="cue"
                  key={[cue.start, cue.end, index].join(':')}
                  aria-current={cue === this.activeCue ? 'true' : undefined}
                >
                  {this.player ? (
                    <button
                      part="time"
                      type="button"
                      tabIndex={0}
                      dir="ltr"
                      aria-label={label}
                      onClick={() => {
                        void this.seek(seek);
                      }}
                      onKeyDown={startKeyboardPress}
                      onKeyUp={releaseKeyboardPress}
                      onBlur={endKeyboardPress}
                    >
                      {time}
                    </button>
                  ) : (
                    <span part="time" dir="ltr">
                      {time}
                    </span>
                  )}
                  {initials && <ki-avatar size="xs" initials={initials} aria-hidden="true" />}
                  <div class="words">
                    {cue.speaker && <strong>{cue.speaker}</strong>}
                    <p>{cue.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    );
  }
}
