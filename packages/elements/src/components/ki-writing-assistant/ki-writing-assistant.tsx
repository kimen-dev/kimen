import '../../../icons/check.js';
import '../../../icons/chevron-left.js';
import '../../../icons/chevron-right.js';
import '../../../icons/languages.js';
import '../../../icons/message-square.js';
import '../../../icons/minimize-2.js';
import '../../../icons/sparkles.js';
import '../../../icons/square.js';
import '../../../icons/wand-sparkles.js';
import {
  Build,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { resolveOverlayAnchor } from '../../utils/anchored-overlay';
import { focusThroughShadow } from '../../utils/shadow-focus';
import type { KiMenuSelectDetail } from '../ki-menu/ki-menu';
import {
  type KiWritingAction,
  type KiWritingOption,
  readActions,
  readVersions,
  rewriteDiff,
} from './ki-writing-assistant.model';

interface Editor extends HTMLElement {
  value: string | undefined;
  readOnly?: boolean | undefined;
  readonly?: boolean | undefined;
}
interface DraftContext {
  editor: Editor;
  draft: string;
}

interface Version {
  text: string;
  accepted: boolean;
}

function isEditor(element: Element | null): element is Editor {
  return (
    element instanceof HTMLElement &&
    (element.localName === 'ki-textarea' ||
      element.localName === 'ki-input' ||
      ('value' in element && typeof element.value === 'string'))
  );
}

/**
 * An editor-side toolbar for requesting, reviewing and revisiting rewrites.
 *
 * @whenToUse offer writing help within a text field while keeping acceptance and history in the writer’s hands.
 * @whenNotToUse chat with an assistant or submit a prompt.
 * @catalogAction ki-writing-action
 * @part toolbar - Writing actions, work status and version controls.
 * @part comparison - Text of the original and suggested rewrite.
 */
@Component({ tag: 'ki-writing-assistant', styleUrl: 'ki-writing-assistant.css', shadow: true })
export class KiWritingAssistant {
  @Element() host!: HTMLElement;

  /**
   * ID of a same-root field with a string value and a read-only property.
   * @format idref
   * @catalogRequired
   */
  @Prop({ attribute: 'for' }) target?: string;

  /**
   * Available writing actions and optional tone or translation choices. HTML accepts a JSON array.
   * @attributeType string
   */
  @Prop({ attribute: 'actions' }) actions?: readonly KiWritingAction[] | string;

  /**
   * Prior versions in order, or a count for application-managed history. HTML accepts JSON.
   * @attributeType string
   */
  @Prop({ attribute: 'versions' }) versions?: readonly string[] | number | string;

  /**
   * One-based active version for application-managed history. Omit to use the newest.
   * @minimum 1
   */
  @Prop() version?: number;

  /** Lock the attached editor while the application prepares a suggestion. */
  @Prop() loading = false;

  /**
   * Direct plain-text rewrite. An empty string proposes clearing the field.
   * For async actions, deliver the result with completeSuggestion and its request ID.
   */
  @Prop({ mutable: true }) suggestion: string | undefined;

  /** Name of the writing actions menu. */
  @Prop() menuLabel = 'Writing assistant';

  /** Default action to improve a draft. */
  @Prop() improveLabel = 'Improve writing';

  /** Default action to reduce length. */
  @Prop() shorterLabel = 'Make it shorter';

  /** Default action to change tone. */
  @Prop() toneLabel = 'Change tone';

  /** A tone choice. */
  @Prop() friendlyLabel = 'Friendly';

  /** A tone choice. */
  @Prop() professionalLabel = 'Professional';

  /** Default action to translate a draft. */
  @Prop() translateLabel = 'Translate';

  /** Default action to correct writing. */
  @Prop() fixLabel = 'Fix spelling and grammar';

  /** Return to the available actions from the choice menu. */
  @Prop() backLabel = 'Back to writing actions';

  /** Name of the stop request. */
  @Prop() stopLabel = 'Stop';

  /** Live status while the application writes. */
  @Prop() writingLabel = 'Writing…';

  /** Name of the backwards history request. */
  @Prop() previousLabel = 'Previous version';

  /** Name of the forwards history request. */
  @Prop() nextLabel = 'Next version';

  /** History announcement. The positions replace {version} and {total}. */
  @Prop() versionLabel = 'Version {version} of {total}';

  /** Name of the original side of the comparison. */
  @Prop() originalLabel = 'Original';

  /** Name of the proposed side of the comparison. */
  @Prop() rewriteLabel = 'Suggested rewrite';

  /** Apply the proposed rewrite. */
  @Prop() acceptLabel = 'Accept suggestion';

  /** Dismiss the proposed rewrite. */
  @Prop() rejectLabel = 'Reject suggestion';

  /** Visible provenance label on an accepted rewrite. */
  @Prop() aiLabel = 'AI';

  /** Accessible provenance description. */
  @Prop() aiTriggerLabel = 'AI-generated: about this content';

  /** Name of the provenance popover. */
  @Prop() aiPopoverLabel = 'About this content';

  /** The writer requests an action with the current draft, correlation ID and optional choice. */
  @Event({ eventName: 'ki-writing-action', cancelable: false })
  writingAction!: EventEmitter<{ id: string; option?: string; value: string; requestId: number }>;

  /** The writer requests cancellation of the current operation. */
  @Event({ eventName: 'ki-writing-stop', cancelable: false })
  writingStop!: EventEmitter<void>;

  /** The writer accepted a suggestion, which was applied to the editor. */
  @Event({ eventName: 'ki-writing-accept', cancelable: false })
  accepted!: EventEmitter<{ value: string }>;

  /** The writer dismissed a suggestion. */
  @Event({ eventName: 'ki-writing-reject', cancelable: false })
  rejected!: EventEmitter<{ value: string }>;

  /** Reports the one-based version chosen or requested from the application. */
  @Event({ eventName: 'ki-writing-version', cancelable: false })
  versionChanged!: EventEmitter<{ version: number; value?: string }>;

  @State() private draft = '';
  @State() private history: Version[] = [];
  @State() private index = 0;
  @State() private count: number | undefined;
  @State() private actionGroup: KiWritingAction | undefined;
  @State() private lastAction = '';
  @State() private acceptedDraft = false;
  @State() private hasEditor = false;
  @State() private proposal: (DraftContext & { value: string }) | undefined;

  private editor: Editor | undefined;
  private observer?: MutationObserver;
  private editorEvents?: AbortController;
  private restoreEditor: (() => void) | undefined;
  private menu: HTMLKiMenuElement | undefined;
  private reopenMenu = false;
  private nextRequestId = 0;
  private pending: (DraftContext & { id: number }) | undefined;
  private requireRequestId = false;
  private focusAfterRender: 'stop' | 'return' | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    if (!Build.isBrowser) return;
    this.observer = new MutationObserver(this.bindEditor);
    this.observer.observe(this.host.getRootNode(), {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['id'],
    });
    this.bindEditor();
  }

  componentWillLoad(): void {
    // The target may have changed after connection, before ordinary watchers start.
    this.bindEditor();
    this.setHistory();
    this.updateSuggestion();
  }

  componentDidRender(): void {
    const focus = this.focusAfterRender;
    this.focusAfterRender = undefined;
    if (focus) {
      requestAnimationFrame(() => {
        if (!this.host.isConnected || this.loading !== (focus === 'stop')) return;
        const root = this.host.getRootNode();
        if (
          (root instanceof Document || root instanceof ShadowRoot) &&
          root.activeElement &&
          root.activeElement !== this.host &&
          root.activeElement !== this.host.ownerDocument.body
        )
          return;
        const stop = this.host.shadowRoot?.getElementById('stop');
        if (focus === 'stop' && stop) focusThroughShadow(stop);
        else if (focus === 'return') this.returnFocus();
      });
    }
    if (!this.reopenMenu || !this.menu || this.loading) return;
    this.reopenMenu = false;
    this.menu.open = true;
    const menu = this.menu;
    requestAnimationFrame(() => {
      if (menu.open)
        menu.querySelector('ki-menu-item')?.shadowRoot?.querySelector('button')?.focus();
    });
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    // A move in the document disconnects and connects again: the request,
    // the suggestion and the history wait for the same editor.
    this.detachEditor();
  }

  @Watch('target')
  protected targetChanged(): void {
    this.bindEditor();
  }

  @Watch('loading')
  protected loadingChanged(): void {
    if (this.host.shadowRoot?.activeElement) {
      this.focusAfterRender = this.loading ? 'stop' : 'return';
    }
    this.updateLock();
  }

  private updateLock(): void {
    if (!this.loading) {
      this.restoreEditor?.();
      this.restoreEditor = undefined;
      return;
    }
    const editor = this.editor;
    if (!editor || this.restoreEditor) return;
    if (editor.localName.includes('-') && !customElements.get(editor.localName)) return;
    const busy = editor.getAttribute('aria-busy');
    const property =
      'readonly' in editor ? 'readonly' : 'readOnly' in editor ? 'readOnly' : undefined;
    const value = property && editor[property];
    const editable = editor.getAttribute('contenteditable');
    if (property) editor[property] = true;
    else if (editable !== null) editor.setAttribute('contenteditable', 'false');
    editor.setAttribute('aria-busy', 'true');
    this.restoreEditor = () => {
      if (property) editor[property] = value;
      else if (editable !== null) editor.setAttribute('contenteditable', editable);
      if (busy === null) editor.removeAttribute('aria-busy');
      else editor.setAttribute('aria-busy', busy);
    };
  }

  @Watch('versions')
  protected setHistory(): void {
    const versions = readVersions(this.versions);
    this.count = typeof versions === 'number' ? versions : undefined;
    this.history = Array.isArray(versions)
      ? versions.map((text) => ({ text, accepted: false }))
      : [];
    this.index = Math.max(0, this.history.length - 1);
    this.acceptedDraft = false;
  }

  private readonly bindEditor = (): void => {
    const node = this.target ? resolveOverlayAnchor(this.host, this.target) : null;
    const editor = isEditor(node) ? node : undefined;
    if (editor === this.editor) {
      if (!editor || this.editorEvents?.signal.aborted !== true) return;
    } else {
      this.releaseEditor();
      this.editor = editor;
      this.hasEditor = Build.isBrowser && editor !== undefined;
      this.setHistory();
    }
    this.readDraft();
    if (!Build.isBrowser || !editor) return;
    const events = new AbortController();
    this.editorEvents = events;
    const options = { signal: events.signal };
    editor.addEventListener('keydown', this.handleShortcut, options);
    editor.addEventListener('input', this.readDraft, options);
    void customElements.whenDefined(editor.localName).then(
      () => {
        if (events.signal.aborted) return;
        this.readDraft();
        this.updateSuggestion();
        this.updateLock();
      },
      () => undefined,
    );
    this.updateSuggestion();
    this.updateLock();
  };

  private releaseEditor(): void {
    if (this.editor) {
      this.invalidateRequest();
      this.clearSuggestion();
      this.actionGroup = undefined;
      this.lastAction = '';
      this.reopenMenu = false;
      if (this.menu) this.menu.open = false;
    }
    this.detachEditor();
    this.editor = undefined;
  }

  private detachEditor(): void {
    this.editorEvents?.abort();
    this.restoreEditor?.();
    this.restoreEditor = undefined;
  }

  private readonly readDraft = (): void => {
    const text = this.editor?.value ?? '';
    if (this.draft !== text) this.acceptedDraft = false;
    this.draft = text;
    if (this.pending && !this.matchesDraft(this.pending)) this.invalidateRequest();
    if (this.proposal && !this.matchesDraft(this.proposal)) this.clearSuggestion();
  };

  private matchesDraft(context: DraftContext): boolean {
    return context.editor === this.editor && context.draft === (context.editor.value ?? '');
  }

  private invalidateRequest(): void {
    if (this.pending) this.requireRequestId = true;
    this.pending = undefined;
  }

  private clearSuggestion(): void {
    this.proposal = undefined;
    this.suggestion = undefined;
  }

  @Watch('suggestion')
  protected updateSuggestion(): void {
    const value = this.suggestion;
    const editor = this.editor;
    if (value === undefined) {
      this.proposal = undefined;
    } else if (editor && typeof editor.value === 'string' && this.proposal?.value !== value) {
      if (this.pending && !this.matchesDraft(this.pending)) this.invalidateRequest();
      if (this.requireRequestId) {
        this.clearSuggestion();
        return;
      }
      this.proposal = { editor, draft: editor.value, value };
      this.pending = undefined;
    }
  }

  /**
   * Deliver an action result. Returns false if the request no longer belongs
   * to the attached editor and its current draft.
   */
  @Method()
  completeSuggestion(requestId: number, value: string): Promise<boolean> {
    const request = this.pending;
    if (request?.id !== requestId || !this.matchesDraft(request)) {
      return Promise.resolve(false);
    }
    this.pending = undefined;
    this.proposal = { editor: request.editor, draft: request.draft, value };
    this.suggestion = value;
    return Promise.resolve(true);
  }

  private applyDraft(text: string, accepted: boolean): void {
    if (!this.editor) return;
    this.editor.value = text;
    this.draft = text;
    this.acceptedDraft = accepted;
    this.editor.dispatchEvent(new globalThis.Event('input', { bubbles: true, composed: true }));
  }

  private get total(): number {
    return this.count ?? Math.max(this.history.length, 1);
  }

  private get position(): number {
    const value = this.version ?? this.total;
    return this.count
      ? Math.max(1, Math.min(this.total, Number.isFinite(value) ? Math.trunc(value) : this.total))
      : this.index + 1;
  }

  private moveVersion(direction: -1 | 1): boolean {
    const version = this.position + direction;
    if (this.loading || version < 1 || version > this.total) return false;
    if (this.count) {
      this.versionChanged.emit({ version });
      return true;
    }
    const entry = this.history[version - 1];
    if (!entry || !this.editor) return false;
    this.history[this.index] = { text: this.editor.value ?? '', accepted: this.acceptedDraft };
    this.index = version - 1;
    this.applyDraft(entry.text, entry.accepted);
    this.versionChanged.emit({ version, value: entry.text });
    return true;
  }

  private readonly handleShortcut = (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      !(event.ctrlKey || event.metaKey)
    )
      return;
    const key = event.key.toLowerCase();
    const previous = key === 'z' && event.shiftKey;
    const next = key === 'y' && !event.shiftKey;
    if ((previous || next) && this.moveVersion(previous ? -1 : 1)) event.preventDefault();
  };

  private readonly accept = (): void => {
    const proposal = this.proposal;
    if (!proposal || this.loading) return;
    if (!this.matchesDraft(proposal)) {
      this.clearSuggestion();
      return;
    }
    const { editor, value } = proposal;
    this.clearSuggestion();
    if (!this.count) {
      const history = [...this.history];
      history[this.index] = { text: editor.value ?? '', accepted: this.acceptedDraft };
      this.history = [...history, { text: value, accepted: true }];
      this.index = this.history.length - 1;
    }
    this.applyDraft(value, true);
    focusThroughShadow(editor);
    this.accepted.emit({ value });
  };

  private readonly reject = (): void => {
    const value = this.proposal?.value;
    if (value === undefined) return;
    this.clearSuggestion();
    this.returnFocus();
    this.rejected.emit({ value });
  };

  private returnFocus(): void {
    const trigger = this.host.shadowRoot?.querySelector<HTMLKiIconButtonElement>('#actions');
    if (trigger && !trigger.disabled) focusThroughShadow(trigger);
    else if (this.editor) focusThroughShadow(this.editor);
  }

  private get availableActions(): readonly KiWritingAction[] {
    const text = localizer(this.host, 'ki-writing-assistant');
    return (
      readActions(this.actions) ?? [
        { id: 'improve', label: text('improveLabel', this.improveLabel), icon: 'wand-sparkles' },
        { id: 'shorter', label: text('shorterLabel', this.shorterLabel), icon: 'minimize-2' },
        {
          id: 'tone',
          label: text('toneLabel', this.toneLabel),
          icon: 'message-square',
          options: [
            { id: 'friendly', label: text('friendlyLabel', this.friendlyLabel) },
            { id: 'professional', label: text('professionalLabel', this.professionalLabel) },
          ],
        },
        { id: 'translate', label: text('translateLabel', this.translateLabel), icon: 'languages' },
        { id: 'fix', label: text('fixLabel', this.fixLabel), icon: 'check' },
      ]
    );
  }

  private readonly choose = (event: CustomEvent<KiMenuSelectDetail>): void => {
    event.stopPropagation();
    const index = Number(event.detail.value);
    const group = this.actionGroup;
    const action = group ?? this.availableActions[index];
    const editor = this.editor;
    if (!action || !editor || this.loading) return;
    const option = group?.options?.[index - 1];
    if (group && index === 0) {
      this.actionGroup = undefined;
      this.reopenMenu = true;
      return;
    }
    if (!group && action.options?.length) {
      this.actionGroup = action;
      this.reopenMenu = true;
      return;
    }
    this.actionGroup = undefined;
    this.lastAction = option?.label ?? action.label;
    this.invalidateRequest();
    this.clearSuggestion();
    const id = ++this.nextRequestId;
    const draft = editor.value ?? '';
    this.pending = { id, editor, draft };
    this.writingAction.emit({
      id: action.id,
      requestId: id,
      value: draft,
      ...(option ? { option: option.id } : {}),
    });
  };

  private readonly stop = (): void => {
    this.invalidateRequest();
    this.writingStop.emit();
  };

  render() {
    const text = localizer(this.host, 'ki-writing-assistant');
    const group = this.actionGroup;
    const proposal = this.proposal;
    const comparison =
      proposal && this.matchesDraft(proposal)
        ? rewriteDiff(proposal.draft, proposal.value)
        : undefined;
    const options: readonly KiWritingOption[] = group
      ? [{ id: 'back', label: text('backLabel', this.backLabel) }, ...(group.options ?? [])]
      : this.availableActions;
    const versionText = text('versionLabel', this.versionLabel)
      .replace('{version}', String(this.position))
      .replace('{total}', String(this.total));
    return (
      <div>
        <div part="toolbar" aria-label={text('menuLabel', this.menuLabel)} role="group">
          {this.loading
            ? [
                <ki-spinner
                  size="sm"
                  label={text('writingLabel', this.writingLabel)}
                  aria-hidden="true"
                />,
                <span class="action" role="status">
                  {text('writingLabel', this.writingLabel)}
                </span>,
                <ki-button
                  id="stop"
                  size="xs"
                  variant="secondary"
                  type="button"
                  onClick={this.stop}
                >
                  <ki-icon slot="start" name="square" />
                  {text('stopLabel', this.stopLabel)}
                </ki-button>,
              ]
            : [
                <ki-icon-button
                  id="actions"
                  size="sm"
                  variant="quaternary"
                  label={text('menuLabel', this.menuLabel)}
                  disabled={!options.length}
                >
                  <ki-icon name="sparkles" />
                </ki-icon-button>,
                <ki-menu
                  anchor="actions"
                  label={group?.label ?? text('menuLabel', this.menuLabel)}
                  onKi-select={this.choose}
                  ref={(menu) => {
                    this.menu = menu;
                  }}
                >
                  {options.map((option, index) => (
                    <ki-menu-item key={`${group?.id ?? ''}:${String(index)}`} value={String(index)}>
                      {option.icon && <ki-icon slot="start" name={option.icon} />}
                      {option.label}
                    </ki-menu-item>
                  ))}
                </ki-menu>,
                <span class="action">{this.lastAction}</span>,
                this.acceptedDraft && (
                  <ki-ai-label
                    label={text('aiLabel', this.aiLabel)}
                    triggerLabel={text('aiTriggerLabel', this.aiTriggerLabel)}
                    popoverLabel={text('aiPopoverLabel', this.aiPopoverLabel)}
                    explanation={text('aiTriggerLabel', this.aiTriggerLabel)}
                  />
                ),
                <div class="versions">
                  <ki-icon-button
                    size="xs"
                    variant="quaternary"
                    label={text('previousLabel', this.previousLabel)}
                    disabled={this.position <= 1}
                    onClick={() => this.moveVersion(-1)}
                  >
                    <ki-icon name="chevron-left" />
                  </ki-icon-button>
                  <span role="status">
                    <span class="sr-only">{versionText}</span>
                    <span aria-hidden="true">
                      {this.position} / {this.total}
                    </span>
                  </span>
                  <ki-icon-button
                    size="xs"
                    variant="quaternary"
                    label={text('nextLabel', this.nextLabel)}
                    disabled={this.position >= this.total}
                    onClick={() => this.moveVersion(1)}
                  >
                    <ki-icon name="chevron-right" />
                  </ki-icon-button>
                </div>,
              ]}
        </div>
        {!this.loading && comparison && (
          <section part="comparison" aria-label={text('rewriteLabel', this.rewriteLabel)}>
            <div class="original">
              <strong>{text('originalLabel', this.originalLabel)}</strong>
              <span class="diff">
                {comparison.start}
                <del>{comparison.removed}</del>
                {comparison.end}
              </span>
            </div>
            <div class="rewrite">
              <strong>{text('rewriteLabel', this.rewriteLabel)}</strong>
              <span class="diff">
                {comparison.start}
                <ins>{comparison.added}</ins>
                {comparison.end}
              </span>
            </div>
            <div class="review">
              <ki-button type="button" size="sm" variant="secondary" onClick={this.reject}>
                {text('rejectLabel', this.rejectLabel)}
              </ki-button>
              <ki-button type="button" size="sm" disabled={!this.hasEditor} onClick={this.accept}>
                {text('acceptLabel', this.acceptLabel)}
              </ki-button>
            </div>
          </section>
        )}
      </div>
    );
  }
}
