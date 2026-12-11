import '../../../icons/chevron-down.js';
import '../../../icons/chevron-up.js';

import { Component, Element, Event, Prop, State, Watch, h, type EventEmitter } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { isServer } from '../../utils/is-server';

import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';

import { disclosureCodeLineCount, disclosureLineLimit } from './ki-show-more.expansion';

const DEFAULT_ALL_LINES_LABEL = 'Show all {count} lines';
const DEFAULT_CODE_PREVIEW_LABEL = 'Code preview';

/** The resulting disclosure state. */
export interface KiShowMoreToggleDetail {
  open: boolean;
}

/**
 * Shortens long prose or code in place with a disclosure control.
 *
 * @whenToUse preview long answers, notes or tool output until the reader asks for more.
 * @whenNotToUse hide required instructions or interactive content. Use a disclosure with a heading for rich interactive content.
 * @slot - Noninteractive prose or literal plain text for the code variant.
 * @part content - The clipping boundary.
 * @part body - The full content, including the lines below the fold.
 * @part toggle - The button that expands or collapses the content.
 */
@Component({ tag: 'ki-show-more', styleUrl: 'ki-show-more.css', shadow: true })
export class KiShowMore {
  @Element() private readonly host!: HTMLElement;

  /** Lines shown while collapsed. Defaults to three for prose and six for code. */
  @Prop() lines?: number;

  /** Whether the full content is visible. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Use code for newline-separated text with monospaced styling. */
  @Prop({ reflect: true }) variant: 'text' | 'code' = 'text';

  /** Localized label for expanding prose. */
  @Prop() moreLabel = 'Show more';

  /** Localized label for collapsing the expanded output. */
  @Prop() lessLabel = 'Show less';

  /** Localized label template for expanding code. {count} is the total line count. */
  @Prop() allLinesLabel = DEFAULT_ALL_LINES_LABEL;

  /** Accessible name of the scrollable code preview. */
  @Prop() codePreviewLabel = DEFAULT_CODE_PREVIEW_LABEL;

  /** Reports the open state after the reader activates the toggle. */
  @Event({ eventName: 'ki-toggle', bubbles: true, composed: true, cancelable: false })
  kiToggle!: EventEmitter<KiShowMoreToggleDetail>;

  @State() private overflows = false;
  @State() private lineCount = 0;
  @State() private scrollsInline = false;
  private body: HTMLElement | undefined;
  private clip: HTMLElement | undefined;
  private control: HTMLButtonElement | undefined;
  private observer?: ResizeObserver;
  private contentObserver?: MutationObserver;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.observeBody();
  }

  componentDidLoad(): void {
    this.observeBody();
    this.measure();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.contentObserver?.disconnect();
  }

  @Watch('lines')
  @Watch('variant')
  protected updateOverflow(): void {
    if (this.body) this.observeCodeText();
  }

  private get visibleLines(): number {
    return disclosureLineLimit(this.lines, this.variant);
  }

  private observeBody(): void {
    if (isServer) return;
    if (!this.body) return;
    this.observer ??= new ResizeObserver(this.measure);
    this.observer.observe(this.body);
    if (this.clip) this.observer.observe(this.clip);
    this.observeCodeText();
  }

  private readonly observeCodeText = (): void => {
    this.contentObserver?.disconnect();
    if (this.variant === 'code') {
      this.contentObserver ??= new MutationObserver(this.measure);
      const slot = this.body?.querySelector('slot');
      for (const node of slot?.assignedNodes() ?? []) {
        this.contentObserver.observe(node, { characterData: true, childList: true, subtree: true });
      }
    }
    this.measure();
  };

  private readonly measure = (): void => {
    if (isServer) return;
    const body = this.body;
    if (!body) return;
    if (this.variant === 'code') {
      this.scrollsInline = Boolean(this.clip && this.clip.scrollWidth > this.clip.clientWidth);
      const nodes = body.querySelector('slot')?.assignedNodes() ?? [];
      this.lineCount = disclosureCodeLineCount(
        nodes.map((node) => node.textContent ?? '').join(''),
      );
      this.setOverflow(this.lineCount > this.visibleLines);
      return;
    }
    this.scrollsInline = false;
    const leading = Number.parseFloat(getComputedStyle(body).lineHeight);
    const blockSize = Number.parseFloat(getComputedStyle(body).blockSize);
    this.setOverflow(blockSize > leading * this.visibleLines + 0.5);
  };

  private setOverflow(overflows: boolean): void {
    this.overflows = overflows;
    // ResizeObserver measures before paint. Update the clipping edge and the
    // control in that frame so initial measurement never paints an extra row later.
    if (this.control) this.control.hidden = !overflows;
    this.clip?.classList.toggle('fade', overflows && !this.open && this.variant !== 'code');
  }

  private readonly toggle = (): void => {
    this.open = !this.open;
    this.kiToggle.emit({ open: this.open });
  };

  render() {
    const text = localizer(this.host, 'ki-show-more');
    const code = this.variant === 'code';
    const scrollRegion =
      code && this.scrollsInline
        ? {
            role: 'region',
            'aria-label': text(
              'codePreviewLabel',
              this.codePreviewLabel || DEFAULT_CODE_PREVIEW_LABEL,
            ),
            tabIndex: 0,
          }
        : {};
    const label = this.open
      ? text('lessLabel', this.lessLabel)
      : code
        ? text('allLinesLabel', this.allLinesLabel || DEFAULT_ALL_LINES_LABEL).replace(
            '{count}',
            String(this.lineCount),
          )
        : text('moreLabel', this.moreLabel);
    return (
      <div class="layout" style={{ '--_visible-lines': String(this.visibleLines) }}>
        <div
          part="content"
          id="content"
          {...scrollRegion}
          ref={(el) => {
            this.clip = el;
          }}
          class={{ clamped: !this.open, fade: !this.open && this.overflows && !code }}
        >
          <div
            part="body"
            ref={(body) => {
              this.body = body;
            }}
          >
            <slot onSlotchange={this.observeCodeText} />
          </div>
        </div>
        <button
          type="button"
          ref={(el) => {
            this.control = el;
          }}
          part="toggle"
          hidden={!this.overflows}
          tabIndex={0}
          aria-expanded={String(this.open)}
          aria-controls="content"
          onClick={this.toggle}
          onKeyDown={startKeyboardPress}
          onKeyUp={releaseKeyboardPress}
          onBlur={endKeyboardPress}
        >
          {label}
          <ki-icon name={this.open ? 'chevron-up' : 'chevron-down'} aria-hidden="true" />
        </button>
      </div>
    );
  }
}
