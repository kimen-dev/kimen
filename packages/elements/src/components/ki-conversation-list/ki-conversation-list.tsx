import '../../../icons/ellipsis.js';
import '../../../icons/pencil.js';
import '../../../icons/pin.js';
import '../../../icons/search.js';
import '../../../icons/square-pen.js';
import '../../../icons/trash-2.js';
import { Component, Event, type EventEmitter, h, Prop, State } from '@stencil/core';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { arrayData } from '../../utils/array-data';
import { groupConversations, type KiConversationHistoryItem } from './ki-conversation-list.data';

/**
 * Searchable, date-grouped conversation history with item management.
 * @whenToUse Let people find and reopen previous assistant conversations.
 * @whenNotToUse Display messages in a conversation or app-wide destinations.
 * @part history - The navigation enclosure.
 * @part row - A history row.
 * @part group-label - A calendar group caption.
 * @part actions - The head of the history.
 * @catalogAction ki-open-conversation
 */
@Component({ tag: 'ki-conversation-list', styleUrl: 'ki-conversation-list.css', shadow: true })
export class KiConversationList {
  /** Conversations with stable IDs and ISO timestamps or epoch milliseconds. */
  @Prop({ attribute: null }) items?: readonly KiConversationHistoryItem[];

  /** JSON array of conversations for HTML and declarative surfaces. */
  @Prop({ attribute: 'items' }) itemsJson?: string;

  /** ID of the open conversation. */
  @Prop() current?: string;

  /** Include a search field that filters conversation titles. */
  @Prop() searchable = false;

  /** Landmark name and visible heading. */
  @Prop() label = 'Chats';

  /** Date label locale. */
  @Prop() locale?: string;

  /** Caption for pinned conversations. */
  @Prop() pinnedLabel = 'Pinned';

  /** Caption for conversations updated today. */
  @Prop() todayLabel = 'Today';

  /** Caption for conversations updated yesterday. */
  @Prop() yesterdayLabel = 'Yesterday';

  /** Caption for the other conversations from the last seven days. */
  @Prop() recentLabel = 'Previous 7 days';

  /** Text when no conversations match the current search. */
  @Prop() emptyLabel = 'No conversations';

  /** Search field name and placeholder. */
  @Prop() searchLabel = 'Search chats';

  /** Name of the new conversation control. */
  @Prop() newLabel = 'New chat';

  /** Prefix of the options control name, followed by the conversation title. */
  @Prop() optionsLabel = 'Options for';

  /** Name and placeholder for the inline title editor. */
  @Prop() nameLabel = 'Chat name';

  /** Visible rename action label. */
  @Prop() renameLabel = 'Rename';

  /** Visible pin action label. */
  @Prop() pinLabel = 'Pin';

  /** Visible unpin action label. */
  @Prop() unpinLabel = 'Unpin';

  /** Visible delete action label. */
  @Prop() deleteLabel = 'Delete';

  /** Accessible delete confirmation title. */
  @Prop() confirmDeleteLabel = 'Delete this conversation?';

  /** Visible cancel action label. */
  @Prop() cancelLabel = 'Cancel';

  /** Accessible label of an in-progress conversation. */
  @Prop() runningLabel = 'Agent working';

  /** Requests to open a conversation. */
  @Event({ eventName: 'ki-open-conversation', cancelable: false })
  kiOpenConversation!: EventEmitter<{ id: string }>;

  /** Requests a new conversation. */
  @Event({ eventName: 'ki-new-conversation', cancelable: false })
  kiNewConversation!: EventEmitter<void>;

  /** Requests a new title for an existing conversation. */
  @Event({ eventName: 'ki-rename', cancelable: false })
  kiRename!: EventEmitter<{ id: string; title: string }>;

  /** Requests deletion after approval. */
  @Event({ eventName: 'ki-delete', cancelable: false })
  kiDelete!: EventEmitter<{ id: string }>;

  /** Requests a change to the conversation's pinned state. */
  @Event({ eventName: 'ki-pin', cancelable: false })
  kiPin!: EventEmitter<{ id: string; pinned: boolean }>;

  @State() private query = '';
  @State() private renaming: string | undefined;
  @State() private deleting: KiConversationHistoryItem | undefined;

  private focusEditor = false;
  private focusRow: string | undefined;
  private editor: HTMLKiInputElement | undefined;
  private dialog: HTMLKiDialogElement | undefined;
  private readonly rows = new Map<string, HTMLButtonElement>();

  componentDidRender(): void {
    if (this.focusEditor && this.editor) {
      this.focusEditor = false;
      this.editor.focus();
    }
    if (this.focusRow !== undefined) {
      this.rows.get(this.focusRow)?.focus();
      this.focusRow = undefined;
    }
  }

  private finishRename(event: KeyboardEvent, item: KiConversationHistoryItem): void {
    if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return;
    event.preventDefault();
    const title = this.editor?.value.trim();
    this.focusRow = item.id;
    this.renaming = undefined;
    if (event.key === 'Enter' && title && title !== item.title)
      this.kiRename.emit({ id: item.id, title });
  }

