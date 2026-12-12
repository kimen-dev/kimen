import { Component, Element, type EventEmitter, Event, h, Prop, State } from '@stencil/core';

import { localizer, watchLocale } from '../../utils/locale';
import { codeBlockName, resolveHighlights, tokenizeCode } from './ki-code-block.behavior';

const DEFAULT_LABEL = 'Code';

/**
 * Presents source code with a named header, syntax colors, line controls and
 * clipboard feedback.
 *
 * @whenToUse display a multiline example, generated code or a tool result that
 * readers should be able to inspect and copy.
 * @whenNotToUse when the reader should edit the source or when the code belongs
 * inline in a sentence. Use an editor or a native inline code element.
 * @slot - Literal source text. Escape markup in HTML or supply a text node.
 * @part figure - Framed surface around the snippet.
 * @part header - Caption containing the language, filename and copy control.
 * @part scroll - Native scroll area of the code; a Tab stop only when the code overflows.
 * @part code - The monospaced source and its optional gutter.
 */
@Component({
  tag: 'ki-code-block',
  styleUrl: 'ki-code-block.css',
  shadow: true,
})
export class KiCodeBlock {
  @Element() private readonly host!: HTMLElement;

  /**
   * Language label and grammar: JavaScript, TypeScript, JSON or Gherkin (English and Spanish).
   * Gherkin inks: `--ki-code-keyword` for keywords and pipes, `--ki-code-comment` for comments,
   * `--ki-code-function` for tags, `--ki-code-string` for quoted text, doc strings and table cells,
   * and `--ki-code-number` for placeholders.
   */
  @Prop() language?: string;

  /** File name shown in the header beside the language. */
  @Prop() filename?: string;

  /** Hide the caption. An enabled copy button stays above the source. */
  @Prop() headerHidden = false;

  /** Show decorative one-based line numbers. */
  @Prop() lineNumbers = false;

  /** Comma-separated lines or inclusive ranges, for example `"3,5-7"`. */
  @Prop() highlight?: string;

  /** Soft-wrap long lines within the available width. */
  @Prop() wrap = false;

  /** Show the copy control. Set `copyable="false"` in HTML to hide it. */
  @Prop() copyable = true;

  /** Host clipboard writer. Set as a property. Defaults to the browser Clipboard API. Throw or reject to report failure. */
  @Prop({ attribute: null }) writeClipboard?: (value: string) => void | Promise<void>;

  /** Figure and scroll area label when there is no language or filename. */
  @Prop() label?: string = DEFAULT_LABEL;

  /** Localizable prefix for the accessible description of highlighted lines. */
  @Prop() highlightLabel = 'Highlighted lines';

  /** Accessible name of the copy button. */
  @Prop() copyLabel = 'Copy code';

  /** Polite announcement after a successful clipboard write. */
  @Prop() copiedLabel = 'Copied';

  /** Polite announcement after a failed clipboard write. */
  @Prop() copyErrorLabel = "Couldn't copy";

  /** Emitted after a successful clipboard write. Detail is `{ value: string }` with the exact copied source. */
  @Event({ bubbles: true, cancelable: false, composed: true, eventName: 'ki-copy' })
  kiCopy!: EventEmitter<{ value: string }>;

  /** Emitted when copying fails. Detail is `null`. */
  @Event({ bubbles: true, cancelable: false, composed: true, eventName: 'ki-copy-error' })
  kiCopyError!: EventEmitter<void>;

