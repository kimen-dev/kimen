import '../../../icons/terminal.js';
import { Element, Component, Prop, h } from '@stencil/core';
import { formatLocale } from '../../utils/format-locale';
import { localizer, watchLocale } from '../../utils/locale';
import { ansiLines } from './ansi';

export type KiTerminalStatus = 'running' | 'success' | 'error';

/**
 * Read-only terminal transcript with a command, exit state and ANSI foreground colors.
 *
 * @whenToUse display live or completed output from a build, test or agent command.
 * @whenNotToUse accept shell input or present editable source.
 * @part frame - The transcript surface.
 * @part header - The command, status and copy control.
 * @part output - The focusable scroll region.
 */
@Component({ tag: 'ki-terminal', styleUrl: 'ki-terminal.css', shadow: true })
export class KiTerminal {
  @Element() private readonly host!: HTMLElement;

  /**
   * Command shown in the header and available to copy.
   * @catalogRequired
   */
  @Prop() command = '';

  /** Current execution state. */
  @Prop() status: KiTerminalStatus = 'running';

  /** Numeric exit status, when known. */
  @Prop() exitCode?: number;

  /** Elapsed time in milliseconds. */
  @Prop() duration?: number;

  /** Lines to display. Replace the array to append streaming output. */
  @Prop({ attribute: null }) lines?: readonly string[];

  /** Multiline transcript for HTML and catalog usage. The lines property takes precedence. */
  @Prop() output = '';

  /** Name of the frame. */
  @Prop() label = 'Terminal';

  /** Name of the scrollable transcript. */
  @Prop() outputLabel = 'Output';

  /** Name of the copy control. */
  @Prop() copyLabel = 'Copy command';

  /** Clipboard success announcement. */
  @Prop() copiedLabel = 'Copied';

  /** Clipboard failure announcement. */
  @Prop() copyErrorLabel = "Couldn't copy";

  /** Text for a running command. */
  @Prop() runningLabel = 'Running';

  /** Text for a successful command. */
  @Prop() successLabel = 'Succeeded';

  /** Text for a failed command. */
  @Prop() errorLabel = 'Failed';

  /** Prefix for the numeric exit code. */
  @Prop() exitLabel = 'Exit';

  /** Unit for the displayed duration. */
  @Prop() secondsLabel = 's';

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-terminal');
    const running = this.status !== 'success' && this.status !== 'error';
    const failed = this.status === 'error';
    const state = running
      ? text('runningLabel', this.runningLabel)
      : failed
        ? text('errorLabel', this.errorLabel)
        : text('successLabel', this.successLabel);
    const exit =
      !running && Number.isFinite(this.exitCode)
        ? `${text('exitLabel', this.exitLabel)} ${String(this.exitCode)}`
        : '';
    const duration = this.duration;
    const elapsed =
      !running && duration !== undefined && Number.isFinite(duration) && duration >= 0
        ? `${(Math.round(duration / 10) / 100).toLocaleString(formatLocale(this.host))} ${text('secondsLabel', this.secondsLabel)}`
        : '';
    const lines = ansiLines(this.lines ?? this.output.split(/\r?\n/u));
    // The native scrollable region must be reachable by keyboard.
    const focusability = { tabindex: '0' };
    return (
      <section part="frame" aria-label={text('label', this.label)}>
        <div part="header">
          <ki-icon name="terminal" />
          <bdi>{this.command}</bdi>
          <span role="status" aria-atomic="true">
            <ki-badge size="sm" tone={running ? 'neutral' : failed ? 'danger' : 'success'}>
              {[state, exit, elapsed].filter(Boolean).join(' · ')}
            </ki-badge>
          </span>
          {this.command && (
            <ki-copy-button
              size="xs"
              label={text('copyLabel', this.copyLabel)}
              value={this.command}
              copiedLabel={text('copiedLabel', this.copiedLabel)}
              copyErrorLabel={text('copyErrorLabel', this.copyErrorLabel)}
            />
          )}
        </div>
        <pre
          part="output"
          role="region"
          aria-label={text('outputLabel', this.outputLabel)}
          {...focusability}
          dir="ltr"
        >
          {lines.map((line, index) => (
            <span>
              {line.map(({ text, tone }) => (tone ? <span data-tone={tone}>{text}</span> : text))}
              {index < lines.length - 1 ? '\n' : null}
            </span>
          ))}
        </pre>
      </section>
    );
  }
}