  private selectOption(
    event: CustomEvent<{ value: string }>,
    item: KiConversationHistoryItem,
  ): void {
    event.stopPropagation();
    switch (event.detail.value) {
      case 'rename':
        this.focusEditor = true;
        this.renaming = item.id;
        break;
      case 'pin':
        this.kiPin.emit({ id: item.id, pinned: !item.pinned });
        break;
      case 'delete':
        this.deleting = item;
        break;
    }
  }

  private readonly closeConfirmation = (event: CustomEvent): void => {
    event.stopPropagation();
    void this.dialog?.close();
    this.deleting = undefined;
  };

  private readonly confirmDelete = (event: CustomEvent): void => {
    const item = this.deleting;
    this.closeConfirmation(event);
    if (item) this.kiDelete.emit({ id: item.id });
  };

  private row(item: KiConversationHistoryItem, anchor: string) {
    const current = this.current === item.id;
    return (
      <li key={item.id} part="row" data-current={current ? '' : undefined}>
        {this.renaming === item.id ? (
          <ki-input
            key="rename"
            class="row-control"
            size="sm"
            labelHidden
            label={this.nameLabel}
            value={item.title}
            ref={(element) => {
              this.editor = element;
            }}
            onKeyDown={(event) => {
              this.finishRename(event, item);
            }}
          />
        ) : (
          <button
            key="open"
            class="row-control open"
            type="button"
            tabindex={0}
            aria-current={current ? 'page' : undefined}
            onKeyDown={startKeyboardPress}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
            ref={(element) => {
              if (element) this.rows.set(item.id, element);
              else this.rows.delete(item.id);
            }}
            onClick={() => this.kiOpenConversation.emit({ id: item.id })}
          >
            <span class="title" dir="auto">
              {item.title}
            </span>
          </button>
        )}
        {item.running && <ki-spinner size="sm" label={this.runningLabel} />}
        <ki-icon-button
          id={anchor}
          class="options"
          size="xs"
          variant="quaternary"
          label={`${this.optionsLabel} ${item.title}`}
        >
          <ki-icon name="ellipsis" />
        </ki-icon-button>
        <ki-menu
          anchor={anchor}
          placement="bottom-end"
          onKi-select={(event) => {
            this.selectOption(event, item);
          }}
        >
          <ki-menu-item value="rename">
            <ki-icon name="pencil" slot="start" />
            {this.renameLabel}
          </ki-menu-item>
          <ki-menu-item value="pin">
            <ki-icon name="pin" slot="start" />
            {item.pinned ? this.unpinLabel : this.pinLabel}
          </ki-menu-item>
          <ki-menu-item value="delete" tone="danger">
            <ki-icon name="trash-2" slot="start" />
            {this.deleteLabel}
          </ki-menu-item>
        </ki-menu>
      </li>
    );
  }

  render() {
    const groups = groupConversations(
      arrayData(this.items, this.itemsJson),
      this.searchable ? this.query : '',
      new Date(),
      this.locale,
    );
    const listRole = 'list';
    const labels: Record<string, string> = {
      pinned: this.pinnedLabel,
      today: this.todayLabel,
      yesterday: this.yesterdayLabel,
      recent: this.recentLabel,
    };
    return (
      <nav part="history" aria-label={this.label}>
        <div part="actions">
          <strong>{this.label}</strong>
          <ki-icon-button
            size="sm"
            variant="quaternary"
            label={this.newLabel}
            onClick={() => this.kiNewConversation.emit()}
          >
            <ki-icon name="square-pen" />
          </ki-icon-button>
        </div>
        {this.searchable && (
          <ki-input
            type="search"
            size="sm"
            labelHidden
            label={this.searchLabel}
            placeholder={this.searchLabel}
            onInput={(event) => {
              this.query = (event.currentTarget as HTMLKiInputElement).value;
            }}
          >
            <ki-icon name="search" slot="start" />
          </ki-input>
        )}
        {groups.length === 0 && (
          <span class="empty" role="status">
            {this.emptyLabel}
          </span>
        )}
        {groups.map((group, groupIndex) => {
          const label = group.month ?? labels[group.key];
          return (
            <section key={group.key}>
              <div part="group-label">{label}</div>
              <ul role={listRole} aria-label={label}>
                {group.items.map((item, index) =>
                  this.row(item, `conversation-options-${String(groupIndex)}-${String(index)}`),
                )}
              </ul>
            </section>
          );
        })}
        <ki-dialog
          heading={this.confirmDeleteLabel}
          open={this.deleting !== undefined}
          ref={(element) => {
            this.dialog = element;
          }}
          onKi-close={(event) => {
            event.stopPropagation();
            this.deleting = undefined;
          }}
        >
          {this.deleting && (
            <ki-confirmation
              heading={this.deleting.title}
              action={this.deleting.id}
              approveLabel={this.deleteLabel}
              denyLabel={this.cancelLabel}
              tone="danger"
              onKi-approve={this.confirmDelete}
              onKi-deny={this.closeConfirmation}
            />
          )}
        </ki-dialog>
      </nav>
    );
  }
}
