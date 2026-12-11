import { Component, Element, h, Prop } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

import { parseShortcut, shortcutKeycap } from './shortcut';

/**
 * Displays the keys in a keyboard shortcut using native keyboard-input markup.
 *
 * @whenToUse name shortcuts in instructions, menus or tooltips.
 * @whenNotToUse display source code or offer a clickable control.
 * @part shortcut - The full shortcut.
 * @part key - Each individual keycap, or the single keycap when combined.
 */
@Component({ tag: 'ki-kbd', styleUrl: 'ki-kbd.css', shadow: true })
export class KiKbd {
  @Element() private readonly host!: HTMLElement;

  /**
   * A key or plus-separated chord. Mod resolves to Command on Apple platforms
   * and Control elsewhere. Use Ctrl++ for Control and the plus key.
   * @catalogRequired
   */
  @Prop() keys = '';

  /** Use sm in menus and tooltips or md in running text. */
  @Prop({ reflect: true }) size: 'sm' | 'md' = 'md';

  /**
   * Draw the whole combination in one keycap. Its accessible name stays the
   * sequence of spoken key names.
   */
  @Prop({ reflect: true }) combined?: boolean = false;

  /** Visible abbreviation for the Control key outside Apple platforms. */
  @Prop() controlKeyLabel?: string = 'Ctrl';

  /** Visible abbreviation for the Shift key outside Apple platforms. */
  @Prop() shiftKeyLabel?: string = 'Shift';

  /** Visible abbreviation for the Alt key outside Apple platforms. */
  @Prop() altKeyLabel?: string = 'Alt';

  /** Visible abbreviation for the Escape key. */
  @Prop() escapeKeyLabel?: string = 'Esc';

  /** Spoken name for the Command glyph. */
  @Prop() commandLabel = 'Command';

  /** Spoken name for the Control key. */
  @Prop() controlLabel = 'Control';

  /** Spoken name for the Option glyph. */
  @Prop() optionLabel = 'Option';

  /** Spoken name for the Alt key. */
  @Prop() altLabel = 'Alt';

  /** Spoken name for the Shift key. */
  @Prop() shiftLabel = 'Shift';

  /** Spoken name for the Meta key on non-Apple platforms. */
  @Prop() metaLabel = 'Meta';

  /** Spoken name for the Return glyph. */
  @Prop() enterLabel = 'Enter';

  /** Spoken name for the Escape key. */
  @Prop() escapeLabel = 'Escape';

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
    const localize = localizer(this.host, 'ki-kbd');
    const apple = /Mac|iPhone|iPad|iPod/u.test(navigator.platform);
    const keys = parseShortcut(this.keys).map((key) => {
      const [glyph, spokenProp, visibleProp] = shortcutKeycap(key, apple);
      const shown = visibleProp ? localize(visibleProp, this[visibleProp] ?? glyph) : glyph;
      const spoken = spokenProp ? localize(spokenProp, this[spokenProp]) : shown;
      return { shown, spoken };
    });
    return (
      <kbd part="shortcut" class="shortcut" dir="ltr">
        {this.combined
          ? keys.length > 0 && (
              <kbd part="key" class="keycap combined">
                <span class="combined-keys" aria-hidden="true">
                  {keys.map(({ shown }, index) => (
                    <span key={index}>{shown}</span>
                  ))}
                </span>
                <span class="spoken">{keys.map(({ spoken }) => spoken).join(' ')}</span>
              </kbd>
            )
          : keys.map(({ shown, spoken }, index) => (
              <kbd part="key" class="keycap" key={index}>
                {spoken === shown ? shown : <span aria-hidden="true">{shown}</span>}
                {spoken !== shown && <span class="spoken">{spoken}</span>}
              </kbd>
            ))}
      </kbd>
    );
  }
}
