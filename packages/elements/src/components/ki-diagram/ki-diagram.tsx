import '../../../icons/download.js';
import { Component, Element, h, Prop, State } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { authoredText } from '../../utils/authored-text';

import { resolveHeadingLevel } from '../../utils/heading-level';
import { type DiagramLayout, layoutDiagram } from './diagram-layout';
import { MAX_SOURCE, parseDiagram } from './diagram-parser';
import { diagramSvg, downloadDiagram, serializeDiagram } from './diagram-svg';

export type KiDiagramView = 'diagram' | 'source';

interface SaveContext {
  save?: ((svg: string) => void) | null;
}

function sourcePreview(source: string): string {
  return source
    .slice(0, 2048)
    .replace(/[\ud800-\udbff]$/u, '')
    .split(/\r\n?|\n/u, 32)
    .join('\n');
}

/**
 * Draws a flowchart, sequence or state diagram from a bounded subset of Mermaid text.
 *
 * @whenToUse explain a process, interaction sequence or state machine with a
 * labeled drawing, copyable source and SVG download. Use flowchart TD,
 * flowchart LR, sequenceDiagram or stateDiagram-v2. Supply source, heading
 * and description. Keep the source plain text.
 * @whenNotToUse for interactive graph editing, numeric charts, or diagrams
 * that need Mermaid scripting, styling directives or other diagram types.
 * @slot - Plain diagram text used when source is unset. Escape markup in HTML.
 * @part frame - Card surface and its border radius and padding.
 * @part header - Heading, description and view selector.
 * @part heading - Visible image heading.
 * @part description - Visible image description.
 * @part viewport - Keyboard-scrollable drawing area.
 * @part diagram - The SVG image.
 * @part source - Frame containing the copyable source text.
 * @part error - Inline error alert.
 * @part footer - Row containing the download action.
 */
// Shadow DOM scopes the image's accessible name and description to each instance.
@Component({
  tag: 'ki-diagram',
  styleUrl: 'ki-diagram.css',
  shadow: true,
})
export class KiDiagram {
  @Element() private readonly host!: HTMLElement;

  /**
   * Diagram source. If unset, direct text nodes supply the source in authored HTML.
   * @catalogRequired
   */
  @Prop() source?: string;

  /**
   * Required visible heading and accessible image name.
   * @catalogRequired
   */
  @Prop() heading?: string;

  /**
   * Native heading level for the surrounding outline. Unsupported values use 3.
   * @minimum 2
   * @maximum 6
   */
  @Prop() headingLevel = 3;

  /**
   * Required visible description and accessible image description.
   * @catalogRequired
   */
  @Prop() description?: string;

  /** Visible view. The reflected value updates when a reader selects a view. */
  @Prop({ mutable: true, reflect: true }) view: KiDiagramView = 'diagram';

  /** Accessible name of the view selector. */
  @Prop() viewLabel = 'Show';

  /** Text of the choice that shows the drawing. */
  @Prop() diagramLabel = 'Diagram';

  /** Text of the choice that shows the original source. */
  @Prop() sourceLabel = 'Source';

  /** Text of the SVG download action. */
  @Prop() downloadLabel = 'Download SVG';

  /** Accessible name of the source copy action. */
  @Prop() copyLabel = 'Copy source';

  /** Announcement after copying the source. */
  @Prop() copiedLabel = 'Copied';

  /** Announcement when copying the source fails. */
  @Prop() copyErrorLabel = "Couldn't copy source";

  /** Error shown when diagram syntax is unsupported or incomplete. */
  @Prop() invalidSourceLabel = 'Unsupported or incomplete diagram syntax.';

  /** Line-number label for a syntax error. Use {line} for the one-based line number. */
  @Prop() errorLineLabel = 'Line {line}';

  /** Error shown when the source exceeds the overall input limit. */
  @Prop() sourceLimitLabel = 'The diagram source is too long.';

  /** Error shown when the heading or description is blank. */
  @Prop() missingMetadataLabel = 'Provide a diagram heading and description.';

  @State() private authoredSource = '';
  @State() private saveFile: SaveContext['save'];

