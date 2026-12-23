import '../../../icons/chevron-down.js';
import { Component, Element, h, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { offendingScheme } from '../../utils/url-scheme';
import { type KiStackFrameLocation, parseStackTrace } from './ki-stack-trace.model';

/**
 * Reads and copies Node stack traces with project frames visible first.
 *
 * @whenToUse display error context with optional file and line links owned by the application.
 * @whenNotToUse render general terminal output or parse source code.
 * @part trace - Stack trace container.
 * @part frames - Ordered trace lines.
 * @part disclosure - Control revealing internal frames.
 */
@Component({ tag: 'ki-stack-trace', styleUrl: 'ki-stack-trace.css', shadow: true })
export class KiStackTrace {
  @Element() private readonly host!: HTMLElement;

  /**
   * The original Node stack trace as plain text.
   * @catalogRequired
   */
  @Prop() trace = '';

  /** Host-only callback creating a source viewer URL for a parsed file and line. */
  @Prop() resolveFrameHref?: (frame: KiStackFrameLocation) => string | undefined;

  /** Accessible label of the stack and frame list. */
  @Prop() label = 'Stack trace';

  /** Accessible copy action name. */
  @Prop() copyLabel = 'Copy stack trace';

  /** Feedback after copying. */
  @Prop() copiedLabel = 'Copied';

  /** Feedback when copying fails. */
  @Prop() copyErrorLabel = 'Could not copy the stack trace';

  /** Expand action. The frame count replaces {count}. */
  @Prop() showInternalLabel = 'Show {count} internal frames';

  /** Collapse action. */
  @Prop() hideInternalLabel = 'Hide internal frames';

  @State() private expanded = false;

  @Watch('trace')
  protected resetDisclosure(): void {
    this.expanded = false;
  }

  private readonly toggle = (): void => {
    this.expanded = !this.expanded;
  };

  private unwatchLocale: (() => void) | undefined;

  // Private: a public lifecycle method would change the frozen root signature.
  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-stack-trace');
    // WebKit removes list semantics when CSS removes the markers.
    const listRole = 'list';
    const frames = parseStackTrace(this.trace);
    const folded = frames.filter((frame) => frame.internal).length;
    if (!frames.length) return null;
    return (
      <section part="trace" aria-label={text('label', this.label)}>
        <ki-copy-button
          size="sm"
          label={text('copyLabel', this.copyLabel)}
          value={this.trace}
          copiedLabel={text('copiedLabel', this.copiedLabel)}
          copyErrorLabel={text('copyErrorLabel', this.copyErrorLabel)}
        />
        <ol part="frames" role={listRole} aria-label={text('label', this.label)}>
          {frames.map((frame, index) => {
            if (frame.internal && !this.expanded) return null;
            const candidate = frame.location
              ? this.resolveFrameHref?.(frame.location)?.trim()
              : undefined;
            const href = candidate && offendingScheme(candidate) === null ? candidate : undefined;
            return (
              <li key={index} class={{ internal: frame.internal }}>
                {href
                  ? [frame.before, <ki-link href={href}>{frame.label}</ki-link>, frame.after]
                  : frame.raw}
              </li>
            );
          })}
        </ol>
        {folded > 0 && (
          <button
            part="disclosure"
            type="button"
            tabIndex={0}
            aria-expanded={String(this.expanded)}
            onClick={this.toggle}
            onKeyDown={startKeyboardPress}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
          >
            <ki-icon name="chevron-down" aria-hidden="true" size="sm" />
            {this.expanded
              ? text('hideInternalLabel', this.hideInternalLabel)
              : (folded === 1 && this.showInternalLabel === 'Show {count} internal frames'
                  ? text('showInternalLabelOne', 'Show {count} internal frame')
                  : text('showInternalLabel', this.showInternalLabel)
                ).replace('{count}', String(folded))}
          </button>
        )}
      </section>
    );
  }
}
