import '../../../icons/circle-alert.js';
import '../../../icons/download.js';
import '../../../icons/file-text.js';
import '../../../icons/file.js';
import '../../../icons/image.js';
import '../../../icons/music.js';
import '../../../icons/table.js';
import '../../../icons/video.js';
import '../../../icons/x.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { formatLocale } from '../../utils/format-locale';
import { localizer, watchLocale } from '../../utils/locale';
import { offendingScheme } from '../../utils/url-scheme';
import { clampValue } from '../ki-progress/ki-progress.math';
import {
  fileIcon,
  formatFileProgress,
  formatFileSize,
  isImageThumbnailType,
} from './ki-file-card.format';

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
  @Element() private readonly host!: HTMLElement;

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

  /**
   * Image Blob supplied by the application. Takes precedence over `thumbnail`.
   * The card owns the preview URL and falls back to the file icon if it fails.
   * @catalogExclude Local previews are available to application hosts.
   */
  @Prop({ attribute: null }) thumbnailBlob?: Blob | undefined;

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
  @State() private blobUrl: string | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.updateBlobPreview();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.releaseBlobPreview();
  }

  @Watch('thumbnailBlob')
  protected updateBlobPreview(): void {
    this.releaseBlobPreview();
    const blob = this.thumbnailBlob;
    if (!this.host.isConnected || !blob || !isImageThumbnailType(blob.type)) return;
    try {
      this.blobUrl = URL.createObjectURL(blob);
    } catch {
      // The platform may reject a Blob that has no usable image data.
    }
  }

  private releaseBlobPreview(): void {
    if (this.blobUrl === undefined) return;
    URL.revokeObjectURL(this.blobUrl);
    this.blobUrl = undefined;
  }

  @Watch('thumbnail')
  protected resetThumbnail(): void {
    this.failedThumbnail = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-file-card');
    const uploading = this.state === 'uploading';
    const error = this.state === 'error';
    const knownProgress = this.progress !== undefined && Number.isFinite(this.progress);
    const progress = clampValue(this.progress, 100);
    const metadata = [this.type, formatFileSize(this.size, formatLocale(this.host, this.locale))]
      .filter(Boolean)
      .join(' · ');
    const url = this.thumbnail;
    const source =
      this.thumbnailBlob === undefined
        ? url && url !== this.failedThumbnail && !offendingScheme(url)
          ? url
          : undefined
        : this.blobUrl;
    const action = this.action;
    return (
      <div part="card" role="group" aria-label={this.name} data-error={error ? '' : undefined}>
        <span part="icon" aria-hidden="true">
          {source ? (
            <img
              key={source}
              src={source}
              alt=""
              onError={() => {
                if (source === this.blobUrl) this.releaseBlobPreview();
                else if (source === this.thumbnail) this.failedThumbnail = source;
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
              ? text('errorLabel', this.errorLabel)
              : uploading
                ? [
                    text('uploadingLabel', this.uploadingLabel),
                    knownProgress
                      ? formatFileProgress(progress, formatLocale(this.host, this.locale))
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : ''}
          </span>
          {uploading && (
            <ki-progress
              label={`${text('uploadingLabel', this.uploadingLabel)} ${this.name}`}
              value={progress}
              indeterminate={!knownProgress}
            />
          )}
        </div>
        {(action === 'remove' || action === 'download') && (
          <ki-icon-button
            size="xs"
            variant="quaternary"
            label={`${action === 'remove' ? text('removeLabel', this.removeLabel) : text('downloadLabel', this.downloadLabel)} ${this.name}`}
            onClick={() => this.kiFileAction.emit({ action, name: this.name })}
          >
            <ki-icon name={action === 'remove' ? 'x' : 'download'} />
          </ki-icon-button>
        )}
      </div>
    );
  }
}
