import '../../../icons/ellipsis.js';
import '../../../icons/pencil.js';
import '../../../icons/pin.js';
import '../../../icons/search.js';
import '../../../icons/square-pen.js';
import '../../../icons/trash-2.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { consumeRepeatedEnter, isCompositionKey } from '../../utils/keyboard-intent';
import { focusThroughShadow } from '../../utils/shadow-focus';
import { arrayData } from '../../utils/array-data';
import {
  conversationDeleteFocus,
  conversationMetadata,
  conversationRename,
  conversationRowAction,
  groupConversations,
  isCurrentConversation,
  type KiConversationHistoryItem,
} from './ki-conversation-list.data';
import { conversationHref } from './ki-conversation-list.href';

/**
 * Searchable, date-grouped conversation history with item management.
 * @whenToUse Let people find and reopen previous assistant conversations.
 * @whenNotToUse Display messages in a conversation or app-wide destinations.
 * @part history - The navigation enclosure.
 * @part open - Control opening a conversation.
 * @part title - Conversation title.
 * @part row - A history row.
 * @part group-label - A calendar group caption.
 * @part actions - The head of the history.
 * @catalogAction ki-open-conversation
 */
@Component({ tag: 'ki-conversation-list', styleUrl: 'ki-conversation-list.css', shadow: true })
export class KiConversationList {
  @Element() private readonly host!: HTMLElement;

  /**
   * Conversations with stable IDs and ISO timestamps or epoch milliseconds.
   * Each item can supply a destination through `href` and plain text through
   * `metadata`, such as a date and author formatted by the host.
   */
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

  /**
   * Use when the host only supports opening conversations. Hides rename, pin
   * and delete actions. Leave false for editable history.
   * @default false
   */
  @Prop() readOnly = false;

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
  @State() private renaming: { id: string; draft: string } | undefined;
  @State() private deleting: KiConversationHistoryItem | undefined;

  private focusEditor = false;
  private focusRow: string | undefined;
  private closingDelete: string | string[] | undefined;
  private dialog: HTMLKiDialogElement | undefined;

  private get rows(): HTMLElement[] {
    return Array.from(this.host.shadowRoot?.querySelectorAll<HTMLElement>('.open') ?? []);
  }

  componentWillRender(): void {
    const focused = this.host.shadowRoot?.activeElement;
    this.focusEditor ||= focused?.hasAttribute('data-history-editor') === true;
    if (focused?.classList.contains('open')) {
      this.focusRow ??= focused.getAttribute('data-conversation-id') ?? undefined;
    }
  }

  componentDidRender(): void {
    if (this.focusEditor) {
      this.focusEditor = false;
      const editor = this.host.shadowRoot?.querySelector<HTMLElement>('[data-history-editor]');
      if (editor && this.host.shadowRoot?.activeElement !== editor) focusThroughShadow(editor);
    }
    if (this.focusRow !== undefined) {
      const row = this.rows.find((row) => row.dataset.conversationId === this.focusRow);
      this.focusRow = undefined;
      if (row && this.host.shadowRoot?.activeElement !== row) row.focus();
    }
  }

  private finishRename(event: KeyboardEvent, item: KiConversationHistoryItem): void {
    if (isCompositionKey(event) || consumeRepeatedEnter(event)) return;
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    const detail = conversationRename(item, this.renaming?.draft);
    this.focusRow = item.id;
    this.renaming = undefined;
    if (event.key === 'Enter' && detail) this.kiRename.emit(detail);
  }

  private selectOption(
    event: CustomEvent<{ value: string }>,
    item: KiConversationHistoryItem,
  ): void {
    event.stopPropagation();
    const action = conversationRowAction(event.detail.value, item);
    switch (action?.kind) {
      case 'rename':
        this.focusEditor = true;
        this.renaming = { id: action.id, draft: action.draft };
        break;
      case 'pin':
        this.kiPin.emit({ id: action.id, pinned: action.pinned });
        break;
      case 'delete':
        this.deleting = action.item;
        break;
    }
  }