  @State() private source = '';
  // Without layout (server rendering, before the first measure) the area
  // stays reachable, so a long snippet is never stranded.
  @State() private scrollable = true;
  private sourceObserver: MutationObserver | undefined;
  private scrollArea: HTMLElement | undefined;
  private scrollObserver: ResizeObserver | undefined;
  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.readSource();
    this.sourceObserver ??= new MutationObserver(this.readSource);
    this.sourceObserver.observe(this.host, { characterData: true, childList: true, subtree: true });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.sourceObserver?.disconnect();
    this.sourceObserver = undefined;
    this.scrollObserver?.disconnect();
    this.scrollObserver = undefined;
    this.scrollArea = undefined;
  }

  // The scroll area is a Tab stop only while its content overflows: a short
  // snippet has nothing to scroll, and a page of them had a stop for each.
  private readonly connectScrollArea = (area?: HTMLElement): void => {
    if (area === this.scrollArea) return;
    this.scrollObserver?.disconnect();
    this.scrollArea = area;
    if (!area || typeof ResizeObserver === 'undefined') return;
    this.scrollObserver = new ResizeObserver(this.measureScrollArea);
    this.scrollObserver.observe(area);
    if (area.firstElementChild) this.scrollObserver.observe(area.firstElementChild);
  };

  private readonly measureScrollArea = (): void => {
    const area = this.scrollArea;
    if (!area) return;
    const scrollable = area.scrollWidth > area.clientWidth || area.scrollHeight > area.clientHeight;
    if (scrollable !== this.scrollable) this.scrollable = scrollable;
  };

  private readonly readSource = (): void => {
    this.source = this.host.textContent || '';
  };

  private readonly handleCopy = (event: CustomEvent<{ value: string }>): void => {
    this.kiCopy.emit(event.detail);
  };

  private readonly handleCopyError = (event: CustomEvent<void>): void => {
    this.kiCopyError.emit(event.detail);
  };

  render() {
    const text = localizer(this.host, 'ki-code-block');
    const metadata = [this.language?.trim(), this.filename?.trim()].filter(Boolean);
    const defaultLabel = text('label', DEFAULT_LABEL);
    const label = this.label === undefined ? undefined : text('label', this.label);
    const fallback = label?.trim() ?? '';
    const caption = metadata.join(' · ') || fallback || defaultLabel;
    const name = codeBlockName(this.language, this.filename, label, defaultLabel);
    const Header = this.headerHidden ? 'div' : 'figcaption';
    const lines = tokenizeCode(this.source, this.language);
    const gutterWidth = `${String(String(lines.length).length)}ch`;
    const highlights = resolveHighlights(this.highlight, lines.length);
    const description = highlights.map(({ start, end }) =>
      start === end ? String(start) : [start, end].join('–'),
    );
    // A scroll area with something to scroll must be reachable by Tab.
    const focusability = this.scrollable ? { tabindex: '0' } : {};
    let rangeIndex = 0;
    let range = highlights[rangeIndex];

    // Direct names avoid Gecko's cached ariaLabelledByElements reflection.
    return (
      <figure key="figure" part="figure" aria-label={name}>
        {(!this.headerHidden || this.copyable) && (
          <Header
            key="header"
            {...(this.headerHidden ? { class: 'copy-only' } : { part: 'header' })}
          >
            {!this.headerHidden && <bdi key="caption">{caption}</bdi>}
            {this.copyable && (
              <ki-copy-button
                key="copy"
                size="xs"
                variant="quaternary"
                value={this.source}
                {...(this.writeClipboard ? { writeClipboard: this.writeClipboard } : {})}
                label={text('copyLabel', this.copyLabel)}
                copiedLabel={text('copiedLabel', this.copiedLabel)}
                copyErrorLabel={text('copyErrorLabel', this.copyErrorLabel)}
                onKi-copy={this.handleCopy}
                onKi-copy-error={this.handleCopyError}
              />
            )}
          </Header>
        )}
        <pre
          key="scroll"
          part="scroll"
          role="group"
          aria-label={name}
          ref={this.connectScrollArea}
          aria-describedby={description.length ? 'highlights' : undefined}
          {...focusability}
          dir="ltr"
        >
          <code
            key="code"
            part="code"
            style={{ '--_line-number-width': gutterWidth }}
            data-wrap={this.wrap ? '' : undefined}
          >
            {lines.map((line, index) => {
              const number = index + 1;
              if (range && number > range.end) {
                rangeIndex += 1;
                range = highlights[rangeIndex];
              }

              return (
                <span
                  key={number}
                  class="line"
                  data-highlighted={range && number >= range.start ? '' : undefined}
                >
                  {this.lineNumbers && (
                    <span class="line-number" aria-hidden="true">
                      {number}
                    </span>
                  )}
                  <span class="line-text">
                    {line.map(({ text, kind }) =>
                      kind ? <span class={`syntax-${kind}`}>{text}</span> : text,
                    )}
                  </span>
                  {number < lines.length ? '\n' : null}
                </span>
              );
            })}
          </code>
        </pre>
        {description.length > 0 && (
          <span key="highlights" id="highlights" hidden>
            {text('highlightLabel', this.highlightLabel)}: {description.join(', ')}
          </span>
        )}
      </figure>
    );
  }
}
