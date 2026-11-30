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
import { getVerticalKeyboardIntent } from '../../utils/keyboard-intent';
import { rovingFocusIndex } from '../../utils/roving-focus';
import { commandGroups, type KiCommandEntry, matchesShortcut } from './ki-command-palette.search';

export interface KiCommandDetail {
  /** Identifier of the command the user ran. */
  id: string;
}

const RECENT_LIMIT = 5;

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

  /** Accessible name of the close button and legend label. */
  @Prop() closeLabel = 'Close';

  /** Keycap label for the Escape key. */
  @Prop() escapeLabel = 'Esc';

  /** Last command identifier. Writing it does not run a command. */
  @Prop({ mutable: true }) value = '';

  /** Reports the selected command after initiating dismissal. */
  @Event({ eventName: 'ki-command', composed: true, bubbles: true, cancelable: false })
  command!: EventEmitter<KiCommandDetail>;

  @State() private declarations: KiCommandEntry[] = [];
  @State() private query = '';
  @State() private active = 0;
  private recent: string[] = [];
  private declarationObserver: MutationObserver | undefined;
  private globalShortcut = false;
  private shortcutListener: AbortController | undefined;
  private scrollSelection = false;

  connectedCallback(): void {
    this.declarationObserver = new MutationObserver(this.readCommands);
    this.declarationObserver.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'group', 'icon-name', 'shortcut'],
    });
    this.readCommands();
    this.syncShortcut();
  }

  disconnectedCallback(): void {
    this.declarationObserver?.disconnect();
    this.shortcutListener?.abort();
  }

  /** Enables or disables the document shortcut for trusted application code. */
  @Method()
  setGlobalShortcut(enabled = true): Promise<void> {
    this.globalShortcut = enabled;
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
      event.isComposing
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
    this.recent = [id, ...this.recent.filter((recentId) => recentId !== id)].slice(0, RECENT_LIMIT);
    this.open = false;
    this.value = id;
    this.command.emit({ id });
  }

  private onInput = (event: InputEvent): void => {
    this.query = (event.currentTarget as HTMLInputElement).value;
    this.active = 0;
    this.scrollSelection = true;
  };

  private onKeyDown(event: KeyboardEvent, entries: KiCommandEntry[]): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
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
      const entry = entries[this.active];
      if (!entry) return;
      event.preventDefault();
      this.select(entry.id);
    }
  }

  private keys(shortcut: string) {
    return shortcut
      .split(/\\s*\\+\\s*|(?<=[⌘⌃⌥⇧])(?=.)/u)
      .filter(Boolean)
      .map((key) => <kbd part="key">{key}</kbd>);
  }

  render() {
    const groups = commandGroups(
      this.commands ?? this.declarations,
      this.query,
      this.recent,
      this.recentLabel,
    );
    const entries = [...groups.values()].flat();
    return (
      <ki-dialog
        open={this.open}
        heading={this.heading}
        closeOnBackdrop
        exportparts="dialog"
        onKi-close={(event) => {
          if (!(event.currentTarget as HTMLKiDialogElement).open) this.open = false;
        }}
      >
        <div part="search">
          <ki-icon name="search" aria-hidden="true" size="sm" />
          <input
            part="input"
            type="text"
            role="combobox"
            aria-label={this.searchLabel}
            aria-autocomplete="list"
            aria-controls="commands"
            aria-expanded={String(this.open && entries.length > 0)}
            aria-activedescendant={
              this.open && entries[this.active] ? `option-${String(this.active)}` : undefined
            }
            autocomplete="off"
            placeholder={this.placeholder}
            value={this.query}
            onInput={this.onInput}
            onKeyDown={(event) => {
              this.onKeyDown(event, entries);
            }}
          />
          <button
            type="button"
            class="close"
            aria-label={this.closeLabel}
            onClick={() => {
              this.open = false;
            }}
          >
            {this.keys(this.escapeLabel)}
          </button>
        </div>
        <div
          id="commands"
          part="listbox"
          role="listbox"
          aria-label={this.resultsLabel}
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
                    {command.icon && <ki-icon name={command.icon} size="sm" aria-hidden="true" />}
                    <span class="command-label">{command.label}</span>
                    {command.shortcut && (
                      <span class="keys" aria-hidden="true">
                        {this.keys(command.shortcut)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div role="status" part="empty" class={{ 'has-results': entries.length > 0 }}>
          {!entries.length && this.open ? this.emptyLabel : ''}
        </div>
        <div part="footer" aria-hidden="true">
          <span>
            {this.keys('↑+↓')}
            {this.moveLabel}
          </span>
          <span>
            {this.keys('↵')}
            {this.runLabel}
          </span>
          <span>
            {this.keys(this.escapeLabel)}
            {this.closeLabel}
          </span>
        </div>
      </ki-dialog>
    );
  }
}
