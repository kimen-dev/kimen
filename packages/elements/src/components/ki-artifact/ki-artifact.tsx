import '../../../icons/chevron-left.js';
import '../../../icons/chevron-right.js';
import '../../../icons/code.js';
import '../../../icons/chart-column.js';
import '../../../icons/download.js';
import '../../../icons/maximize-2.js';
import {
  Component,
  Element,
  type EventEmitter,
  Event,
  Listen,
  Prop,
  State,
  h,
} from '@stencil/core';
import { artifactPreviewUrl } from '../../utils/url-scheme';
import { inlinePreview } from './inline-preview';
import { localizer, watchLocale } from '../../utils/locale';

export type KiArtifactView = 'preview' | 'code';

export interface KiArtifactAction {
  heading: string;
  kind: string;
  version: number;
}

interface DisplayedRevision extends KiArtifactAction {
  src: string | undefined;
  srcdoc: string | undefined;
  subtitle: string | undefined;
}

type ArtifactText =
  | 'codeLabel'
  | 'copiedLabel'
  | 'copyErrorLabel'
  | 'copyLabel'
  | 'downloadLabel'
  | 'emptyLabel'
  | 'label'
  | 'nextLabel'
  | 'openLabel'
  | 'previewLabel'
  | 'previousLabel'
  | 'versionLabel'
  | 'viewLabel';

/**
 * Frame a versioned artifact with preview, original source and host actions.
 *
 * @whenToUse present a generated page, document, chart or component that has revisions.
 * @whenNotToUse present a short source snippet or a file without preview controls.
 * @slot before-download - Application-authored action before Download.
 * @slot after-download - Application-authored action after Download.
 * @slot preview - Application-authored preview content used in place of the iframe.
 * @part frame - The outer artifact surface.
 * @part header - Type, title, version and controls.
 * @part body - The preview or code pane.
 */
@Component({
  tag: 'ki-artifact',
  styleUrls: ['../../utils/preview-toggle.css', 'ki-artifact.css'],
  shadow: true,
})
export class KiArtifact {
  /**
   * Artifact title displayed in the header and used to name the region.
   * @catalogRequired
   */
  @Prop() heading = '';

  /** Visible artifact type, such as HTML, Markdown or Chart. Also hints at the source grammar. */
  @Prop() kind = '';

  /** Optional supporting context displayed below the heading. */
  @Prop() subtitle?: string;

  /** Displayed revision, starting at one. Set it with or after the requested revision's content. */
  @Prop() version = 1;

  /** Number of available revisions. */
  @Prop() versions = 1;

  /** Pane currently visible. */
  @Prop({ mutable: true }) view: KiArtifactView = 'preview';

  /**
   * Optional absolute HTTPS URL without credentials for a sandboxed preview.
   * @format url
   */
  @Prop() src?: string;

  /**
   * Original source displayed literally in Code and as sandboxed, offline HTML in Preview.
   * @format text
   */
  @Prop() srcdoc?: string;

  /** Localized name when the artifact has no heading. */
  @Prop() label = 'Artifact';

  /** Accessible name of the view selector. */
  @Prop() viewLabel = 'Show';

  /** Label of the preview option and prefix of the iframe title. */
  @Prop() previewLabel = 'Preview';

  /** Label of the source option. */
  @Prop() codeLabel = 'Code';

  /** Revision announcement template. Use {version} and {versions} for the numbers. */
  @Prop() versionLabel = 'Version {version} of {versions}';

  /** Name of the previous revision control. */
  @Prop() previousLabel = 'Previous version';

  /** Name of the next revision control. */
  @Prop() nextLabel = 'Next version';

  /** Name of the clipboard control. */
  @Prop() copyLabel = 'Copy code';

  /** Clipboard success announcement. */
  @Prop() copiedLabel = 'Copied';

  /** Clipboard failure announcement. */
  @Prop() copyErrorLabel = "Couldn't copy";

  /** Name of the download control. */
  @Prop() downloadLabel = 'Download';

  /** Name of the open control. */
  @Prop() openLabel = 'Open in a panel';

  /**
   * Use for artifacts with a preview and no source, hiding the view switch
   * and keeping Preview active. Leave false when source inspection is available.
   * @default false
   */
  @Prop() previewOnly = false;

  /**
   * Hide Open when the artifact is already in its final panel or the host has
   * no open action. Leave false when the host can reveal it in another panel.
   * @default false
   */
  @Prop() hideOpen = false;

  /** Message when the selected pane has no supplied content. */
  @Prop() emptyLabel = 'No content available';

