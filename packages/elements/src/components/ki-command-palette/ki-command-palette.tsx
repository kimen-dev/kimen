import '../../../icons/search.js';
import {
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
import { isWithinOverlay, overlayParent, overlayTrigger } from '../../utils/overlay-dismissal';
import { activeElementThroughShadow, focusThroughShadow } from '../../utils/shadow-focus';
import { consumeRepeatedEnter, getVerticalKeyboardIntent } from '../../utils/keyboard-intent';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { rovingFocusIndex } from '../../utils/roving-focus';
import {
  commandGroups,
  type KiCommandEntry,
  type KiCommandMatch,
  matchesShortcut,
} from './ki-command-palette.search';
import { localizer, watchLocale } from '../../utils/locale';

export interface KiCommandDetail {
  /** Identifier of the command the user ran. */
  id: string;
}

const RECENT_LIMIT = 5;

function committingComposition(
  event: Pick<KeyboardEvent, 'isComposing'> & { keyCode?: number },
): boolean {
  // Safari can report the keystroke that commits IME text as non-composing.
  return event.isComposing || event.keyCode === 229;
}

type CommandPaletteText =
  | 'closeLabel'
  | 'emptyLabel'
  | 'escapeLabel'
  | 'heading'
  | 'moveLabel'
  | 'placeholder'
  | 'recentLabel'
  | 'resultsLabel'
  | 'runLabel'
  | 'searchLabel';

/**
 * A modal keyboard entry point to application commands.
 *
 * @whenToUse Search and run actions or jump to destinations from one place.
 * @whenNotToUse Search content or list actions for one object.
 * @slot - ki-command declarations when the commands property is omitted.
 * @part dialog - Modal surface.
 * @part search - Search row.
 * @part input - Combobox field.
 * @part listbox - Scrollable results.
 * @part group-label - Visible group name.
 * @part option - Command row.
 * @part key - Keyboard hint.
 * @part empty - Message shown when there are no matching commands.
 * @part footer - Keyboard legend.
 * @catalogAction ki-command
 */
@Component({ tag: 'ki-command-palette', styleUrl: 'ki-command-palette.css', shadow: true })
export class KiCommandPalette {
  @Element() private host!: HTMLElement;

  /** Opens the native modal and focuses the search field. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Commands as application data. When omitted, direct ki-command children supply the list. */
  @Prop({ attribute: null }) commands?: readonly KiCommandEntry[];

  /** Query field placeholder. */
  @Prop() placeholder = 'Type a command or search…';

  /** Modifier chord used when the document shortcut is enabled, such as Ctrl+Shift+K. */
  @Prop() shortcut = 'Mod+K';

  /** Accessible name of the modal. */
  @Prop() heading = 'Command palette';

  /** Accessible name of the command search field. */
  @Prop() searchLabel = 'Command';

  /** Accessible name of the listbox. */
  @Prop() resultsLabel = 'Commands';

  /** Heading above recently used commands. */
  @Prop() recentLabel = 'Recent';

  /** Status message shown when no commands match. */
  @Prop() emptyLabel = 'No commands match.';

  /** Visible label in the keyboard legend for movement. */
  @Prop() moveLabel = 'Move';

  /** Visible label in the keyboard legend for activation. */
  @Prop() runLabel = 'Run';

  /** Close action and legend label. The button name also includes the Escape keycap. */
  @Prop() closeLabel = 'Close';

  /** Keycap label for the Escape key. */
  @Prop() escapeLabel = 'Esc';

  /** Last command identifier. Writing it does not run a command. */
  @Prop({ mutable: true }) value = '';

  /** Reports the selected command after the native modal closes and focus returns. */
  @Event({ eventName: 'ki-command', composed: true, bubbles: true, cancelable: false })
  command!: EventEmitter<KiCommandDetail>;

  @State() private declarations: KiCommandEntry[] = [];
  @State() private query = '';
  @State() private active = 0;
  private recent: string[] = [];
  private declarationObserver: MutationObserver | undefined;
  private globalShortcut = false;
  private shortcutInEditable = false;
  private dialog: HTMLKiDialogElement | undefined;
  private invoker: HTMLElement | undefined;
  private focusFallback: { popup: Element; trigger: HTMLElement } | undefined;
  private pendingCommand: string | undefined;
  private shortcutListener: AbortController | undefined;
  private scrollSelection = false;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.declarationObserver = new MutationObserver(this.readCommands);
    this.declarationObserver.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'group', 'icon-name', 'shortcut'],
    });
    this.readCommands();
    this.rememberInvoker();
    this.syncShortcut();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.declarationObserver?.disconnect();
    this.shortcutListener?.abort();
    this.pendingCommand = undefined;
    this.invoker = undefined;
    this.focusFallback = undefined;
  }

  /**
   * Enables or disables the document shortcut for trusted application code.
   * Set `inEditable` to reserve the chord inside inputs and editable surfaces.
   */
  @Method()
  setGlobalShortcut(enabled = true, options: { inEditable?: boolean } = {}): Promise<void> {
    this.globalShortcut = enabled;
    this.shortcutInEditable = options.inEditable === true;
    this.syncShortcut();
    return Promise.resolve();
  }

  private syncShortcut(): void {
    this.shortcutListener?.abort();
    if (!this.globalShortcut || !this.host.isConnected) return;
    this.shortcutListener = new AbortController();
    this.host.ownerDocument.addEventListener('keydown', this.handleShortcut, {
      signal: this.shortcutListener.signal,
    });
  }

  @Watch('open')
  protected rememberInvoker(): void {
    this.resetSelection();
    if (!this.open || this.dialog?.open) return;
    this.pendingCommand = undefined;
    const active = activeElementThroughShadow(this.host.ownerDocument);
    this.invoker = active instanceof HTMLElement ? active : undefined;
    this.focusFallback = this.findInvokerFallback(active);
  }

  @Watch('commands')
  protected resetSelection(): void {
    this.query = '';
    this.active = 0;
  }

  componentDidRender(): void {
    if (!this.scrollSelection) return;
    this.scrollSelection = false;
    this.host.shadowRoot?.getElementById(`option-${String(this.active)}`)?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }

  /** A popup's trigger stays available if the focused command invoker is removed. */
  private findInvokerFallback(active: Element | null) {
    for (let node = active; node; node = overlayParent(node)) {
      if (!node.matches(':popover-open')) continue;
      const trigger = overlayTrigger(node);
      if (trigger instanceof HTMLElement) return { popup: node, trigger };
    }
    return undefined;
  }

  private readCommands = (): void => {
    this.declarations = Array.from(
      this.host.querySelectorAll<HTMLElement>(':scope > ki-command'),
      (element) => ({
        id: element.getAttribute('value') ?? '',
        label: element.innerText.trim(),
        group: element.getAttribute('group') ?? '',
        icon: element.getAttribute('icon-name') ?? '',
        shortcut: element.getAttribute('shortcut') ?? '',
      }),
    );
    this.active = 0;
  };

  private handleShortcut = (event: KeyboardEvent): void => {
    if (
      this.open ||
      this.host.hidden ||
      event.defaultPrevented ||
      event.repeat ||
      committingComposition(event) ||
      (!this.shortcutInEditable &&
        event
          .composedPath()
          .some(
            (target) =>
              target instanceof HTMLElement &&
              (target.isContentEditable ||
                target.matches(
                  'input:not([readonly]):not([type="button"]):not([type="submit"]), textarea:not([readonly]), select, [role="textbox"], [role="searchbox"]',
                )),
          ))
    )
      return;
    const apple = /Mac|iPhone|iPad|iPod/.test(
      this.host.ownerDocument.defaultView?.navigator.platform ?? '',
    );
    if (matchesShortcut(this.shortcut, event, apple)) {
      event.preventDefault();
      this.open = true;
    }
  };

  private select(id: string): void {
    if (!this.open || this.pendingCommand !== undefined) return;
    this.pendingCommand = id;
    this.open = false;
  }

  private onDialogClose = (event: CustomEvent): void => {
    if (!this.dialog || event.target !== this.dialog || this.dialog.open) return;
    this.open = false;
    const doc = this.host.ownerDocument;
    const active = activeElementThroughShadow(doc);
    const fallback = this.focusFallback;
    if (
      active === null ||
      active === doc.body ||
      active === doc.documentElement ||
      this.host.matches(':focus-within') ||
      active === fallback?.popup ||
      active.shadowRoot?.contains(fallback?.popup ?? null)
    ) {
      for (const target of [this.invoker, fallback?.trigger]) {
        if (!target?.isConnected || !target.checkVisibility({ visibilityProperty: true })) continue;
        focusThroughShadow(target);
        const now = activeElementThroughShadow(doc);
        if (now && isWithinOverlay(now, target)) break;
      }
    }
    this.invoker = undefined;
    this.focusFallback = undefined;
    const id = this.pendingCommand;
    this.pendingCommand = undefined;
    if (id === undefined) return;
    this.recent = [id, ...this.recent.filter((recentId) => recentId !== id)].slice(0, RECENT_LIMIT);
    this.value = id;
    this.command.emit({ id });
  };

  private onInput = (event: InputEvent): void => {
    this.query = (event.currentTarget as HTMLInputElement).value;
    this.active = 0;
    this.scrollSelection = true;
  };

  private onKeyDown(event: KeyboardEvent, entries: KiCommandEntry[]): void {
    if (
      committingComposition(event) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const intent = getVerticalKeyboardIntent(event.key);
    if (intent === 'next' || intent === 'previous') {
      event.preventDefault();
      const next = rovingFocusIndex(entries, this.active, intent);
      if (next !== null) {
        this.scrollSelection = true;
        this.active = next;
      }
    } else if (event.key === 'Enter') {
      if (consumeRepeatedEnter(event)) return;
      const entry = entries[this.active];
      if (!entry) return;
      event.preventDefault();
      this.select(entry.id);
    }
  }

  private keys(keys: string) {
    return <ki-kbd keys={keys} size="sm" exportparts="key" aria-hidden="true" />;
  }

  private escapeKey() {
    return (
      <kbd class="keycap" part="key" dir="ltr" aria-hidden="true">
        {this.t('escapeLabel')}
      </kbd>
    );
  }

  private renderLabel({ label, matches }: KiCommandMatch) {
    let from = 0;
    const segments =
      matches?.flatMap(([start, end]) => {
        const prefix = label.slice(from, start);
        from = end;
        return [prefix, <mark key={start}>{label.slice(start, end)}</mark>];
      }) ?? [];
    return [...segments, label.slice(from)];
  }

  private localized: ReturnType<typeof localizer> | undefined;
  private unwatchLocale: (() => void) | undefined;

  /** A built-in string in the host's language, unless its property was set. */
  private t(key: CommandPaletteText): string {
    this.localized ??= localizer(this.host, 'ki-command-palette');
    return this.localized(key, this[key]);
  }

  render() {
    this.localized = localizer(this.host, 'ki-command-palette');
    const commands = this.commands ?? this.declarations;
    const groups = commandGroups(commands, this.query, this.recent, this.t('recentLabel'));
    const entries = [...groups.values()].flat();
    const hasIcons = commands.some(({ icon }) => Boolean(icon));
    return (
      <ki-dialog
        open={this.open}
        heading={this.t('heading')}
        closeOnBackdrop
        exportparts="dialog"
        ref={(element) => {
          this.dialog = element;
        }}
        onKi-close={this.onDialogClose}
      >
        <div hidden>
          <slot />
        </div>
        <div part="search">
          <ki-icon name="search" aria-hidden="true" size="sm" />
          <input
            part="input"
            type="text"
            role="combobox"
            aria-label={this.t('searchLabel')}
            aria-autocomplete="list"
            aria-controls="commands"
            aria-expanded={String(this.open && entries.length > 0)}
            aria-activedescendant={
              this.open && entries[this.active] ? `option-${String(this.active)}` : undefined
            }
            autocomplete="off"
            placeholder={this.t('placeholder')}
            value={this.query}
            onInput={this.onInput}
            onKeyDown={(event) => {
              this.onKeyDown(event, entries);
            }}
          />
          <button
            type="button"
            class="close"
            aria-label={`${this.t('closeLabel')}, ${this.t('escapeLabel')}`}
            onKeyDown={startKeyboardPress}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
            onClick={() => {
              this.open = false;
            }}
          >
            {this.escapeKey()}
          </button>
        </div>
        <div
          id="commands"
          part="listbox"
          role="listbox"
          aria-label={this.t('resultsLabel')}
          hidden={!entries.length}
          tabIndex={-1}
        >
          {[...groups].map(([group, commands]) => (
            <div
              key={group}
              role={group ? 'group' : 'presentation'}
              aria-label={group || undefined}
            >
              {group && (
                <div part="group-label" aria-hidden="true">
                  {group}
                </div>
              )}
              {commands.map((command) => {
                const index = entries.indexOf(command);
                return (
                  // Focus stays on the combobox; its keyboard handling activates the option.
                  // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
                  <div
                    key={command.id}
                    id={`option-${String(index)}`}
                    role="option"
                    part="option"
                    aria-selected={String(index === this.active)}
                    onMouseDown={(event) => {
                      event.preventDefault();
                    }}
                    onPointerMove={(event) => {
                      if (event.pointerType === 'mouse') this.active = index;
                    }}
                    onClick={() => {
                      this.select(command.id);
                    }}
                  >
                    {hasIcons && <ki-icon name={command.icon ?? ''} size="sm" aria-hidden="true" />}
                    <span class="command-label">{this.renderLabel(command)}</span>
                    {command.shortcut && this.keys(command.shortcut)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div role="status" part="empty" class={{ 'has-results': entries.length > 0 }}>
          {!entries.length && this.open ? this.t('emptyLabel') : ''}
        </div>
        <div part="footer" aria-hidden="true">
          <span>
            {this.keys('↑+↓')}
            {this.t('moveLabel')}
          </span>
          <span>
            {this.keys('↵')}
            {this.t('runLabel')}
          </span>
          <span>
            {this.escapeKey()}
            {this.t('closeLabel')}
          </span>
        </div>
      </ki-dialog>
    );
  }
}