  private observer: MutationObserver | undefined;
  private cached?: { source: string; layout?: DiagramLayout; errorLine?: number };

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.readSource();
    // An embedding surface can supply its own file-saving service, or
    // explicitly disable saving. An ordinary page uses the browser download.
    const detail: SaveContext = {};
    this.host.dispatchEvent(
      new CustomEvent('ki-diagram-save-context', { bubbles: true, composed: true, detail }),
    );
    this.saveFile = detail.save;
    this.observer = new MutationObserver(this.readSource);
    this.observer.observe(this.host, { childList: true, characterData: true, subtree: true });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.observer = undefined;
  }

  private readonly readSource = (): void => {
    this.authoredSource = Array.from(this.host.childNodes, authoredText).join('');
  };

  private getDrawing(source: string) {
    if (this.cached?.source !== source) {
      const result = parseDiagram(source);
      this.cached = result.ok
        ? { source, layout: layoutDiagram(result.diagram) }
        : { source, errorLine: result.line };
    }
    return this.cached;
  }

  private readonly changeView = ({ detail }: CustomEvent<{ value: string }>): void => {
    if (detail.value === 'diagram' || detail.value === 'source') this.view = detail.value;
  };

  private readonly download = (): void => {
    const svg = this.host.shadowRoot?.querySelector<SVGSVGElement>('svg[part="diagram"]');
    if (!svg || this.saveFile === null) return;
    const text = serializeDiagram(svg);
    if (this.saveFile) this.saveFile(text);
    else downloadDiagram(svg.ownerDocument, text);
  };

  render() {
    const text = localizer(this.host, 'ki-diagram');
    const heading = this.heading?.trim() ?? '';
    const description = this.description?.trim() ?? '';
    const source = this.source ?? this.authoredSource;
    const { layout, errorLine } = this.getDrawing(source);
    const level = resolveHeadingLevel(this.host.getAttribute('heading-level'), this.headingLevel);
    const oversized = source.length > MAX_SOURCE;
    const complete = Boolean(heading && description);
    const drawing = complete ? layout : undefined;
    const showSource = !drawing || this.view === 'source';
    // Reach the scrolling drawing with the keyboard, including in browsers without auto-tabindex.
    const focusability = { tabindex: '0' };
    const error = !complete
      ? text('missingMetadataLabel', this.missingMetadataLabel)
      : errorLine === 0
        ? text('sourceLimitLabel', this.sourceLimitLabel)
        : text('invalidSourceLabel', this.invalidSourceLabel);

    return (
      <div part="frame">
        <div part="header">
          <div class="heading-group">
            {heading && h(`h${String(level)}`, { id: 'heading', part: 'heading' }, heading)}
            {description && (
              <p id="description" part="description">
                {description}
              </p>
            )}
          </div>
          {drawing && (
            <ki-segmented-control
              label={text('viewLabel', this.viewLabel)}
              size="xs"
              value={showSource ? 'source' : 'diagram'}
              onKi-change={this.changeView}
            >
              <ki-segment value="diagram">{text('diagramLabel', this.diagramLabel)}</ki-segment>
              <ki-segment value="source">{text('sourceLabel', this.sourceLabel)}</ki-segment>
            </ki-segmented-control>
          )}
        </div>
        {drawing ? (
          <div
            part="viewport"
            role="region"
            aria-label={heading}
            dir="ltr"
            {...focusability}
            hidden={showSource}
          >
            {diagramSvg(drawing, heading, description)}
          </div>
        ) : (
          <div part="error" role="alert">
            <strong>{error}</strong>
            {complete && errorLine ? (
              <span>
                {text('errorLineLabel', this.errorLineLabel).replace('{line}', String(errorLine))}
              </span>
            ) : null}
          </div>
        )}
        {showSource && (
          <ki-code-block
            part="source"
            label={[text('sourceLabel', this.sourceLabel), heading].filter(Boolean).join(' · ')}
            copyLabel={text('copyLabel', this.copyLabel)}
            copiedLabel={text('copiedLabel', this.copiedLabel)}
            copyErrorLabel={text('copyErrorLabel', this.copyErrorLabel)}
            copyable={!oversized}
            wrap
          >
            {oversized ? sourcePreview(source) : source}
          </ki-code-block>
        )}
        {oversized && (
          <div part="footer">
            <ki-copy-button
              size="xs"
              value={source}
              label={text('copyLabel', this.copyLabel)}
              copiedLabel={text('copiedLabel', this.copiedLabel)}
              copyErrorLabel={text('copyErrorLabel', this.copyErrorLabel)}
            />
          </div>
        )}
        {drawing && this.saveFile !== null && (
          <div part="footer">
            <ki-button size="xs" variant="quaternary" type="button" onClick={this.download}>
              <ki-icon slot="start" name="download" aria-hidden="true" />
              {text('downloadLabel', this.downloadLabel)}
            </ki-button>
          </div>
        )}
      </div>
    );
  }
}