  /** Requests a revision. Supply its updated content and set version to commit it. */
  @Event({ eventName: 'ki-version-change', bubbles: true, composed: true, cancelable: false })
  kiVersionChange!: EventEmitter<KiArtifactAction>;

  /** Emitted after source is copied successfully. */
  @Event({ eventName: 'ki-copy', bubbles: true, composed: true, cancelable: false })
  kiCopy!: EventEmitter<KiArtifactAction & { value: string }>;

  /** Emitted when the reader requests a download of the selected revision. */
  @Event({ eventName: 'ki-download', bubbles: true, composed: true, cancelable: false })
  kiDownload!: EventEmitter<KiArtifactAction>;

  /** Emitted when the reader requests opening the selected revision elsewhere. */
  @Event({ eventName: 'ki-open', bubbles: true, composed: true, cancelable: false })
  kiOpen!: EventEmitter<KiArtifactAction>;

  @Element() private readonly host!: HTMLElement;
  @State() private hasPreviewSlot = false;
  @State() private copyAttempt: KiArtifactAction | undefined;
  private copyButton: HTMLKiCopyButtonElement | undefined;
  private previous: HTMLKiIconButtonElement | undefined;
  private next: HTMLKiIconButtonElement | undefined;
  private focusRevision: HTMLKiIconButtonElement | undefined;
  private displayed?: DisplayedRevision;
  private requested: number | undefined;
  private inlineSource?: string;
  private inlineDocument: string | undefined;

  private get versionCount(): number {
    return Number.isFinite(this.versions) ? Math.max(1, Math.floor(this.versions)) : 1;
  }

  componentWillLoad(): void {
    this.hasPreviewSlot = [...this.host.children].some((child) => child.slot === 'preview');
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.copyAttempt = undefined;
  }

  componentWillRender(): void {
    const count = this.versionCount;
    const version = Number.isFinite(this.version)
      ? Math.min(count, Math.max(1, Math.floor(this.version)))
      : 1;
    // The host commits staged content by setting the displayed version.
    if (!this.displayed || this.requested === undefined || this.displayed.version !== version) {
      this.displayed = {
        heading: this.heading,
        kind: this.kind,
        version,
        src: this.src,
        srcdoc: this.srcdoc,
        subtitle: this.subtitle,
      };
      this.requested = undefined;
    }
    const focused = this.host.shadowRoot?.activeElement;
    if (count > 1 && focused) {
      if (version === 1 && focused === this.previous) this.focusRevision = this.next;
      if (version === count && focused === this.next) this.focusRevision = this.previous;
    }
  }

  componentDidRender(): void {
    const target = this.focusRevision;
    this.focusRevision = undefined;
    if (!target) return;
    const button = target.shadowRoot?.querySelector('button');
    if (button && !button.disabled) {
      button.focus();
    } else {
      // With two revisions the opposite control also updates its disabled
      // state. Wait for the child render before moving focus to it.
      requestAnimationFrame(() => {
        if (
          target.isConnected &&
          !target.disabled &&
          (this.host.matches(':focus-within') ||
            this.host.ownerDocument.activeElement === this.host.ownerDocument.body)
        ) {
          target.focus();
        }
      });
    }
  }

  @Listen('click', { capture: true })
  protected captureCopy(event: MouseEvent): void {
    if (this.copyButton && event.composedPath().includes(this.copyButton) && this.displayed) {
      const { heading, kind, version } = this.displayed;
      this.copyAttempt ??= { heading, kind, version };
    }
  }

  private chooseVersion(revision: KiArtifactAction, version: number): void {
    if (version < 1 || version > this.versionCount) return;
    this.requested = version;
    this.kiVersionChange.emit({ ...revision, version });
  }

