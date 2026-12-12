import '../../../icons/mic.js';
import '../../../icons/square.js';
import {
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { resolveOverlayAnchor } from '../../utils/anchored-overlay';
import { formatPlaybackTime } from '../ki-audio/ki-audio.media';

/** Lifecycle of a dictation operation. */
export type KiVoiceInputState = 'idle' | 'permission' | 'listening' | 'transcribing' | 'denied';

const meterPeaks = [28, 54, 74, 46, 100, 54, 36, 82, 64, 34];

interface Capture {
  events: AbortController;
  stream?: MediaStream;
  recorder?: MediaRecorder;
  timer?: ReturnType<typeof setInterval>;
  limit?: ReturnType<typeof setTimeout>;
}

/**
 * Dictate into a prompt, preview the returned words and edit before sending.
 *
 * @whenToUse offer microphone capture or host-driven dictation for a prompt or note.
 * @whenNotToUse playing an audio file or holding a live voice conversation.
 * @catalogAction ki-record-request
 * @part recording - The recording capsule in the listening state.
 * @part meter - The level display driven by the host.
 * @part status - The live state message.
 */
@Component({ tag: 'ki-voice-input', styleUrl: 'ki-voice-input.css', shadow: true })
export class KiVoiceInput {
  @Element() host!: HTMLElement;

  /** Capture lifecycle. A delegated host sets this as its capture progresses. */
  @Prop({ mutable: true, reflect: true }) state: KiVoiceInputState = 'idle';

  /**
   * ID of the same-root ki-prompt-input receiving returned words.
   * @format idref
   */
  @Prop({ attribute: 'for' }) target?: string;

  /** Local microphone capture, or explicit delegation to the application. */
  @Prop() capture: 'local' | 'host' = 'local';

  /** Maximum recording length in seconds. Zero leaves the duration unlimited.
   * @minimum 0
   */
  @Prop() maxDuration = 0;

  /** Current host-supplied signal level between zero and one.
   * @minimum 0
   * @maximum 1
   */
  @Prop() level = 0;

  /** Elapsed seconds for a host-managed recording.
   * @minimum 0
   */
  @Prop() elapsed = 0;

  /** Returned text to append to the linked prompt. Use deliverTranscript for each capture result. */
  @Prop() transcript?: string;

  /** Name of the action that starts dictation. */
  @Prop() startLabel = 'Start dictation';

  /** Name of the action that ends dictation. */
  @Prop() stopLabel = 'Stop dictation';

  /** Status while requesting microphone permission. */
  @Prop() permissionLabel = 'Requesting microphone access';

  /** Status during dictation. */
  @Prop() listeningLabel = 'Listening';

  /** Status while the host produces a transcript. */
  @Prop() transcribingLabel = 'Transcribing';

  /** Status if microphone permission is denied. */
  @Prop() deniedLabel = 'Microphone access was denied';

  /** Status if the microphone cannot be used. */
  @Prop() unavailableLabel = 'Microphone capture is unavailable';

  /** Status after the returned words are added to the prompt. */
  @Prop() addedLabel = 'Added to prompt';

  /** Accessible name of the recording level measurement. */
  @Prop() levelLabel = 'Microphone level';

  /** A user asks the host to start or stop delegated capture. */
  @Event({ eventName: 'ki-record-request', cancelable: false })
  recordRequest!: EventEmitter<{ action: 'start' | 'stop'; maxDuration: number }>;

  /** Local capture completed. The event delivers the audio Blob to the application. */
  @Event({ eventName: 'ki-recording', cancelable: false })
  recording!: EventEmitter<{ blob: Blob; duration: number }>;

  @State() private seconds = 0;
  @State() private feedback: 'added' | 'unavailable' | undefined;

  private active: Capture | undefined;
  private appliedTranscript: string | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  componentWillLoad(): void {
    this.appendTranscript();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    if (!this.active) return;
    this.releaseCapture(this.active);
    this.state = 'idle';
  }

  @Watch('state')
  protected stopAbandonedCapture(state: KiVoiceInputState): void {
    if (this.active && (state === 'idle' || state === 'denied')) this.releaseCapture(this.active);
  }

  /** Append one capture result and return to idle, even when consecutive results match. */
  @Method()
  deliverTranscript(text: string): Promise<void> {
    this.addWords(text.trim());
    return Promise.resolve();
  }

  @Watch('transcript')
  @Watch('target')
  protected appendTranscript(): void {
    const words = this.transcript?.trim();
    if (!words) {
      this.appliedTranscript = undefined;
      return;
    }
    if (words !== this.appliedTranscript && this.addWords(words)) this.appliedTranscript = words;
  }

  private addWords(words: string): boolean {
    const prompt = this.target && resolveOverlayAnchor(this.host, this.target);
    if (!prompt || prompt.localName !== 'ki-prompt-input') return false;
    this.state = 'idle';
    if (!words) {
      this.feedback = undefined;
      return false;
    }
    const field = prompt as HTMLKiPromptInputElement;
    const existing = field.value ?? '';
    field.value = existing && !/\s$/u.test(existing) ? `${existing} ${words}` : existing + words;
    this.feedback = 'added';
    field.dispatchEvent(new globalThis.Event('input', { bubbles: true, composed: true }));
    return true;
  }

  private get durationLimit(): number {
    return Number.isFinite(this.maxDuration) ? Math.max(this.maxDuration, 0) : 0;
  }

  private readonly activate = (): void => {
    if (this.state === 'permission' || this.state === 'transcribing') return;
    this.feedback = undefined;
    const devices = (navigator as Partial<Navigator>).mediaDevices;
    if (this.state === 'listening') {
      if (this.active) this.stopLocal(this.active);
      else this.recordRequest.emit({ action: 'stop', maxDuration: this.durationLimit });
    } else if (
      this.capture === 'host' ||
      typeof MediaRecorder !== 'function' ||
      typeof devices?.getUserMedia !== 'function'
    ) {
      if (this.capture !== 'host') this.feedback = 'unavailable';
      this.recordRequest.emit({ action: 'start', maxDuration: this.durationLimit });
    } else {
      void this.startLocal(devices);
    }
  };

  private async startLocal(devices: MediaDevices): Promise<void> {
    const capture: Capture = { events: new AbortController() };
    this.active = capture;
    this.state = 'permission';
    try {
      const stream = await devices.getUserMedia({ audio: true });
      if (capture !== this.active) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      capture.stream = stream;
      const recorder = new MediaRecorder(stream);
      capture.recorder = recorder;
      const chunks: Blob[] = [];
      const started = performance.now();
      const elapsed = () => (performance.now() - started) / 1000;
      const options = { signal: capture.events.signal };
      recorder.addEventListener(
        'dataavailable',
        (event: BlobEvent) => {
          if (event.data.size) chunks.push(event.data);
        },
        options,
      );
      recorder.addEventListener(
        'stop',
        () => {
          const duration = elapsed();
          const blob = new Blob(chunks, { type: recorder.mimeType || (chunks[0]?.type ?? '') });
          this.releaseCapture(capture);
          this.state = 'transcribing';
          this.recording.emit({ blob, duration });
        },
        options,
      );
      recorder.addEventListener(
        'error',
        () => {
          this.failCapture(capture);
        },
        options,
      );
      recorder.start();
      this.seconds = 0;
      this.state = 'listening';
      capture.timer = setInterval(() => {
        this.seconds = elapsed();
      }, 250);
      const limit = this.durationLimit;
      if (limit > 0) {
        capture.limit = setTimeout(
          () => {
            this.stopLocal(capture);
          },
          Math.min(limit * 1000, 2147483647),
        );
      }
    } catch (error) {
      const name = error instanceof DOMException ? error.name : '';
      this.failCapture(capture, name === 'NotAllowedError' || name === 'SecurityError');
    }
  }

  private stopLocal(capture: Capture): void {
    if (capture !== this.active || capture.recorder?.state !== 'recording') return;
    this.state = 'transcribing';
    try {
      capture.recorder.stop();
    } catch {
      this.failCapture(capture);
    }
  }

  private failCapture(capture: Capture, denied = false): void {
    if (capture !== this.active) return;
    this.releaseCapture(capture);
    this.state = denied ? 'denied' : 'idle';
    if (!denied) this.feedback = 'unavailable';
  }

  private releaseCapture(capture: Capture): void {
    this.active = undefined;
    clearTimeout(capture.limit);
    clearInterval(capture.timer);
    capture.events.abort();
    for (const track of capture.stream?.getTracks() ?? []) track.stop();
  }

  render() {
    const text = localizer(this.host, 'ki-voice-input');
    const listening = this.state === 'listening';
    const busy = this.state === 'permission' || this.state === 'transcribing';
    const level = Number.isFinite(this.level)
      ? Math.round(Math.max(0, Math.min(1, this.level)) * 100)
      : 0;
    const status = {
      idle:
        this.feedback === 'added'
          ? text('addedLabel', this.addedLabel)
          : this.feedback === 'unavailable'
            ? text('unavailableLabel', this.unavailableLabel)
            : '',
      permission: text('permissionLabel', this.permissionLabel),
      listening: text('listeningLabel', this.listeningLabel),
      transcribing: text('transcribingLabel', this.transcribingLabel),
      denied: text('deniedLabel', this.deniedLabel),
    }[this.state];
    return (
      <div class="voice">
        <div {...(listening ? { part: 'recording' } : {})} class={{ controls: true, listening }}>
          {listening && (
            <span class="reading">
              <span class="dot" aria-hidden="true" />
              <span
                class="meter"
                part="meter"
                role="meter"
                aria-label={text('levelLabel', this.levelLabel)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={level}
              >
                {meterPeaks.map((peak, index) => (
                  <span
                    key={index}
                    class={{ lit: level >= index * 10 + 1 }}
                    style={{ blockSize: `${String(peak)}%` }}
                  />
                ))}
              </span>
              <span class="time" dir="ltr">
                {formatPlaybackTime(this.active ? this.seconds : this.elapsed)}
              </span>
            </span>
          )}
          <ki-icon-button
            key="capture"
            size={listening ? 'sm' : 'lg'}
            variant={listening ? 'primary' : 'secondary'}
            label={
              listening ? text('stopLabel', this.stopLabel) : text('startLabel', this.startLabel)
            }
            loading={busy}
            loadingLabel=""
            onClick={this.activate}
          >
            <ki-icon aria-hidden="true" name={listening ? 'square' : 'mic'} />
          </ki-icon-button>
        </div>
        <span part="status" role="status">
          {status}
        </span>
      </div>
    );
  }
}