  private readonly closeConfirmation = (event: globalThis.Event, approved = false): void => {
    event.stopPropagation();
    const item = this.deleting;
    this.closingDelete =
      approved && item
        ? conversationDeleteFocus(
            this.rows.map((row) => row.dataset.conversationId ?? ''),
            item.id,
          )
        : item?.id;
    this.deleting = undefined;
    void this.dialog?.close();
    if (approved && item) this.kiDelete.emit({ id: item.id });
  };

  private readonly confirmDelete = (event: globalThis.Event): void => {
    this.closeConfirmation(event, true);
  };

  private readonly restoreDeleteFocus = (event: CustomEvent): void => {
    event.stopPropagation();
    const closed = this.closingDelete;
    this.closingDelete = undefined;
    // A new decision may have been requested while the earlier dialog exited.
    if (closed !== undefined && this.deleting) return;
    const target = closed ?? this.deleting?.id;
    this.deleting = undefined;
    const root = this.host.shadowRoot;
    if (!root || target === undefined) return;
    // Cancel returns to the row's options. Approval tries its former neighbors.
    const approved = Array.isArray(target);
    const targets = new Map(
      Array.from(root.querySelectorAll<HTMLElement>(approved ? '.open' : '.options'), (element) => [
        element.dataset.conversationId,
        element,
      ]),
    );
    const destination =
      targets.get(approved ? target.find((id) => targets.has(id)) : target) ??
      root.querySelector<HTMLElement>('[data-history-search]') ??
      root.querySelector<HTMLElement>('[data-history-new]');
    if (destination) focusThroughShadow(destination);
  };

  @Watch('readOnly')
  protected resetManagement(readOnly: boolean): void {
    if (!readOnly) return;
    this.renaming = undefined;
    this.deleting = undefined;
  }

  private row(item: KiConversationHistoryItem, anchor: string) {
    const text = localizer(this.host, 'ki-conversation-list');
    const current = isCurrentConversation(item, this.current);
    const href = conversationHref(item, Array.isArray(this.items));
    const metadata = conversationMetadata(item);
    const descriptionId = `${anchor}-metadata`;
    const Control = href ? 'a' : 'button';
    const action = href
      ? { href }
      : ({
          type: 'button',
          tabindex: 0,
          onKeyDown: startKeyboardPress,
          onKeyUp: releaseKeyboardPress,
          onBlur: endKeyboardPress,
          onClick: () => this.kiOpenConversation.emit({ id: item.id }),
        } as const);
    return (
      <li key={item.id} part="row" data-current={current ? '' : undefined}>
        {this.renaming?.id === item.id ? (
          <ki-input
            key="rename"
            class="row-control"
            size="sm"
            labelHidden
            label={text('nameLabel', this.nameLabel)}
            data-history-editor=""
            value={this.renaming.draft}
            onInput={(event) => {
              const draft = (event.currentTarget as HTMLKiInputElement).value;
              if (this.renaming?.id === item.id) this.renaming.draft = draft;
            }}
            onKeyDown={(event) => {
              this.finishRename(event, item);
            }}
          />
        ) : (
          <Control
            key="open"
            class="row-control open"
            part="open"
            aria-current={current ? 'page' : undefined}
            aria-label={metadata ? item.title : undefined}
            aria-describedby={metadata ? descriptionId : undefined}
            data-conversation-id={item.id}
            {...action}
          >
            <span class="row-text">
              <span class="title" part="title" dir="auto">
                {item.title}
              </span>
              {metadata && (
                <span class="metadata" id={descriptionId} dir="auto">
                  {metadata}
                </span>
              )}
            </span>
          </Control>
        )}
        {item.running && <ki-spinner size="sm" label={text('runningLabel', this.runningLabel)} />}
        {!this.readOnly && [
          <ki-icon-button
            id={anchor}
            class="options"
            data-conversation-id={item.id}
            size="xs"
            variant="quaternary"
            label={`${text('optionsLabel', this.optionsLabel)} ${item.title}${metadata ? `, ${metadata}` : ''}`}
          >
            <ki-icon name="ellipsis" />
          </ki-icon-button>,
          <ki-menu
            anchor={anchor}
            placement="bottom-end"
            onKi-select={(event) => {
              this.selectOption(event, item);
            }}
          >
            <ki-menu-item value="rename">
              <ki-icon name="pencil" slot="start" />
              {text('renameLabel', this.renameLabel)}
            </ki-menu-item>
            <ki-menu-item value="pin">
              <ki-icon name="pin" slot="start" />
              {item.pinned ? text('unpinLabel', this.unpinLabel) : text('pinLabel', this.pinLabel)}
            </ki-menu-item>
            <ki-menu-item value="delete" tone="danger">
              <ki-icon name="trash-2" slot="start" />
              {text('deleteLabel', this.deleteLabel)}
            </ki-menu-item>
          </ki-menu>,
        ]}
      </li>
    );
  }

