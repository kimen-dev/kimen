import '../../../icons/circle-alert.js';
import '../../../icons/download.js';
import '../../../icons/file-text.js';
import '../../../icons/file.js';
import '../../../icons/image.js';
import '../../../icons/music.js';
import '../../../icons/table.js';
import '../../../icons/video.js';
import '../../../icons/x.js';
import { Component, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { offendingScheme } from '../../utils/url-scheme';
import { clampValue } from '../ki-progress/ki-progress.math';
import { fileIcon, formatFileProgress, formatFileSize } from './ki-file-card.format';

export type KiFileCardState = 'ready' | 'uploading' | 'error';
export type KiFileCardAction = 'remove' | 'download' | 'none';
export interface KiFileCardActionDetail {
  action: Exclude<KiFileCardAction, 'none'>;
  name: string;
}

/**
 * A compact attachment with file identity, upload state and an optional action.
 * @whenToUse Show an attached file in a composer or a generated file in a message.
 * @whenNotToUse Pick or validate uploads with ki-file-upload or preview document content.
 * @part card - Attachment enclosure.
 * @part icon - File-type tile or thumbnail.
 * @part name - File name.
 * @part status - Upload and error announcement.
 * @catalogAction ki-file-action
 */
@Component({ tag: 'ki-file-card', styleUrl: 'ki-file-card.css', shadow: true })
export class KiFileCard {
  /**
   * The original file name.
   * @catalogRequired
   */
  @Prop() name = '';

  /** File type or MIME type, displayed alongside size. */
  @Prop() type = '';

  /** Size in bytes. */
  @Prop() size?: number;

  /** Upload state, controlled by the application. */
  @Prop() state: KiFileCardState = 'ready';

  /** Upload percentage from 0 to 100. Omit for indeterminate progress. */
  @Prop() progress?: number;

  /** Which action the card offers. */
  @Prop() action: KiFileCardAction = 'none';

  /**
   * Optional HTTP(S) or relative thumbnail URL.
   * @format url
   */
  @Prop() thumbnail?: string;

  /** Locale for formatting byte counts and percentages. */
  @Prop() locale?: string;

  /** Accessible remove action, followed by the name. */
  @Prop() removeLabel = 'Remove';

  /** Accessible download action, followed by the name. */
  @Prop() downloadLabel = 'Download';

  /** Visible upload status and prefix of the named progress indicator. */
  @Prop() uploadingLabel = 'Uploading';

  /** Visible and announced upload failure. */
  @Prop() errorLabel = 'Upload failed';

  /** Reports a remove or download request. The application performs it. */
  @Event({ eventName: 'ki-file-action', cancelable: false })
  kiFileAction!: EventEmitter<KiFileCardActionDetail>;

  @State() private failedThumbnail: string | undefined;

  @Watch('thumbnail')
  protected resetThumbnail(): void {
    this.failedThumbnail = undefined;
  }

  render() {
    const uploading = this.state === 'uploading';
    const error = this.state === 'error';
    const knownProgress = this.progress !== undefined && Number.isFinite(this.progress);
    const progress = clampValue(this.progress, 100);
    const metadata = [this.type, formatFileSize(this.size, this.locale)]
      .filter(Boolean)
      .join(' · ');
    const source = this.thumbnail;
    const showThumbnail = source && source !== this.failedThumbnail && !offendingScheme(source);
    const action = this.action;
    return (
      <div part="card" role="group" aria-label={this.name} data-error={error ? '' : undefined}>
        <span part="icon" aria-hidden="true">
          {showThumbnail ? (
            <img
              key={source}
              src={source}
              alt=""
              onError={() => {
                this.failedThumbnail = source;
              }}
            />
          ) : (
            <ki-icon name={fileIcon(this.type, this.name)} />
          )}
        </span>
        <div class="content">
          <span part="name" dir="auto">
            {this.name}
          </span>
          {metadata && <span class="metadata">{metadata}</span>}
          <span part="status" role="status" aria-atomic="true">
            {error && <ki-icon name="circle-alert" size="sm" aria-hidden="true" />}
            {error
              ? this.errorLabel
              : uploading
                ? [
                    this.uploadingLabel,
                    knownProgress ? formatFileProgress(progress, this.locale) : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : ''}
          </span>
          {uploading && (
            <ki-progress
              label={`${this.uploadingLabel} ${this.name}`}
              value={progress}
              indeterminate={!knownProgress}
            />
          )}
        </div>
        {(action === 'remove' || action === 'download') && (
          <ki-icon-button
            size="xs"
            variant="quaternary"
            label={`${action === 'remove' ? this.removeLabel : this.downloadLabel} ${this.name}`}
            onClick={() => this.kiFileAction.emit({ action, name: this.name })}
          >
            <ki-icon name={action === 'remove' ? 'x' : 'download'} />
          </ki-icon-button>
        )}
      </div>
    );
  }
}
