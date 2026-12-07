import { Component, Prop, h } from '@stencil/core';

import { parseShortcut, shortcutKeycap } from './shortcut';

/**
 * Displays the keys in a keyboard shortcut using native keyboard-input markup.
 *
 * @whenToUse name shortcuts in instructions, menus or tooltips.
 * @whenNotToUse display source code or offer a clickable control.
 * @part shortcut - The full shortcut.
 * @part key - Each individual keycap.
 */
@Component({ tag: 'ki-kbd', styleUrl: 'ki-kbd.css', shadow: true })
export class KiKbd {
  /**
   * A key or plus-separated chord. Mod resolves to Command on Apple platforms
   * and Control elsewhere. Use Ctrl++ for Control and the plus key.
   * @catalogRequired
   */
  @Prop() keys = '';

  /** Use sm in menus and tooltips or md in running text. */
  @Prop({ reflect: true }) size: 'sm' | 'md' = 'md';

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

  render() {
    const apple = /Mac|iPhone|iPad|iPod/u.test(navigator.platform);
    return (
      <kbd part="shortcut" class="shortcut" dir="ltr">
        {parseShortcut(this.keys).map((key, index) => {
          const [text, label] = shortcutKeycap(key, apple);
          const name = label && this[label];
          return (
            <kbd part="key" class="keycap" key={index}>
              {name && name !== text ? <span aria-hidden="true">{text}</span> : text}
              {name && name !== text && <span class="spoken">{name}</span>}
            </kbd>
          );
        })}
      </kbd>
    );
  }
}