  private unwatchLocale: (() => void) | undefined;

  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-conversation-list');
    const groups = groupConversations(
      arrayData(this.items, this.itemsJson),
      this.searchable ? this.query : '',
      new Date(),
      this.locale,
    );
    const listRole = 'list';
    const labels: Record<string, string> = {
      pinned: text('pinnedLabel', this.pinnedLabel),
      today: text('todayLabel', this.todayLabel),
      yesterday: text('yesterdayLabel', this.yesterdayLabel),
      recent: text('recentLabel', this.recentLabel),
    };
    const label = text('label', this.label);
    const searchLabel = text('searchLabel', this.searchLabel);
    return (
      <nav part="history" aria-label={label}>
        <div part="actions">
          <strong>{label}</strong>
          <ki-icon-button
            size="sm"
            variant="quaternary"
            label={text('newLabel', this.newLabel)}
            data-history-new=""
            onClick={() => this.kiNewConversation.emit()}
          >
            <ki-icon name="square-pen" />
          </ki-icon-button>
        </div>
        {this.searchable && (
          <ki-input
            type="search"
            data-history-search=""
            size="sm"
            labelHidden
            label={searchLabel}
            placeholder={searchLabel}
            onInput={(event) => {
              this.query = (event.currentTarget as HTMLKiInputElement).value;
            }}
          >
            <ki-icon name="search" slot="start" />
          </ki-input>
        )}
        {groups.length === 0 && (
          <span class="empty" role="status">
            {text('emptyLabel', this.emptyLabel)}
          </span>
        )}
        {groups.map((group, groupIndex) => {
          const groupLabel = group.month ?? labels[group.key];
          return (
            <section key={group.key}>
              <div part="group-label">{groupLabel}</div>
              <ul role={listRole} aria-label={groupLabel}>
                {group.items.map((item, index) =>
                  this.row(item, `conversation-options-${String(groupIndex)}-${String(index)}`),
                )}
              </ul>
            </section>
          );
        })}
        {!this.readOnly && (
          <ki-dialog
            heading={text('confirmDeleteLabel', this.confirmDeleteLabel)}
            open={this.deleting !== undefined}
            ref={(element) => {
              this.dialog = element;
            }}
            onKi-close={this.restoreDeleteFocus}
          >
            {this.deleting && [
              <p key="title" class="deleting" dir="auto">
                {this.deleting.title}
              </p>,
              <ki-button
                key="cancel"
                slot="footer"
                type="button"
                variant="secondary"
                onClick={this.closeConfirmation}
              >
                {text('cancelLabel', this.cancelLabel)}
              </ki-button>,
              <ki-button
                key="delete"
                slot="footer"
                type="button"
                tone="danger"
                onClick={this.confirmDelete}
              >
                {text('deleteLabel', this.deleteLabel)}
              </ki-button>,
            ]}
          </ki-dialog>
        )}
      </nav>
    );
  }
}
