import '../../../icons/chevron-left.js';
import '../../../icons/chevron-right.js';
import '../../../icons/code.js';
import '../../../icons/download.js';
import '../../../icons/maximize-2.js';
import { Component, type EventEmitter, Event, Prop, h } from '@stencil/core';

export type KiArtifactView = 'preview' | 'code';

export interface KiArtifactAction {
  heading: string;
  kind: string;
  version: number;
}

function previewUrl(source: string | undefined): string | undefined {
  if (!source) return undefined;
  try {
    const url = new URL(source);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Frame a versioned artifact with preview, original source and host actions.
 *
 * @whenToUse present a generated page, document, chart or component that has revisions.
 * @whenNotToUse present a short source snippet or a file without preview controls.
 * @slot preview - Application-authored preview content used in place of URL or text.
 * @part frame - The outer artifact surface.
 * @part header - Type, title, version and controls.
 * @part body - The preview or code pane.
 */
@Component({ tag: 'ki-artifact', styleUrl: 'ki-artifact.css', shadow: true })
export class KiArtifact {
  /**
   * Artifact title displayed in the header and used to name the region.
   * @catalogRequired
   */
  @Prop() heading = '';

  /** Visible artifact type, such as HTML, Markdown or Chart. Also hints at the source grammar. */
  @Prop() kind = '';

  /** Selected revision, starting at one. Changing revision asks the host to replace the content. */
  @Prop({ mutable: true }) version = 1;

  /** Number of available revisions. */
  @Prop() versions = 1;

  /** Pane currently visible. */
  @Prop({ mutable: true }) view: KiArtifactView = 'preview';

  /**
   * Optional HTTPS URL for a sandboxed preview.
   * @format url
   */
  @Prop() src?: string;

  /**
   * Original source text, displayed literally in code and fallback preview.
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

  /** Message when the selected pane has no supplied content. */
  @Prop() emptyLabel = 'No content available';

  /** Emitted when a reader chooses another revision. Supply updated content for that revision. */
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

  private revision(version: number): KiArtifactAction {
    return { heading: this.heading, kind: this.kind, version };
  }

  private chooseVersion(version: number): void {
    this.version = version;
    this.kiVersionChange.emit(this.revision(version));
  }

  render() {
    const name = this.heading || this.label;
    const count = Number.isFinite(this.versions) ? Math.max(1, Math.floor(this.versions)) : 1;
    const version = Number.isFinite(this.version)
      ? Math.min(count, Math.max(1, Math.floor(this.version)))
      : 1;
    const code = this.view === 'code';
    const source = previewUrl(this.src);
    const versionText = this.versionLabel
      .replaceAll('{version}', String(version))
      .replaceAll('{versions}', String(count));
    // The native scrollable region must be reachable by keyboard.
    const focusability = { tabindex: '0' };
    return (
      <section part="frame" aria-label={name}>
        <header part="header">
          <span class="tile" aria-hidden="true">
            <ki-icon name="code" />
          </span>
          <div class="identity">
            <bdi>{name}</bdi>
            <span class="meta">
              {this.kind && <bdi>{this.kind}</bdi>}
              <span role="status" aria-atomic="true">
                {versionText}
              </span>
            </span>
          </div>
          <ki-segmented-control
            size="xs"
            label={this.viewLabel}
            value={code ? 'code' : 'preview'}
            onKi-change={(event) => {
              event.stopPropagation();
              this.view = event.detail.value === 'code' ? 'code' : 'preview';
            }}
          >
            <ki-segment value="preview">{this.previewLabel}</ki-segment>
            <ki-segment value="code">{this.codeLabel}</ki-segment>
          </ki-segmented-control>
          {count > 1 && (
            <span class="controls">
              <ki-icon-button
                size="sm"
                variant="quaternary"
                label={this.previousLabel}
                disabled={version <= 1}
                onClick={() => {
                  this.chooseVersion(version - 1);
                }}
              >
                <ki-icon name="chevron-left" />
              </ki-icon-button>
              <ki-icon-button
                size="sm"
                variant="quaternary"
                label={this.nextLabel}
                disabled={version >= count}
                onClick={() => {
                  this.chooseVersion(version + 1);
                }}
              >
                <ki-icon name="chevron-right" />
              </ki-icon-button>
            </span>
          )}
          <span class="controls">
            {this.srcdoc !== undefined && (
              <ki-copy-button
                size="sm"
                label={this.copyLabel}
                value={this.srcdoc}
                copiedLabel={this.copiedLabel}
                copyErrorLabel={this.copyErrorLabel}
                onKi-copy={(event) => {
                  event.stopPropagation();
                  this.kiCopy.emit({ ...this.revision(version), value: event.detail.value });
                }}
              />
            )}
            <ki-icon-button
              size="sm"
              variant="quaternary"
              label={this.downloadLabel}
              onClick={() => this.kiDownload.emit(this.revision(version))}
            >
              <ki-icon name="download" />
            </ki-icon-button>
            <ki-icon-button
              size="sm"
              variant="quaternary"
              label={this.openLabel}
              onClick={() => this.kiOpen.emit(this.revision(version))}
            >
              <ki-icon name="maximize-2" />
            </ki-icon-button>
          </span>
        </header>
        <div part="body">
          {code ? (
            this.srcdoc === undefined ? (
              <p>{this.emptyLabel}</p>
            ) : (
              <ki-code-block
                label={this.codeLabel}
                language={this.kind}
                headerHidden
                copyable={false}
                lineNumbers
              >
                {this.srcdoc}
              </ki-code-block>
            )
          ) : (
            <slot name="preview">
              {source ? (
                <iframe
                  title={`${this.previewLabel} · ${name}`}
                  src={source}
                  sandbox=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ) : this.srcdoc === undefined ? (
                <p>{this.emptyLabel}</p>
              ) : (
                <pre role="region" aria-label={this.previewLabel} {...focusability} dir="ltr">
                  {this.srcdoc}
                </pre>
              )}
            </slot>
          )}
        </div>
      </section>
    );
  }
}