  private previewDocument(source: string): string {
    if (source !== this.inlineSource) {
      this.inlineDocument = inlinePreview(this.host.ownerDocument, source);
      this.inlineSource = source;
    }
    return this.inlineDocument ?? '';
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: ArtifactText): string {
    this.localized ??= localizer(this.host, 'ki-artifact');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-artifact');
    if (!this.displayed) return;
    const { heading, kind, version, src, srcdoc, subtitle } = this.displayed;
    const revision = { heading, kind, version };
    const name = heading || this.t('label');
    const count = this.versionCount;
    const source = src ? artifactPreviewUrl(src) : undefined;
    const hasInline = Boolean(srcdoc?.trim());
    const hasPreview = this.hasPreviewSlot || source !== undefined || hasInline;
    const code = !this.previewOnly && (this.view === 'code' || !hasPreview);
    const versionText = this.t('versionLabel')
      .replaceAll('{version}', String(version))
      .replaceAll('{versions}', String(count));
    const preview = !code && !this.hasPreviewSlot && (source !== undefined || hasInline);
    return (
      <section part="frame" aria-label={name}>
        <div part="header">
          <span class="tile" aria-hidden="true">
            <ki-icon name={this.previewOnly && kind === 'chart' ? 'chart-column' : 'code'} />
          </span>
          <div class="identity">
            <bdi>{name}</bdi>
            <span class="meta">
              {(subtitle ?? kind) && <bdi>{subtitle ?? kind}</bdi>}
              <span role="status" aria-atomic="true">
                {versionText}
              </span>
            </span>
          </div>
          {hasPreview && !this.previewOnly && (
            <ki-segmented-control
              size="xs"
              label={this.t('viewLabel')}
              value={code ? 'code' : 'preview'}
              onKi-change={(event) => {
                event.stopPropagation();
                this.view = event.detail.value === 'code' ? 'code' : 'preview';
              }}
            >
              <ki-segment value="preview">{this.t('previewLabel')}</ki-segment>
              <ki-segment value="code">{this.t('codeLabel')}</ki-segment>
            </ki-segmented-control>
          )}
          {count > 1 && (
            <span class="controls">
              <ki-icon-button
                size="sm"
                variant="quaternary"
                label={this.t('previousLabel')}
                data-artifact-action="previous"
                disabled={version <= 1}
                ref={(button) => {
                  this.previous = button;
                }}
                onClick={() => {
                  this.chooseVersion(revision, version - 1);
                }}
              >
                <ki-icon name="chevron-left" />
              </ki-icon-button>
              <ki-icon-button
                size="sm"
                variant="quaternary"
                label={this.t('nextLabel')}
                data-artifact-action="next"
                disabled={version >= count}
                ref={(button) => {
                  this.next = button;
                }}
                onClick={() => {
                  this.chooseVersion(revision, version + 1);
                }}
              >
                <ki-icon name="chevron-right" />
              </ki-icon-button>
            </span>
          )}
          <span class="controls">
            {(srcdoc !== undefined || this.copyAttempt) && (
              <span hidden={srcdoc === undefined}>
                <ki-copy-button
                  size="sm"
                  label={this.t('copyLabel')}
                  value={srcdoc ?? ''}
                  copiedLabel={this.t('copiedLabel')}
                  copyErrorLabel={this.t('copyErrorLabel')}
                  ref={(button) => {
                    this.copyButton = button;
                  }}
                  onKi-copy={(event) => {
                    event.stopPropagation();
                    const attempt = this.copyAttempt;
                    this.copyAttempt = undefined;
                    if (attempt) this.kiCopy.emit({ ...attempt, value: event.detail.value });
                  }}
                  onKi-copy-error={() => {
                    this.copyAttempt = undefined;
                  }}
                />
              </span>
            )}
            <slot name="before-download" />
            <ki-icon-button
              size="sm"
              variant="quaternary"
              label={this.t('downloadLabel')}
              data-artifact-action="download"
              onClick={() => this.kiDownload.emit(revision)}
            >
              <ki-icon name="download" />
            </ki-icon-button>
            <slot name="after-download" />
            {!this.hideOpen && (
              <ki-icon-button
                size="sm"
                variant="quaternary"
                label={this.t('openLabel')}
                data-artifact-action="open"
                onClick={() => this.kiOpen.emit(revision)}
              >
                <ki-icon name="maximize-2" />
              </ki-icon-button>
            )}
          </span>
        </div>
        <div part="body">
          <div hidden={code}>
            <slot
              name="preview"
              onSlotchange={(event) => {
                if (event.target instanceof HTMLSlotElement) {
                  this.hasPreviewSlot = event.target.assignedElements().length > 0;
                }
              }}
            >
              {preview && (
                <iframe
                  key={source === undefined ? 'inline' : 'external'}
                  title={`${this.t('previewLabel')} · ${name}`}
                  sandbox=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  {...(source === undefined
                    ? { srcdoc: this.previewDocument(srcdoc ?? '') }
                    : { src: source })}
                />
              )}
            </slot>
          </div>
          {this.previewOnly && !hasPreview && <p>{this.t('emptyLabel')}</p>}
          {code &&
            (srcdoc === undefined ? (
              <p>{this.t('emptyLabel')}</p>
            ) : (
              <ki-code-block
                label={this.t('codeLabel')}
                language={kind}
                headerHidden
                copyable={false}
                lineNumbers
              >
                {srcdoc}
              </ki-code-block>
            ))}
        </div>
      </section>
    );
  }
}
