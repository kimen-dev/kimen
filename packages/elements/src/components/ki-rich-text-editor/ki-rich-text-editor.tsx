import { AttachInternals, Component, Element, h, Listen, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import { normalizeLengthLimit } from '../../utils/field-count';
import {
  FieldMessage,
  fieldDescribedBy,
  fieldInvalid,
  fieldText,
  fieldValidationMessage,
} from '../../utils/field-message';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { RICH_TEXT_ORIGINS_ATTRIBUTE } from '../../utils/url-scheme';
import { parseOriginScope } from '../ki-markdown/ki-markdown.behavior';
import {
  caret,
  changeBlockKind,
  documentText,
  EditorHistory,
  emptyBlock,
  ends,
  linkSpan,
  type Block,
  type Mark,
  markSelection,
  type Marks,
  replaceSelection,
  runAt,
  samePoint,
  selectedRuns,
  type Snapshot,
  type Span,
  splitBlock,
  startPoint,
} from './editor-model';
import { endSelection, readSelection, writeSelection } from './editor-selection';
import { defaultToolbar, type Tool, toolbarActions, toolGlyph } from './editor-tools';
import { fromHtmlTree, fromMarkdown, linkDestination, toHtml, toMarkdown } from './editor-value';

export type KiRichTextEditorFormat = 'html' | 'markdown';

const keyboardPress = {
  onKeyDown: startKeyboardPress,
  onKeyUp: releaseKeyboardPress,
  onBlur: endKeyboardPress,
};

const shortcuts: Partial<Record<string, Tool>> = { b: 'bold', i: 'italic', k: 'link' };
const marks: readonly Mark[] = ['bold', 'italic', 'code'];
const nativeInsertion =
  /^(insertText|insertReplacementText|insertCompositionText|insertFromComposition|insertTranspose)$/u;
const coalescedEdit = /^(insertText|deleteContentBackward|deleteContentForward)$/u;

/**
 * A form field for writing formatted text with a compact keyboard-accessible toolbar.
 *
 * @whenToUse collect release notes, comments, or descriptions with marks, headings, lists, and links.
 * @whenNotToUse collect plain multi-line text (ki-textarea) or an agent prompt (ki-prompt-input).
 * @part label - Visible field label.
 * @part field - Editor frame.
 * @part toolbar - Formatting toolbar.
 * @part editor - Multiline editing surface.
 * @part footer - Active value format and word count.
 * @part link-editor - Inline link destination controls.
 * @part help - Instruction beneath the field.
 * @part error - Live validation error beneath the field.
 * @event input - Bubbles after a user edit with the current value already available.
 * @event change - Bubbles when focus leaves the editor after a user edit.
 */
@Component({
  tag: 'ki-rich-text-editor',
  styleUrls: ['../../utils/field-message.css', 'ki-rich-text-editor.css'],
  shadow: true,
  formAssociated: true,
})
export class KiRichTextEditor {
  @Element() private readonly host!: HTMLElement;
  @AttachInternals() private readonly internals!: ElementInternals;

  /**
   * Visible label and accessible name of the multiline textbox.
   * @catalogRequired
   */
  @Prop({ reflect: true }) label!: string;
  /** Live sanitized document in the selected format. The value attribute supplies the reset default. */
  @Prop({ mutable: true }) value = '';
  /** Format used to read, write and submit value. Changing it converts the live draft. */
  @Prop({ reflect: true }) format: KiRichTextEditorFormat = 'html';
  /** Ordered tools (bold, italic, code, p, h1–h6, ul, ol, blockquote, link, undo, redo), separated by spaces or commas. Use | to divide groups or an empty string to hide the toolbar. */
  @Prop() toolbar = defaultToolbar;
  /** Example or hint displayed in an empty editor. */
  @Prop() placeholder?: string;
  /** Key used in form data. */
  @Prop({ reflect: true }) name?: string;
  /** Requires visible text before submitting the form. */
  @Prop({ reflect: true }) required = false;
  /**
   * Soft maximum measured in UTF-16 code units of plain text, including line breaks.
   * Longer drafts stay editable and fail form validation.
   * @minimum 0
   * @maximum 2147483647
   */
  @Prop({ reflect: true }) maxlength?: number;
  /** Prevents all editing, removes focus and omits the value from forms. */
  @Prop({ reflect: true }) disabled = false;
  /** Keeps content focusable and selectable and submits it without validation. */
  @Prop({ reflect: true }) readonly = false;
  /** Text shown beneath the editor and read as its description. */
  @Prop() helpText?: string;
  /** Replaces the default constraint message when an invalid answer is reported. */
  @Prop() errorText?: string;

  /** Accessible name of the toolbar. */
  @Prop() toolbarLabel = 'Formatting';
  /** Accessible label of the paragraph action. */
  @Prop() paragraphLabel = 'Paragraph';
  /** Accessible heading action label. The placeholder {level} is replaced with the heading level. */
  @Prop() headingLabel = 'Heading {level}';
  /** Accessible label of the bold toggle. */
  @Prop() boldLabel = 'Bold';
  /** Accessible label of the italic toggle. */
  @Prop() italicLabel = 'Italic';
  /** Accessible label of the inline code toggle. */
  @Prop() codeLabel = 'Inline code';
  /** Accessible label of the bulleted list toggle. */
  @Prop() bulletListLabel = 'Bulleted list';
  /** Accessible label of the numbered list toggle. */
  @Prop() orderedListLabel = 'Numbered list';
  /** Accessible label of the quote toggle. */
  @Prop() quoteLabel = 'Quote';
  /** Accessible label of the link action. */
  @Prop() linkLabel = 'Link';
  /** Accessible label of the undo action. */
  @Prop() undoLabel = 'Undo';
  /** Accessible label of the redo action. */
  @Prop() redoLabel = 'Redo';
  /** Visible label of the link URL input. */
  @Prop() linkUrlLabel = 'Link address';
  /** Text of the action that applies the link. */
  @Prop() applyLinkLabel = 'Apply link';
  /** Text of the action that removes the link. */
  @Prop() removeLinkLabel = 'Remove link';
  /** Text of the action that closes the link editor. */
  @Prop() cancelLinkLabel = 'Cancel';
  /** Error shown when a link address is unavailable under the URL policy. */
  @Prop() linkErrorLabel = 'Enter an allowed link address.';
  /** Required-field validation message. */
  @Prop() requiredLabel = 'Enter text.';
  /** Validation message for too much text. */
  @Prop() maxlengthLabel = 'Shorten the text to fit the character limit.';
  /** Footer label when the field serializes HTML. */
  @Prop() htmlLabel = 'Value: HTML';
  /** Footer label when the field serializes Markdown. */
  @Prop() markdownLabel = 'Value: Markdown';
  /** Footer word count template. The placeholder {count} is replaced with the localized count. */
  @Prop() wordCountLabel = '{count} words';
  /** Singular footer word count template. The placeholder {count} is replaced with the localized count. */
  @Prop() wordCountSingularLabel = '{count} word';

  @State() private formDisabled = false;
  @State() private plain = '';
  @State() private pressed = '';
  @State() private message = '';
  @State() private showError = false;
  @State() private linkEditor: { address: string; error: boolean; removable: boolean } | undefined;

  private surface: HTMLDivElement | undefined;
  private linkField: HTMLInputElement | undefined;
  private focusLink = false;
  private linkSelection: Span | undefined;
  private blocks: readonly Block[] = [emptyBlock];
  private selection = caret(startPoint);
  private history = new EditorHistory();
  private pendingMarks: { selection: Span; marks: Marks } | undefined;
  private nativeEdit: Snapshot | undefined;
  private composing = false;
  private serialized = '';
  private committed = '';
  private edited = false;
  private customValidity = '';
  private resetValue: string | null = null;
  private resetFormat: KiRichTextEditorFormat = 'html';
  private origins: readonly string[] | undefined;

  private get unavailable(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get editable(): boolean {
    return !this.unavailable && !this.readonly;
  }

  private get markdown(): boolean {
    return this.format === 'markdown';
  }

  /** Current form constraint flags. */
  get validity(): ValidityState {
    return this.internals.validity;
  }

  /** Current native form validation message. */
  get validationMessage(): string {
    return this.internals.validationMessage;
  }

  /** Whether the field participates in constraint validation. */
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  /** Checks the field's constraints and fires invalid if any fail. */
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  /** Checks constraints and asks the browser to present the current error. */
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  /** Sets an application validation error. Pass an empty string to clear it. */
  setCustomValidity(message: string): void {
    this.customValidity = message;
    this.syncForm();
  }

  componentWillLoad(): void {
    this.origins = parseOriginScope(this.host.getAttribute(RICH_TEXT_ORIGINS_ATTRIBUTE));
    const format = this.markdown ? 'markdown' : 'html';
    this.captureResetDefault(format);
    this.loadValue(this.value, format);
  }

  componentDidLoad(): void {
    this.paint();
    this.syncForm();
  }

  componentDidRender(): void {
    if (this.focusLink && this.linkField) {
      this.focusLink = false;
      this.linkField.focus();
    }
  }

  @Watch('value')
  protected valueChanged(value: string): void {
    const format = this.markdown ? 'markdown' : 'html';
    this.captureResetDefault(format);
    if (value !== this.serialized) this.loadValue(value, format);
  }

  @Watch('format')
  protected formatChanged(_format: KiRichTextEditorFormat, previous: KiRichTextEditorFormat): void {
    this.captureResetDefault(previous === 'markdown' ? 'markdown' : 'html');
    this.publish();
    this.committed = this.serialize(this.blocks);
    this.edited = false;
  }

  @Watch('required')
  @Watch('readonly')
  @Watch('disabled')
  @Watch('maxlength')
  @Watch('errorText')
  @Watch('requiredLabel')
  @Watch('maxlengthLabel')
  protected constraintsChanged(): void {
    if (!this.editable) this.linkEditor = undefined;
    if (this.unavailable) {
      const focused = this.host.shadowRoot?.activeElement;
      if (focused instanceof HTMLElement) focused.blur();
    }
    this.paint(
      this.surface === this.host.shadowRoot?.activeElement ? this.selection : undefined,
      true,
    );
    this.syncForm();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.constraintsChanged();
  }

  formResetCallback(): void {
    this.showError = false;
    this.internals.states.delete('user-invalid');
    this.captureResetDefault(this.markdown ? 'markdown' : 'html');
    this.loadValue(this.resetValue, this.resetFormat);
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.loadValue(state, 'html');
  }

  @Listen('invalid')
  protected onInvalid(): void {
    this.revealError();
  }

  @Listen('selectionchange', { target: 'document' })
  protected onSelectionChange(): void {
    this.rememberSelection();
  }

  private readonly destination = (url: string): string | undefined =>
    linkDestination(url, this.host.ownerDocument.baseURI, this.origins);

  private captureResetDefault(format: KiRichTextEditorFormat): void {
    const value = this.host.getAttribute('value');
    if (value === this.resetValue) return;
    this.resetValue = value;
    this.resetFormat = format;
  }

  private readHtml(html: string): Block[] {
    const template = this.host.ownerDocument.createElement('template');
    // Keep untrusted markup in the template's inert document. Only model data leaves it.
    template.innerHTML = html;
    return fromHtmlTree(template.content.childNodes, this.destination);
  }

  private loadValue(value: string | null | undefined, format: KiRichTextEditorFormat): void {
    const source = value ?? '';
    this.blocks =
      format === 'markdown' ? fromMarkdown(source, this.destination) : this.readHtml(source);
    this.history = new EditorHistory();
    this.selection = caret(startPoint);
    this.pendingMarks = undefined;
    this.linkEditor = undefined;
    this.nativeEdit = undefined;
    this.paint(this.surface === this.host.shadowRoot?.activeElement ? this.selection : undefined);
    this.publish();
    this.committed = this.serialized;
    this.edited = false;
    this.updatePressed();
  }

  private serialize(blocks: readonly Block[]): string {
    return this.markdown ? toMarkdown(blocks) : toHtml(blocks);
  }

  private publish(): void {
    this.plain = documentText(this.blocks);
    this.serialized = this.serialize(this.blocks);
    if (this.value !== this.serialized) this.value = this.serialized;
    this.syncForm();
  }

  private syncForm(): void {
    // Form submission uses the requested format. Browser restoration always
    // receives canonical HTML, so it remains readable after a format change.
    const state = this.markdown ? toHtml(this.blocks) : this.serialized;
    this.internals.setFormValue(this.unavailable ? null : this.serialized, state);
    const limit = normalizeLengthLimit(this.maxlength);
    const valueMissing = this.editable && this.required && !this.plain.trim();
    const tooLong = this.editable && limit !== undefined && this.plain.length > limit;
    const customError = this.editable && this.customValidity !== '';
    const error = valueMissing || tooLong || customError;
    const fallback = valueMissing
      ? this.localize('requiredLabel', this.requiredLabel) || 'Enter text.'
      : this.localize('maxlengthLabel', this.maxlengthLabel) ||
        'Shorten the text to fit the character limit.';
    const message = error
      ? fieldValidationMessage(customError ? this.customValidity : '', this.errorText, fallback)
      : '';
    this.internals.setValidity({ valueMissing, tooLong, customError }, message, this.surface);
    this.message = message;
    if (!error) {
      this.showError = false;
      this.internals.states.delete('user-invalid');
    }
  }

  private revealError(): void {
    if (this.editable && this.message) {
      this.showError = true;
      this.internals.states.add('user-invalid');
    }
  }

  private paint(selection?: Span, preserveNativeCaret = false): void {
    if (!this.surface) return;
    const html = toHtml(this.blocks, true, this.readonly && !this.unavailable);
    // This serialization contains only the editor's fixed vocabulary and escaped values.
    const repaint = html !== this.surface.innerHTML;
    if (repaint) this.surface.innerHTML = html;
    if (selection && (repaint || !preserveNativeCaret)) writeSelection(this.surface, selection);
  }

  private rememberSelection(): void {
    if (!this.surface || this.composing) return;
    const selection = readSelection(this.surface);
    if (!selection) return;
    this.selection = selection;
    if (
      this.pendingMarks &&
      (!samePoint(this.pendingMarks.selection.anchor, selection.anchor) ||
        !samePoint(this.pendingMarks.selection.focus, selection.focus) ||
        this.pendingMarks.selection.focus.affinity !== selection.focus.affinity)
    )
      this.pendingMarks = undefined;
    this.updatePressed();
  }

  private updatePressed(): void {
    const selection = this.selection;
    const runs = samePoint(selection.anchor, selection.focus)
      ? [this.pendingMarks?.marks ?? runAt(this.blocks, selection.focus) ?? {}]
      : selectedRuns(this.blocks, selection);
    const active: Tool[] = [];
    for (const mark of marks) {
      if (runs.length && runs.every((run) => run[mark])) active.push(mark);
    }
    if (runs.length && runs.every((run) => run.href)) active.push('link');
    const [start, end] = ends(selection);
    const kind = this.blocks[start.block]?.kind;
    const last = end.block > start.block && end.offset === 0 ? end.block : end.block + 1;
    if (kind && this.blocks.slice(start.block, last).every((block) => block.kind === kind)) {
      active.push(kind);
    }
    this.pressed = active.join(' ');
  }

  private snapshot(): Snapshot {
    return { blocks: this.blocks, selection: this.selection };
  }

  private edit(
    next: Snapshot,
    inputType: string,
    notify = true,
    record = true,
    before = this.snapshot(),
  ): boolean {
    const changed = toHtml(next.blocks, true) !== toHtml(this.blocks, true);
    if (changed && record) {
      this.history.record(
        before,
        next.selection,
        coalescedEdit.test(inputType) ? inputType : undefined,
      );
    }
    this.blocks = next.blocks;
    this.selection = next.selection;
    this.paint(this.selection, !notify);
    this.updatePressed();
    if (changed) {
      this.edited = true;
      this.publish();
      if (notify)
        this.host.dispatchEvent(
          new InputEvent('input', { bubbles: true, composed: true, inputType }),
        );
    }
    return changed;
  }

  private readonly onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.shadowRoot?.contains(next)) return;
    this.linkEditor = undefined;
    this.linkSelection = undefined;
    if (this.edited) this.revealError();
    if (this.edited && this.committed !== this.serialized) {
      this.committed = this.serialized;
      this.edited = false;
      this.host.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
    this.edited = false;
  };

  private readonly focusSurface = (): void => {
    if (!this.surface || this.unavailable) return;
    this.surface.focus();
    writeSelection(this.surface, this.selection);
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.editable || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey))
      return;
    const key = event.key.toLowerCase();
    const tool =
      key === 'z'
        ? event.shiftKey
          ? 'redo'
          : 'undo'
        : key === 'y' && event.ctrlKey && !event.shiftKey
          ? 'redo'
          : !event.shiftKey && Object.hasOwn(shortcuts, key)
            ? shortcuts[key]
            : undefined;
    if (!tool) return;
    event.preventDefault();
    this.activate(tool);
  };

  @Listen('beforeinput')
  protected onBeforeInput(event: InputEvent): void {
    if (!this.surface || !event.composedPath().includes(this.surface)) return;
    if (!this.editable) {
      event.preventDefault();
      return;
    }
    if (this.composing || event.isComposing) return;
    this.rememberSelection();
    this.nativeEdit = this.snapshot();
    const type = event.inputType;
    if (!event.cancelable) return;
    // At a forward caret the browser may inherit formatting from the previous run.
    const forwardCaret =
      this.selection.focus.affinity === 'forward' &&
      samePoint(this.selection.anchor, this.selection.focus);
    if (type === 'historyUndo' || type === 'historyRedo') {
      event.preventDefault();
      this.activate(type === 'historyUndo' ? 'undo' : 'redo');
    } else if (type === 'insertParagraph') {
      event.preventDefault();
      this.pendingMarks = undefined;
      this.edit(splitBlock(this.blocks, this.selection), type);
    } else if (
      type === 'insertLineBreak' ||
      (type === 'insertText' &&
        (this.pendingMarks || !this.plain || forwardCaret) &&
        event.data !== null)
    ) {
      event.preventDefault();
      const text = type === 'insertLineBreak' ? '\n' : (event.data ?? '');
      const inherited = this.pendingMarks?.marks ?? runAt(this.blocks, this.selection.focus);
      const next = replaceSelection(
        this.blocks,
        this.selection,
        [{ kind: 'p', runs: [{ ...inherited, text }] }],
        true,
      );
      if (this.pendingMarks)
        this.pendingMarks = { selection: next.selection, marks: this.pendingMarks.marks };
      this.edit(next, type);
    } else if (
      type.startsWith('format') ||
      (type.startsWith('insert') && !nativeInsertion.test(type))
    ) {
      // Clipboard input is handled separately, before the editing host can insert anything.
      event.preventDefault();
    }
  }

  private readonly onInput = (event: InputEvent): void => {
    if (
      !this.editable ||
      this.composing ||
      event.isComposing ||
      !this.readNativeEdit(event.inputType, false)
    )
      event.stopPropagation();
  };

  private readNativeEdit(inputType: string, notify: boolean): boolean {
    if (!this.surface) return false;
    const before = this.nativeEdit ?? this.snapshot();
    this.nativeEdit = undefined;
    const blocks = fromHtmlTree(this.surface.childNodes, this.destination, true);
    const selection = readSelection(this.surface) ?? endSelection(this.surface);
    return this.edit({ blocks, selection }, inputType, notify, true, before);
  }

  private readonly onCompositionStart = (): void => {
    this.rememberSelection();
    this.nativeEdit = this.snapshot();
    this.composing = true;
  };

  private readonly onCompositionEnd = (): void => {
    this.composing = false;
    if (this.editable) this.readNativeEdit('insertCompositionText', true);
  };

  private readonly onPaste = (event: ClipboardEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (!this.editable || !event.clipboardData) return;
    this.rememberSelection();
    const html = event.clipboardData.getData('text/html');
    const text = event.clipboardData.getData('text/plain');
    if (!html && !text) return;
    const blocks = html
      ? this.readHtml(html)
      : text
          .replace(/\r\n?/gu, '\n')
          .split('\n')
          .map((line): Block => ({ kind: 'p', runs: [{ text: line }] }));
    this.pendingMarks = undefined;
    this.edit(replaceSelection(this.blocks, this.selection, blocks, !html), 'insertFromPaste');
  };

  private readonly preventDefault = (event: Event): void => {
    event.preventDefault();
  };

  private readonly onSurfaceClick = (event: MouseEvent): void => {
    this.linkEditor = undefined;
    this.linkSelection = undefined;
    if (
      (this.editable || this.unavailable) &&
      event.target instanceof HTMLElement &&
      event.target.closest('a')
    )
      event.preventDefault();
  };

  private activate(tool: Tool): void {
    if (!this.editable) return;
    this.rememberSelection();
    this.history.endGroup();
    if (tool === 'link') {
      const selection = linkSpan(this.blocks, this.selection);
      const runs = selectedRuns(this.blocks, selection);
      const href = runs[0]?.href;
      this.linkSelection = selection;
      this.linkEditor = {
        address: href && runs.every((run) => run.href === href) ? href : '',
        error: false,
        removable: runs.some((run) => Boolean(run.href)),
      };
      this.focusLink = true;
      return;
    }

    this.focusSurface();
    if (tool === 'undo' || tool === 'redo') {
      const next = this.history[tool](this.snapshot());
      this.pendingMarks = undefined;
      if (next) this.edit(next, tool === 'undo' ? 'historyUndo' : 'historyRedo', true, false);
    } else if (tool === 'bold' || tool === 'italic' || tool === 'code') {
      const on = !this.pressed.split(' ').includes(tool);
      if (samePoint(this.selection.anchor, this.selection.focus)) {
        const previous = this.pendingMarks?.marks ?? runAt(this.blocks, this.selection.focus);
        this.pendingMarks = {
          selection: this.selection,
          marks: { ...previous, [tool]: on ? true : undefined },
        };
        this.updatePressed();
      } else {
        this.edit(
          {
            blocks: markSelection(this.blocks, this.selection, tool, on ? true : undefined),
            selection: this.selection,
          },
          'format' + tool,
        );
      }
    } else {
      this.pendingMarks = undefined;
      this.edit(
        { blocks: changeBlockKind(this.blocks, this.selection, tool), selection: this.selection },
        'formatBlock',
      );
    }
  }

  private readonly closeLink = (): void => {
    if (this.linkSelection) this.selection = this.linkSelection;
    this.linkEditor = undefined;
    this.linkSelection = undefined;
    this.focusSurface();
  };

  private readonly setLink = (remove = false): void => {
    if (!this.linkEditor || !this.linkSelection || !this.editable) return;
    const href = remove ? undefined : this.destination(this.linkEditor.address);
    if (!remove && !href) {
      this.linkEditor = { ...this.linkEditor, error: true };
      this.linkField?.focus();
      return;
    }
    const selection = this.linkSelection;
    this.closeLink();
    this.pendingMarks = undefined;
    const next =
      href && samePoint(selection.anchor, selection.focus)
        ? replaceSelection(
            this.blocks,
            selection,
            [{ kind: 'p', runs: [{ text: href, href }] }],
            true,
          )
        : { blocks: markSelection(this.blocks, selection, 'href', href), selection };
    this.edit(next, 'insertLink');
  };

  private readonly onLinkInput = (event: Event): void => {
    event.stopPropagation();
    if (this.linkEditor && this.linkField) {
      this.linkEditor = { ...this.linkEditor, address: this.linkField.value, error: false };
    }
  };

  @Listen('keydown')
  protected onLinkKeyDown(event: KeyboardEvent): void {
    const path = event.composedPath();
    if (
      !this.linkEditor ||
      !path.some(
        (node) => node instanceof HTMLElement && node.getAttribute('part') === 'link-editor',
      )
    )
      return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeLink();
    } else if (
      event.key === 'Enter' &&
      this.linkField &&
      path.includes(this.linkField) &&
      !event.isComposing &&
      !consumeRepeatedEnter(event)
    ) {
      event.preventDefault();
      this.setLink();
    }
  }

  private toolLabel(tool: Tool): string {
    switch (tool) {
      case 'bold':
        return this.localize('boldLabel', this.boldLabel);
      case 'italic':
        return this.localize('italicLabel', this.italicLabel);
      case 'code':
        return this.localize('codeLabel', this.codeLabel);
      case 'link':
        return this.localize('linkLabel', this.linkLabel);
      case 'undo':
        return this.localize('undoLabel', this.undoLabel);
      case 'redo':
        return this.localize('redoLabel', this.redoLabel);
      case 'p':
        return this.localize('paragraphLabel', this.paragraphLabel);
      case 'ul':
        return this.localize('bulletListLabel', this.bulletListLabel);
      case 'ol':
        return this.localize('orderedListLabel', this.orderedListLabel);
      case 'blockquote':
        return this.localize('quoteLabel', this.quoteLabel);
      default:
        return this.localize('headingLabel', this.headingLabel).replace('{level}', tool.slice(1));
    }
  }

  private renderTool(tool: Tool | '|', index: number) {
    if (tool === '|') return <span class="separator" key={index} aria-hidden="true" />;
    const label = this.toolLabel(tool);
    const history = tool === 'undo' || tool === 'redo';
    const unavailable =
      !this.editable ||
      (tool === 'undo' && !this.history.canUndo) ||
      (tool === 'redo' && !this.history.canRedo);
    return (
      <button
        key={tool}
        class="tool"
        type="button"
        aria-label={label}
        title={label}
        aria-pressed={history ? undefined : String(this.pressed.split(' ').includes(tool))}
        disabled={unavailable}
        onMouseDown={this.preventDefault}
        {...keyboardPress}
        onClick={() => {
          this.activate(tool);
        }}
      >
        {toolGlyph(tool)}
      </button>
    );
  }

  private renderLink() {
    if (!this.linkEditor) return null;
    const { address, error, removable } = this.linkEditor;
    return (
      <div part="link-editor" role="group" aria-label={this.localize('linkLabel', this.linkLabel)}>
        <label class="address">
          {this.localize('linkUrlLabel', this.linkUrlLabel)}
          <input
            type="text"
            inputMode="url"
            value={address}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? 'link-error' : undefined}
            ref={(element) => {
              this.linkField = element;
            }}
            onInput={this.onLinkInput}
            onChange={(event) => {
              event.stopPropagation();
            }}
          />
        </label>
        <button
          class="apply"
          type="button"
          {...keyboardPress}
          onClick={() => {
            this.setLink();
          }}
        >
          {this.localize('applyLinkLabel', this.applyLinkLabel)}
        </button>
        {removable && (
          <button
            type="button"
            {...keyboardPress}
            onClick={() => {
              this.setLink(true);
            }}
          >
            {this.localize('removeLinkLabel', this.removeLinkLabel)}
          </button>
        )}
        <button type="button" {...keyboardPress} onClick={this.closeLink}>
          {this.localize('cancelLinkLabel', this.cancelLinkLabel)}
        </button>
        <span class="link-error" id="link-error" aria-live="polite">
          {error ? this.localize('linkErrorLabel', this.linkErrorLabel) : ''}
        </span>
      </div>
    );
  }

  private localize(key: string, value: string): string {
    return localizer(this.host, 'ki-rich-text-editor')(key, value);
  }

  private unwatchLocale: (() => void) | undefined;

  // Private: a public lifecycle method would change the frozen root signature.
  private connectedCallback(): void {
    this.unwatchLocale?.();
    // The validation message is written outside render, so it follows the locale too.
    this.unwatchLocale = watchLocale(this.host, () => {
      this.syncForm();
    });
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-rich-text-editor');
    const actions = toolbarActions(this.toolbar);
    const messages = { help: fieldText(this.helpText), error: this.showError ? this.message : '' };
    const words = this.plain.trim().match(/\S+/gu)?.length ?? 0;
    const count = (
      words === 1
        ? text('wordCountSingularLabel', this.wordCountSingularLabel)
        : text('wordCountLabel', this.wordCountLabel)
    ).replace('{count}', words.toLocaleString());
    return (
      <div class="layout" onFocusout={this.onFocusOut}>
        <div part="label" id="label">
          {this.label}
        </div>
        <div part="field">
          {actions.length > 0 && (
            <ki-toolbar
              part="toolbar"
              variant="inline"
              label={text('toolbarLabel', this.toolbarLabel)}
            >
              {actions.map((tool, index) => this.renderTool(tool, index))}
            </ki-toolbar>
          )}
          {this.renderLink()}
          <div
            part="editor"
            role="textbox"
            aria-labelledby="label"
            aria-describedby={fieldDescribedBy(messages)}
            aria-invalid={fieldInvalid(messages)}
            aria-multiline="true"
            aria-required={this.required && this.editable ? 'true' : undefined}
            aria-readonly={this.readonly ? 'true' : undefined}
            aria-disabled={this.unavailable ? 'true' : undefined}
            aria-placeholder={this.placeholder}
            contentEditable={this.editable ? 'true' : 'false'}
            tabIndex={this.unavailable ? -1 : 0}
            data-empty={
              !this.plain && this.blocks.length === 1 && this.blocks[0]?.kind === 'p'
                ? ''
                : undefined
            }
            data-placeholder={this.placeholder}
            ref={(element) => {
              this.surface = element;
            }}
            onKeyDown={this.onKeyDown}
            onInput={this.onInput}
            onCompositionstart={this.onCompositionStart}
            onCompositionend={this.onCompositionEnd}
            onPaste={this.onPaste}
            onDrop={this.preventDefault}
            onDragOver={this.preventDefault}
            onClick={this.onSurfaceClick}
          />
          <div part="footer">
            <span>
              {this.markdown
                ? text('markdownLabel', this.markdownLabel)
                : text('htmlLabel', this.htmlLabel)}
            </span>
            <span>{count}</span>
          </div>
        </div>
        <FieldMessage {...messages} />
      </div>
    );
  }
}
