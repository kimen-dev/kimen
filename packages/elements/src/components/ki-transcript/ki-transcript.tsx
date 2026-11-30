import '../../../icons/search.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { resolveOverlayAnchor } from '../../utils/anchored-overlay';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { offendingScheme } from '../../utils/url-scheme';
import type { KiAudio } from '../ki-audio/ki-audio';
import { formatPlaybackTime } from '../ki-audio/ki-audio.media';
import {
  currentCue,
  type KiTranscriptSegment,
  parseWebVtt,
  transcriptSegments,
} from './ki-transcript.model';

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
   * WebVTT source to load when segments are omitted. Use inline segments in offline MCP Apps.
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

  private binding?: MutationObserver;
  private sourceRequest?: AbortController;
  private request = 0;
  private seconds = -1;

  connectedCallback(): void {
    this.binding = new MutationObserver(this.bindPlayer);
    this.binding.observe(this.host.getRootNode(), {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['id', 'slot'],
    });
    this.bindPlayer();
    void this.loadCues();
  }

  disconnectedCallback(): void {
    this.binding?.disconnect();
    this.sourceRequest?.abort();
    this.unbindPlayer();
  }

  @Watch('target')
  protected targetChanged(): void {
    this.bindPlayer();
  }

  @Watch('segments')
  @Watch('src')
  protected async loadCues(): Promise<void> {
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
    const controller = new AbortController();
    this.sourceRequest = controller;
    this.sourceState = 'loading';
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
    player?.addEventListener('timeupdate', this.syncTime);
    player?.addEventListener('seeking', this.syncTime);
    player?.addEventListener('loadedmetadata', this.syncTime);
    player?.addEventListener('emptied', this.syncTime);
    this.syncTime();
  };

  private unbindPlayer(): void {
    this.request += 1;
    this.player?.removeEventListener('timeupdate', this.syncTime);
    this.player?.removeEventListener('seeking', this.syncTime);
    this.player?.removeEventListener('loadedmetadata', this.syncTime);
    this.player?.removeEventListener('emptied', this.syncTime);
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

  private async seek(time: number): Promise<void> {
    const player = this.player;
    if (player instanceof HTMLVideoElement) player.currentTime = time;
    else if (player?.seek) await player.seek(time);
    if (this.player === player) this.syncTime();
    this.seeked.emit({ time });
  }

  private readonly search = (event: globalThis.Event): void => {
    this.query = (event.currentTarget as HTMLKiInputElement).value;
  };

  render() {
    // WebKit removes list semantics when CSS removes the markers.
    const listRole = 'list';
    const query = this.query.trim().toLocaleLowerCase();
    const matches = this.cues.filter(
      ({ text, speaker }) =>
        !query ||
        text.toLocaleLowerCase().includes(query) ||
        speaker?.toLocaleLowerCase().includes(query),
    );
    const copy = this.cues
      .map(({ start, speaker, text }) =>
        [formatPlaybackTime(start), speaker, text].filter(Boolean).join(' '),
      )
      .join('\n');
    const status =
      this.sourceState === 'loading'
        ? this.loadingLabel
        : this.sourceState === 'error'
          ? this.errorLabel
          : this.cues.length === 0
            ? this.emptyLabel
            : !matches.length
              ? this.noResultsLabel
              : '';
    return (
      <section part="panel" aria-label={this.heading}>
        <div part="toolbar">
          <strong>{this.heading}</strong>
          {this.searchable && (
            <ki-input
              type="search"
              size="sm"
              label={this.searchLabel}
              labelHidden
              placeholder={this.searchPlaceholderLabel}
              value={this.query}
              onInput={this.search}
            >
              <ki-icon slot="start" name="search" />
            </ki-input>
          )}
          {copy && (
            <ki-copy-button
              size="sm"
              label={this.copyLabel}
              value={copy}
              copiedLabel={this.copiedLabel}
              copyErrorLabel={this.copyErrorLabel}
            />
          )}
        </div>
        <div class="status" role="status">
          {status}
        </div>
        {matches.length > 0 && (
          <ol part="list" role={listRole} aria-label={this.heading}>
            {matches.map((cue, index) => {
              const time = formatPlaybackTime(cue.start);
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
                      aria-label={this.seekLabel.replace('{time}', time)}
                      onClick={() => {
                        void this.seek(cue.start);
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
