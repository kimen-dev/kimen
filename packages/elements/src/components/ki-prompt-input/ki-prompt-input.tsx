import '../../../icons/arrow-up.js';
import '../../../icons/paperclip.js';
import '../../../icons/square.js';
import {
  AttachInternals,
  Build,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { findFoldedRange } from '../../utils/search-text';
import { setOverlayOpen } from '../../utils/anchored-overlay';
import { arrayData } from '../../utils/array-data';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { getVerticalKeyboardIntent, isCompositionKey } from '../../utils/keyboard-intent';
import { rovingFocusIndex } from '../../utils/roving-focus';
import { pendingTextareaEdit, setTextareaServerDefault } from '../../utils/textarea-initial-value';
import {
  changedRange,
  expandMentionRange,
  findMention,
  isMentionTrigger,
  type KiPromptMentionSuggestion,
  type KiPromptMentionToken,
  type KiPromptMentionTrigger,
  type KiPromptSuggestDetail,
  type MentionQuery,
  type MentionRange,
  updateMentionRanges,
} from './ki-prompt-input.mentions';

import {
  canSendPrompt,
  isBusyBar,
  promptFileFeedback,
  selectAttachments,
  shouldSubmit,
} from './ki-prompt-input.files';
import { type FileBatch, transferFiles } from './ki-prompt-input.transfer';

export type KiPromptInputStatus = 'idle' | 'submitted' | 'streaming';
export type KiPromptInputBusyLayout = 'field' | 'bar';
export type KiPromptInputSubmitOn = 'enter' | 'mod-enter';
export interface KiPromptInputSubmitDetail {
  text: string;
  files: File[];
  tokens?: KiPromptMentionToken[];
}

interface DraftSnapshot {
  text: string;
  tokens: MentionRange[];
  start: number;
  end: number;
  direction: HTMLTextAreaElement['selectionDirection'];
}

interface DraftEdit {
  before: DraftSnapshot;
  after: DraftSnapshot;
}

const DRAFT_HISTORY_LIMIT = 100;

/**
 * A multiline assistant composer with local file attachments and send and stop requests.
 * @whenToUse Compose a message to an assistant, optionally attach local files, and let people interrupt the assistant's response.
 * @whenNotToUse Ordinary multiline form input without a send or stop interaction (`ki-textarea`), file uploads, or rich text editing.
 * @slot top - Context above the field inside the composer, such as context chips or a quoted passage. It sits before the attachment list and the text field in reading order and has no role of its own: give its content its own accessible name, for example a labelled list. Drops and pastes still attach files, and a disabled composer makes it inert.
 * @slot tools - Application-owned toolbar controls, such as a model-picker trigger. Use non-submitting controls.
 * @slot attachments - Supplemental list items, visible when accept is set. Composer-managed files appear in the same list and alone contribute to ki-submit.
 * @part field - The painted composer enclosure.
 * @part top - The container for the top slot, hidden while the slot is empty.
 * @part textarea - The native growing text control.
 * @part attachments - The labelled attachment list.
 * @part tools - The container for the tools slot.
 * @part actions - The toolbar with attachment, tool and message actions.
 * @part busy - Also set on the toolbar while the bar layout replaces the field, which leaves only the status and Stop.
 * @part attach - The native file-picker button.
 * @part send - The native Send button.
 * @part stop - The native Stop button, visible while streaming.
 * @part status - The polite announcement for the streaming state.
 * @part token - The highlighted span marking a mention in the draft.
 * @part suggestions - Anchored listbox of matching mentions and commands.
 * @part suggestion - One mention choice.
 * @part feedback - The polite announcement for rejected attachments.
 */
@Component({
  tag: 'ki-prompt-input',
  styleUrl: 'ki-prompt-input.css',
  // The native field and internal controls share a focus boundary; application
  // tools remain in light DOM and work through their own public APIs.
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiPromptInput {
  @Element() private readonly host!: HTMLElement;
  @AttachInternals() private readonly internals!: ElementInternals;

  /** Required accessible name of the text field. Supply it even with a placeholder. */
  @Prop() label!: string;

  /** Hint displayed while the text field is empty. */
  @Prop() placeholder?: string;

  /** Current draft text; the value attribute provides the form reset default. */
  @Prop({ mutable: true }) value?: string = '';

  /** Excludes the composer from interaction and native form data. */
  @Prop({ reflect: true }) disabled = false;

  /** Optional key for the text in native form data. Files are carried by ki-submit. */
  @Prop({ reflect: true }) name?: string;

  /** Application-owned request state. Only idle can send; streaming exposes Stop. */
  @Prop() status?: KiPromptInputStatus = 'idle';

  /** Comma-separated extensions or MIME types. Empty hides the attachment surface. */
  @Prop() accept?: string = '';

  /** Maximum count of attached files. Omit for no count limit. */
  @Prop() maxFiles?: number;

  /** Maximum attachment size in bytes per file. Omit for no size limit. */
  @Prop() maxSize?: number;

  /** Send with Enter or with Control/Command+Enter. Shift+Enter always adds a line. */
  @Prop() submitOn: KiPromptInputSubmitOn = 'enter';

  /**
   * What replaces the field while a response is pending. The default keeps the field in place.
   * The bar layout hides the field, the attachments and the tools, and leaves the status and Stop.
   */
  @Prop({ reflect: true }) busyLayout?: KiPromptInputBusyLayout = 'field';

  /** Accessible name of the file picker button. */
  @Prop() attachLabel = 'Attach files';

  /** Accessible name of the attachment list. */
  @Prop() attachmentsLabel = 'Attachments';

  /** Prefix of an attachment's remove button name, followed by the file name. */
  @Prop() removeLabel = 'Remove';

  /** Accessible name of the Send button. */
  @Prop() sendLabel = 'Send';

  /** Accessible name of the Stop button. */
  @Prop() stopLabel = 'Stop generating';

  /** Visible polite status while the assistant streams. */
  @Prop() writingMessage = 'Writing…';

  /** Visible polite status in the bar layout while a response is pending. */
  @Prop() busyMessage?: string = 'Thinking…';

  /** Localized type rejection. The {name} marker is replaced with the file name. */
  @Prop() fileTypeMessage = '{name} has an unsupported file type.';

  /** Localized size rejection. The {name} marker is replaced with the file name. */
  @Prop() fileSizeMessage = '{name} exceeds the file size limit.';

  /** Localized count rejection. The {name} marker is replaced with the file name. */
  @Prop() fileCountMessage = '{name} exceeds the maximum number of attachments.';

  /** Mention triggers. Omit for @ and /, or set an empty array to disable suggestions. */
  @Prop({ attribute: null }) triggers?: readonly KiPromptMentionTrigger[];

  /** JSON array of trigger definitions for HTML and declarative surfaces. */
  @Prop({ attribute: 'triggers' }) triggersJson?: string;

  /** Name of the default @ suggestion list. */
  @Prop() mentionLabel = 'Mention';

  /** Name of the default / suggestion list. */
  @Prop() commandLabel = 'Command';

  /** Instruction below the suggestion list. */
  @Prop() mentionKeysLabel = '↑ ↓ to navigate · Enter to insert · Esc to close';

  /** Polite announcement that the editor has suggestions. {list} is the list name. */
  @Prop() mentionResultsLabel = '{list} suggestions available';

  /** Polite insertion announcement. {label} is replaced with the inserted mention. */
  @Prop() mentionAddedLabel = 'Inserted {label}';

  /** Polite removal announcement. {label} is replaced with the removed mention. */
  @Prop() mentionRemovedLabel = 'Removed {label}';

  /** Requests host suggestions at the current caret. Call detail.respond with the matches. */
  @Event({ eventName: 'ki-suggest', cancelable: false })
  kiSuggest!: EventEmitter<KiPromptSuggestDetail>;

  /** Requests a send with text, accepted files and any inserted tokens. */
  @Event({ eventName: 'ki-submit', cancelable: false })
  kiSubmit!: EventEmitter<KiPromptInputSubmitDetail>;

  /** Requests that the application stop its streaming response. */
  @Event({ eventName: 'ki-stop', cancelable: false }) kiStop!: EventEmitter<void>;

  @State() private formDisabled = false;
  @State() private attachments: File[] = [];
  @State() private feedback = '';
  @State() private hasAttachmentSlot = false;
  @State() private hasTopSlot = false;

  @State() private tokens: MentionRange[] = [];
  @State() private suggestions: readonly KiPromptMentionSuggestion[] = [];
  @State() private activeSuggestion = 0;
  @State() private suggestionLabel = '';
  @State() private mentionAnnouncement = '';

  private query: MentionQuery | undefined;
  private rememberedText = '';
  private pendingEdit?: { before: DraftSnapshot; start: number; end: number };
  private compositionStart: DraftSnapshot | undefined;
  private historyBack: DraftEdit[] = [];
  private historyForward: DraftEdit[] = [];
  private arrowFrom: number | undefined;
  private popup: HTMLElement | undefined;
  private mirror: HTMLElement | undefined;

  private textarea: HTMLTextAreaElement | undefined;
  private requestButton: HTMLButtonElement | undefined;
  private wasBusyBar = false;
  private focusTarget: 'request' | 'field' | undefined;
  private picker: HTMLInputElement | undefined;

  private get effectiveDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get attachmentsEnabled(): boolean {
    return !!this.accept?.trim();
  }

  private get canSend(): boolean {
    return canSendPrompt(this.effectiveDisabled, this.status, this.value, this.attachments.length);
  }

  private get busyBar(): boolean {
    return isBusyBar(this.busyLayout, this.status);
  }

  componentWillLoad(): void {
    this.hasTopSlot = Array.from(this.host.children).some(
      (child) => child.getAttribute('slot') === 'top',
    );
    this.wasBusyBar = this.busyBar;
    if (Build.isBrowser) {
      const edit = pendingTextareaEdit(this.host.shadowRoot?.querySelector('textarea'), this.value);
      if (edit !== undefined) this.value = edit;
    } else {
      this.hasAttachmentSlot = Array.from(this.host.children).some(
        (child) => child.getAttribute('slot') === 'attachments',
      );
    }
    this.syncValue();
  }

  private localize(key: string, value: string): string {
    return localizer(this.host, 'ki-prompt-input')(key, value);
  }

  private unwatchLocale: (() => void) | undefined;

  // Private: a public lifecycle method would change the frozen root signature.
  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.closeSuggestions();
  }

  componentWillRender(): void {
    const busy = this.busyBar;
    if (!Build.isBrowser || busy === this.wasBusyBar) return;
    this.wasBusyBar = busy;
    const focused = this.host.shadowRoot?.activeElement ?? null;
    if (busy) {
      // The field hides, so focus would fall to the page: hand it to Stop.
      if (focused !== this.requestButton && this.host.matches(':focus-within')) {
        this.focusTarget = 'request';
      }
    } else if (focused === this.requestButton) {
      this.focusTarget = 'field';
    }
  }

  componentDidRender(): void {
    if (!Build.isBrowser) {
      setTextareaServerDefault(this.textarea, this.value);
      return;
    }
    setOverlayOpen(this.popup, this.suggestions.length > 0);
    this.syncMirrorScroll();
    const target = this.focusTarget;
    this.focusTarget = undefined;
    if (target === 'request') this.requestButton?.focus();
    else if (target === 'field' && !this.effectiveDisabled) this.textarea?.focus();
  }

  @Watch('status')
  @Watch('busyLayout')
  protected closeSuggestionsWhileBusy(): void {
    if (this.busyBar) this.closeSuggestions();
  }

  @Watch('triggers')
  @Watch('triggersJson')
  protected closeSuggestions(): void {
    this.query = undefined;
    this.suggestions = [];
    setOverlayOpen(this.popup, false);
  }

  @Watch('value')
  @Watch('disabled')
  protected syncValue(): void {
    const text = this.value ?? '';
    if (this.rememberedText !== text) {
      this.rememberedText = text;
      this.tokens = [];
      this.clearHistory();
      this.closeSuggestions();
    }
    if (this.effectiveDisabled) this.closeSuggestions();
    const textarea = this.textarea;
    if (textarea?.parentElement) {
      if (textarea.value !== text) textarea.value = text;
      // Keep the sizing mirror in sync with the caret before Stencil renders.
      textarea.parentElement.dataset.draft = textarea.value;
    }
    this.internals.setFormValue(this.effectiveDisabled ? null : text);
  }

  @Watch('accept')
  protected onAcceptChange(): void {
    if (!this.attachmentsEnabled) this.clearAttachments();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncValue();
  }

  formResetCallback(): void {
    this.clearHistory();
    this.tokens = [];
    this.closeSuggestions();
    this.mentionAnnouncement = '';
    this.value = this.host.getAttribute('value') ?? '';
    this.clearAttachments();
  }

  private clearAttachments(): void {
    this.attachments = [];
    this.feedback = '';
  }

  private get mentionTriggers(): readonly KiPromptMentionTrigger[] {
    if (this.triggers === undefined && this.triggersJson === undefined) {
      return [
        { char: '@', label: this.localize('mentionLabel', this.mentionLabel) },
        { char: '/', label: this.localize('commandLabel', this.commandLabel) },
      ];
    }
    return arrayData(this.triggers, this.triggersJson).filter(isMentionTrigger);
  }

  private snapshot(field: HTMLTextAreaElement): DraftSnapshot {
    return {
      text: this.rememberedText,
      tokens: this.tokens,
      start: field.selectionStart,
      end: field.selectionEnd,
      direction: field.selectionDirection,
    };
  }

  private clearHistory(): void {
    this.historyBack = [];
    this.historyForward = [];
    this.compositionStart = undefined;
    delete this.pendingEdit;
  }

  private recordEdit(before: DraftSnapshot, field: HTMLTextAreaElement): void {
    this.historyBack.push({ before, after: this.snapshot(field) });
    if (this.historyBack.length > DRAFT_HISTORY_LIMIT) this.historyBack.shift();
    this.historyForward = [];
  }

  private restoreDraft(field: HTMLTextAreaElement, inputType: 'historyUndo' | 'historyRedo'): void {
    const backward = inputType === 'historyUndo';
    const from = backward ? this.historyBack : this.historyForward;
    const to = backward ? this.historyForward : this.historyBack;
    const edit = from.pop();
    if (edit) to.push(edit);
    const draft = edit ? (backward ? edit.before : edit.after) : this.snapshot(field);
    field.value = draft.text;
    field.setSelectionRange(draft.start, draft.end, draft.direction);
    this.tokens = draft.tokens;
    this.updateDraft(field);
    this.closeSuggestions();
    if (edit) this.notifyDraftInput();
  }

  private readonly onCompositionStart = (event: CompositionEvent): void => {
    this.compositionStart = this.snapshot(event.currentTarget as HTMLTextAreaElement);
    this.closeSuggestions();
  };

  private readonly onCompositionEnd = (event: CompositionEvent): void => {
    const field = event.currentTarget as HTMLTextAreaElement;
    const before = this.compositionStart;
    this.compositionStart = undefined;
    if (before && (before.text !== this.rememberedText || before.tokens !== this.tokens)) {
      this.recordEdit(before, field);
    }
    this.requestSuggestions(field);
  };

  private updateDraft(field: HTMLTextAreaElement): void {
    this.rememberedText = field.value;
    this.value = field.value;
  }

  private notifyDraftInput(): void {
    this.host.dispatchEvent(new globalThis.Event('input', { bubbles: true, composed: true }));
  }

  private readonly onInput = (event: InputEvent): void => {
    const field = event.currentTarget as HTMLTextAreaElement;
    const edit = this.pendingEdit;
    delete this.pendingEdit;
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      this.restoreDraft(field, event.inputType);
      event.stopPropagation();
      return;
    }
    const before = edit?.before ?? this.snapshot(field);
    const changed = field.value !== before.text;
    // A clipboard replacement can erase a token even when its visible text is unchanged.
    if (this.tokens.length && (changed || (edit && edit.start !== edit.end))) {
      const { start, end, insertedLength } = changedRange(
        before.text,
        field.value,
        edit?.start,
        edit?.end,
      );
      this.tokens = updateMentionRanges(this.tokens, start, end, insertedLength);
    }
    this.updateDraft(field);
    if (!this.compositionStart && (changed || before.tokens.length !== this.tokens.length)) {
      this.recordEdit(before, field);
    }
    if (!event.isComposing && !this.compositionStart) this.requestSuggestions(field);
  };

  @Listen('beforeinput')
  protected onBeforeInput(event: InputEvent): void {
    const field = this.textarea;
    if (!field || event.composedPath()[0] !== field) return;
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      if (event.cancelable) {
        event.preventDefault();
        this.restoreDraft(field, event.inputType);
      }
      return;
    }
    const before = this.snapshot(field);
    let { start, end } = before;
    const deleting = event.inputType.startsWith('delete');
    if (start === end && deleting) {
      const forward = event.inputType.endsWith('Forward');
      const token = this.tokens.find((item) =>
        forward ? item.start === start : item.end === start,
      );
      if (token) {
        start = token.start;
        end = token.end;
      }
    }
    const [from, to] = expandMentionRange(this.tokens, start, end);
    this.pendingEdit = { before, start: before.start, end: before.end };
    if (from === before.start && to === before.end) return;
    if (!event.cancelable) return;
    if (!deleting) {
      // The platform still owns typing, IME and clipboard insertion.
      field.setSelectionRange(from, to);
      this.pendingEdit = { before, start: from, end: to };
      return;
    }
    event.preventDefault();
    delete this.pendingEdit;
    const removed = this.tokens.find((token) => token.start >= from && token.end <= to);
    this.replaceDraft(field, '', from, to);
    if (removed)
      this.mentionAnnouncement = this.localize(
        'mentionRemovedLabel',
        this.mentionRemovedLabel,
      ).replaceAll('{label}', () => removed.label);
  }

  private replaceDraft(
    field: HTMLTextAreaElement,
    text: string,
    start: number,
    end: number,
    mention?: MentionRange,
  ): void {
    const before = this.snapshot(field);
    const tokens = updateMentionRanges(this.tokens, start, end, text.length);
    if (mention) tokens.push(mention);
    this.tokens = tokens.sort((a, b) => a.start - b.start);
    field.setRangeText(text, start, end, 'end');
    this.updateDraft(field);
    this.recordEdit(before, field);
    this.closeSuggestions();
    this.notifyDraftInput();
  }

  private requestSuggestions(field: HTMLTextAreaElement): void {
    const triggers = this.mentionTriggers;
    const candidate =
      field.selectionStart === field.selectionEnd &&
      findMention(
        field.value,
        field.selectionStart,
        triggers.map(({ char }) => char),
        this.tokens,
      );
    this.closeSuggestions();
    if (!candidate) return;
    const trigger = triggers.find(({ char }) => char === candidate.trigger);
    if (!trigger) return;
    this.query = candidate;
    this.suggestionLabel = trigger.label;
    this.kiSuggest.emit({
      trigger: candidate.trigger,
      query: candidate.query,
      ...(trigger.source === undefined ? {} : { source: trigger.source }),
      respond: (suggestions) => {
        if (this.query !== candidate || this.effectiveDisabled) return;
        this.activeSuggestion = 0;
        this.suggestions = [...suggestions];
      },
    });
  }

  private pickSuggestion(suggestion: KiPromptMentionSuggestion): void {
    const field = this.textarea;
    const query = this.query;
    if (!field || !query) return;
    const { id, kind, label } = suggestion;
    const text = query.trigger + label.replace(/[\r\n]+/gu, ' ');
    const end = query.start + text.length;
    this.replaceDraft(field, text, query.start, query.end, {
      id,
      kind,
      label,
      start: query.start,
      end,
    });
    this.mentionAnnouncement = this.localize(
      'mentionAddedLabel',
      this.mentionAddedLabel,
    ).replaceAll('{label}', () => label);
    field.focus();
  }

  private readonly selectionChanged = (): void => {
    const field = this.textarea;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    if (start === end) {
      const token = this.tokens.find((item) => item.start < start && start < item.end);
      if (token) {
        const previous = this.arrowFrom;
        const forward =
          previous !== undefined && previous !== start
            ? start > previous
            : start - token.start > token.end - start;
        const edge = forward ? token.end : token.start;
        field.setSelectionRange(edge, edge);
      }
    } else {
      const [from, to] = expandMentionRange(this.tokens, start, end);
      if (start !== from || end !== to) field.setSelectionRange(from, to, field.selectionDirection);
    }
    if (
      this.query &&
      (start !== end ||
        end !== this.query.start + this.query.trigger.length + this.query.query.length)
    ) {
      this.closeSuggestions();
    }
  };

  private readonly syncMirrorScroll = (): void => {
    if (this.textarea && this.mirror) {
      this.mirror.scrollTop = this.textarea.scrollTop;
      this.mirror.scrollLeft = this.textarea.scrollLeft;
    }
  };

  private renderTokenMirror(text: string) {
    let end = 0;
    return (
      <div
        key="token-mirror"
        class="token-mirror"
        aria-hidden="true"
        ref={(el) => {
          this.mirror = el;
        }}
      >
        {this.tokens.map((token) => {
          const prefix = text.slice(end, token.start);
          end = token.end;
          return [
            <span class="mirror-text">{prefix}</span>,
            <span
              key={token.start}
              part="token"
              data-command={text[token.start] === '/' ? '' : undefined}
            >
              <span class="mirror-text">{text.slice(token.start, token.end)}</span>
            </span>,
          ];
        })}
        <span class="mirror-text">
          {text.slice(end)}
          {'\u200b'}
        </span>
      </div>
    );
  }

  private renderSuggestions() {
    const query = this.query?.query ?? '';
    const groups: { name: string | undefined; options: ReturnType<typeof renderOption>[] }[] = [];
    const renderOption = (suggestion: KiPromptMentionSuggestion, index: number) => {
      const active = this.activeSuggestion === index;
      const match = findFoldedRange(suggestion.label, query);
      return (
        // The textarea owns keyboard focus and activates the option via aria-activedescendant.
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
        <div
          id={`mention-option-${String(index)}`}
          key={index}
          part="suggestion"
          role="option"
          aria-selected={String(active)}
          onPointerDown={(event) => {
            event.preventDefault();
          }}
          onClick={() => {
            this.pickSuggestion(suggestion);
          }}
        >
          <span>
            {match
              ? [
                  suggestion.label.slice(0, match[0]),
                  <strong key="match">{suggestion.label.slice(match[0], match[1])}</strong>,
                  suggestion.label.slice(match[1]),
                ]
              : suggestion.label}
          </span>
        </div>
      );
    };
    this.suggestions.forEach((suggestion, index) => {
      const last = groups.at(-1);
      const option = renderOption(suggestion, index);
      if (last && last.name === suggestion.group) last.options.push(option);
      else groups.push({ name: suggestion.group, options: [option] });
    });
    return (
      <div
        key="suggestions"
        part="suggestions"
        popover="manual"
        ref={(el) => {
          this.popup = el;
        }}
      >
        <div id="mention-results" role="listbox" aria-label={this.suggestionLabel}>
          {groups.map(({ name, options }, index) =>
            name ? (
              <div key={index} role="group" aria-label={name}>
                <div class="mention-group" aria-hidden="true">
                  {name}
                </div>
                {options}
              </div>
            ) : (
              options
            ),
          )}
        </div>
        <div class="mention-keys" aria-hidden="true">
          {this.localize('mentionKeysLabel', this.mentionKeysLabel)}
        </div>
      </div>
    );
  }

  private readonly send = (): void => {
    if (!this.canSend) return;
    const text = this.value ?? '';
    const tokens = this.tokens.map(({ id, kind, label }) => ({ id, kind, label }));
    this.kiSubmit.emit({
      text,
      files: [...this.attachments],
      ...(tokens.length ? { tokens } : {}),
    });
    this.closeSuggestions();
    if (text && this.value === text) {
      this.value = '';
      this.host.dispatchEvent(new globalThis.Event('input', { bubbles: true, composed: true }));
    }
    this.clearAttachments();
    this.textarea?.focus();
  };

  private readonly stop = (): void => {
    if (this.effectiveDisabled || !(this.status === 'streaming' || this.busyBar)) return;
    this.kiStop.emit();
    // In the bar layout the field is hidden; focus returns to it when the response ends.
    if (!this.busyBar) this.textarea?.focus();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (isCompositionKey(event) || this.compositionStart) return;
    // Let the textarea handle repeated newlines while suppressing repeated actions.
    if (event.key === 'Enter' && event.repeat) return;
    const field = this.textarea;
    const key = event.key.toLowerCase();
    if (
      field &&
      !event.altKey &&
      (event.ctrlKey || event.metaKey) &&
      (key === 'z' || key === 'y')
    ) {
      event.preventDefault();
      this.restoreDraft(field, key === 'y' || event.shiftKey ? 'historyRedo' : 'historyUndo');
      return;
    }
    this.arrowFrom =
      field && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
        ? field.selectionStart
        : undefined;
    if (this.query && event.key === 'Escape') {
      if (this.suggestions.length) {
        event.preventDefault();
        event.stopPropagation();
      }
      this.closeSuggestions();
      return;
    }
    if (this.suggestions.length) {
      const intent = getVerticalKeyboardIntent(event.key);
      if (
        (intent === 'next' || intent === 'previous') &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        event.preventDefault();
        const index = rovingFocusIndex(this.suggestions, this.activeSuggestion, intent, {
          wrap: true,
        });
        if (index !== null) {
          this.activeSuggestion = index;
          this.popup
            ?.querySelector(`#mention-option-${String(index)}`)
            ?.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (
        event.key === 'Enter' &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        const suggestion = this.suggestions[this.activeSuggestion];
        if (suggestion) {
          event.preventDefault();
          this.pickSuggestion(suggestion);
          return;
        }
      }
    }
    if (!shouldSubmit(event, this.submitOn)) return;
    event.preventDefault();
    this.send();
  };

  private handleFiles(files: FileBatch): boolean {
    const accept = this.accept?.trim();
    if (!accept || this.effectiveDisabled || this.busyBar || files.length === 0) return false;
    const { accepted, rejected } = selectAttachments(
      files,
      accept,
      this.attachments.length,
      this.maxFiles,
      this.maxSize,
    );
    this.attachments = this.attachments.concat(accepted);
    this.feedback = promptFileFeedback(rejected, {
      type: this.localize('fileTypeMessage', this.fileTypeMessage),
      size: this.localize('fileSizeMessage', this.fileSizeMessage),
      count: this.localize('fileCountMessage', this.fileCountMessage),
    });
    return true;
  }

  private readonly openPicker = (): void => {
    this.picker?.click();
  };

  private readonly onPick = (event: globalThis.Event): void => {
    const picker = event.currentTarget as HTMLInputElement;
    const files = picker.files;
    if (files) this.handleFiles(files);
    picker.value = '';
  };

  private readonly onDragOver = (event: DragEvent): void => {
    const transfer = event.dataTransfer;
    if (!transfer?.types.includes('Files')) return;
    event.preventDefault();
    transfer.dropEffect =
      this.attachmentsEnabled && !this.effectiveDisabled && !this.busyBar ? 'copy' : 'none';
  };

  private readonly onFileTransfer = (event: ClipboardEvent | DragEvent): void => {
    const dropped = 'dataTransfer' in event;
    const transfer = dropped ? event.dataTransfer : event.clipboardData;
    if (!transfer) return;
    const files = transferFiles(transfer);
    const handled = this.handleFiles(files);
    if (dropped ? files.length : handled && !transfer.getData('text/plain')) {
      event.preventDefault();
    }
  };

  private readonly onTopSlotChange = (event: globalThis.Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    this.hasTopSlot = slot.assignedElements().length > 0;
  };

  private readonly onAttachmentSlotChange = (event: globalThis.Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    this.hasAttachmentSlot = slot.assignedElements().length > 0;
  };

  private removeAttachment(index: number, event: globalThis.Event): void {
    // The parent owns the list and lets Stencil reconcile the keyed item.
    event.preventDefault();
    event.stopPropagation();
    if (this.effectiveDisabled) return;
    this.attachments = this.attachments.filter((_, position) => position !== index);
    this.feedback = '';
    this.textarea?.focus();
  }

  render() {
    const localized = localizer(this.host, 'ki-prompt-input');
    const disabled = this.effectiveDisabled;
    const busyBar = this.busyBar;
    // Stop replaces Send while streaming, and while pending in the bar layout.
    const stopping = this.status === 'streaming' || busyBar;
    const attachmentsEnabled = this.attachmentsEnabled;
    const text = this.value ?? '';
    // Safari omits list semantics when its markers are visually suppressed.
    const listRole = 'list';
    const expanded = this.suggestions.length > 0;
    return (
      <div
        key="field"
        part="field"
        data-disabled={disabled ? '' : undefined}
        onDragOver={this.onDragOver}
        onDrop={this.onFileTransfer}
      >
        <div key="top" part="top" hidden={!this.hasTopSlot} inert={disabled}>
          <slot key="slot-top" name="top" onSlotchange={this.onTopSlotChange} />
        </div>
        {attachmentsEnabled && (
          <ul
            key="files"
            part="attachments"
            role={listRole}
            aria-label={localized('attachmentsLabel', this.attachmentsLabel)}
            hidden={busyBar || (this.attachments.length === 0 && !this.hasAttachmentSlot)}
            {...(!Build.isBrowser && { inert: disabled })}
          >
            {this.attachments.map((file, index) => (
              <li key={index}>
                <ki-chip
                  key="chip"
                  type="input"
                  removable
                  disabled={disabled}
                  removeLabel={localized('removeLabel', this.removeLabel)}
                  onKi-remove={(event) => {
                    this.removeAttachment(index, event);
                  }}
                >
                  {file.name}
                </ki-chip>
              </li>
            ))}
            <slot
              key="extra"
              name="attachments"
              {...(Build.isBrowser && { inert: disabled })}
              onSlotchange={this.onAttachmentSlotChange}
            />
          </ul>
        )}
        <div key="editor" class="sizer" hidden={busyBar} data-draft={this.textarea?.value ?? text}>
          {this.tokens.length > 0 && this.renderTokenMirror(text)}
          <textarea
            key="textarea"
            part="textarea"
            aria-label={this.label}
            aria-autocomplete={expanded ? 'list' : undefined}
            aria-controls={expanded ? 'mention-results' : undefined}
            aria-activedescendant={
              expanded ? `mention-option-${String(this.activeSuggestion)}` : undefined
            }
            placeholder={this.placeholder ?? ''}
            disabled={disabled}
            {...(Build.isBrowser && { value: text })}
            rows={1}
            ref={(el) => {
              this.textarea = el;
            }}
            onInput={this.onInput}
            {...{
              'on-compositionstart': this.onCompositionStart,
              'on-compositionend': this.onCompositionEnd,
            }}
            onBlur={() => {
              this.closeSuggestions();
            }}
            onSelect={this.selectionChanged}
            onClick={this.selectionChanged}
            onScroll={this.syncMirrorScroll}
            onKeyDown={this.onKeyDown}
            onKeyUp={() => {
              if (this.arrowFrom === undefined) return;
              this.selectionChanged();
              this.arrowFrom = undefined;
            }}
            onPaste={this.onFileTransfer}
          />
        </div>
        {expanded && this.renderSuggestions()}
        <span key="mention-status" class="mention-status" role="status">
          {expanded
            ? localized('mentionResultsLabel', this.mentionResultsLabel).replaceAll(
                '{list}',
                () => this.suggestionLabel,
              )
            : this.mentionAnnouncement}
        </span>
        <div key="actions" part={busyBar ? 'actions busy' : 'actions'}>
          {attachmentsEnabled && (
            <button
              type="button"
              tabindex={0}
              key="attach"
              part="attach"
              hidden={busyBar}
              aria-label={localized('attachLabel', this.attachLabel)}
              disabled={disabled}
              onKeyDown={startKeyboardPress}
              onKeyUp={releaseKeyboardPress}
              onBlur={endKeyboardPress}
              onClick={this.openPicker}
            >
              <ki-icon key="paperclip" name="paperclip" />
            </button>
          )}
          <div key="tools" part="tools" hidden={busyBar} inert={disabled}>
            <slot key="slot-tools" name="tools" />
          </div>
          <span key="status" part="status" role="status" aria-live="polite">
            {busyBar
              ? localized('busyMessage', this.busyMessage ?? '')
              : this.status === 'streaming' && localized('writingMessage', this.writingMessage)}
          </span>
          <button
            type="button"
            tabindex={0}
            key="request"
            part={stopping ? 'stop' : 'send'}
            ref={(el) => {
              this.requestButton = el;
            }}
            aria-label={
              stopping
                ? localized('stopLabel', this.stopLabel)
                : localized('sendLabel', this.sendLabel)
            }
            disabled={stopping ? disabled : !this.canSend}
            onKeyDown={startKeyboardPress}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
            onClick={stopping ? this.stop : this.send}
          >
            <ki-icon key="glyph" name={stopping ? 'square' : 'arrow-up'} />
          </button>
        </div>
        <div key="feedback" part="feedback" aria-live="polite" aria-atomic="true">
          {this.feedback}
        </div>
        {attachmentsEnabled && (
          <input
            key="picker"
            hidden
            type="file"
            accept={this.accept ?? ''}
            multiple
            disabled={disabled}
            ref={(el) => {
              this.picker = el;
            }}
            onChange={this.onPick}
          />
        )}
      </div>
    );
  }
}
