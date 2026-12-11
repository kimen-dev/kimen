import '../../../icons/history.js';
import '../../../icons/rotate-ccw.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State } from '@stencil/core';
import { restoreTarget } from './ki-checkpoint.behavior';
import { localizer, watchLocale } from '../../utils/locale';

type CheckpointText = 'cancelLabel' | 'confirmationLabel' | 'restoreLabel';

/**
 * A named conversation checkpoint with optional confirmed restoration.
 * @whenToUse Offer a restore point between turns when an assistant changes files or application state.
 * @whenNotToUse Represent a branch of a message or the undo stack of an editor.
 * @part row - Checkpoint row.
 * @part label - Checkpoint text and time.
 * @part line - Decorative rules beside the checkpoint.
 * @slot details - Application-supplied descriptions of the changes restoration will undo.
 * @catalogAction ki-restore
 */
@Component({ tag: 'ki-checkpoint', styleUrl: 'ki-checkpoint.css', shadow: true })
export class KiCheckpoint {
  @Element() private readonly host!: HTMLElement;

  /**
   * Name of the point in conversation history.
   * @catalogRequired
   */
  @Prop() label!: string;

  /** Human-readable checkpoint time. */
  @Prop() time?: string;

  /** Checkpoint identifier delivered with a confirmed restore request. Defaults to the element ID. */
  @Prop() checkpointId?: string;

  /** Show the Restore action when a checkpoint identifier is available. */
  @Prop() restorable = false;

  /** Visible Restore action label. */
  @Prop() restoreLabel = 'Restore';

  /** Accessible name of the modal decision. */
  @Prop() confirmationLabel = 'Restore this checkpoint?';

  /** Visible Cancel action label. */
  @Prop() cancelLabel = 'Cancel';

  /** Description of what restoration changes. */
  @Prop() consequence?: string;

  /** Application-provided restoration result, announced politely when it changes. */
  @Prop() resultLabel?: string;

  /** Requests restoration after explicit approval. The application performs the restore. */
  @Event({ eventName: 'ki-restore', cancelable: false })
  kiRestore!: EventEmitter<{ id: string }>;

  @State() private confirming = false;

  private dialog: HTMLKiDialogElement | undefined;

  private readonly close = (): void => {
    void this.dialog?.close();
    this.confirming = false;
  };

  private get restoreTarget(): string {
    return restoreTarget(this.restorable, this.checkpointId ?? this.host.id);
  }

  private readonly restore = (event: CustomEvent): void => {
    event.stopPropagation();
    const id = this.restoreTarget;
    if (!this.confirming || !id) return;
    this.close();
    this.kiRestore.emit({ id });
  };

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: CheckpointText): string {
    this.localized ??= localizer(this.host, 'ki-checkpoint');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-checkpoint');
    const target = this.restoreTarget;
    return (
      <div part="row">
        <span part="line" aria-hidden="true" />
        <span part="label" role="separator" aria-label={this.label}>
          <ki-icon name="history" size="sm" aria-hidden="true" />
          <span dir="auto">{this.label}</span>
          {this.time && <time>{this.time}</time>}
        </span>
        {target && (
          <ki-button
            size="xs"
            variant="quaternary"
            type="button"
            onClick={() => {
              this.confirming = true;
            }}
          >
            <ki-icon slot="start" name="rotate-ccw" />
            {this.t('restoreLabel')}
          </ki-button>
        )}
        <span part="line" aria-hidden="true" />
        <span class="sr-only" role="status">
          {this.resultLabel}
        </span>
        <ki-dialog
          heading={this.t('confirmationLabel')}
          open={this.confirming && !!target}
          ref={(element) => {
            this.dialog = element;
          }}
          onKi-close={(event) => {
            event.stopPropagation();
            this.confirming = false;
          }}
        >
          {this.confirming && target && (
            <ki-confirmation
              heading={this.label}
              action={target}
              approveLabel={this.t('restoreLabel')}
              denyLabel={this.t('cancelLabel')}
              tone="danger"
              {...(this.consequence ? { consequence: this.consequence } : {})}
              onKi-approve={this.restore}
              onKi-deny={(event) => {
                event.stopPropagation();
                this.close();
              }}
            >
              <slot name="details" />
            </ki-confirmation>
          )}
        </ki-dialog>
      </div>
    );
  }
}
