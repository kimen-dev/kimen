import { Component, Prop, h } from '@stencil/core';

import { parseShortcut } from './shortcut';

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

  private keycap(key: string, apple: boolean): [string, string?] {
    switch (key.toLowerCase()) {
      case 'mod':
        return apple ? ['⌘', this.commandLabel] : ['Ctrl', this.controlLabel];
      case 'meta':
        return apple ? ['⌘', this.commandLabel] : ['Meta', this.metaLabel];
      case 'cmd':
      case 'command':
      case '⌘':
        return ['⌘', this.commandLabel];
      case 'ctrl':
      case 'control':
      case '⌃':
        return apple ? ['⌃', this.controlLabel] : ['Ctrl', this.controlLabel];
      case 'alt':
        return apple ? ['⌥', this.optionLabel] : ['Alt', this.altLabel];
      case 'option':
      case '⌥':
        return ['⌥', this.optionLabel];
      case 'shift':
      case '⇧':
        return apple ? ['⇧', this.shiftLabel] : ['Shift', this.shiftLabel];
      case 'enter':
      case 'return':
      case '↵':
        return ['↵', this.enterLabel];
      case 'esc':
      case 'escape':
        return ['Esc', this.escapeLabel];
      default:
        return [key];
    }
  }

  render() {
    const apple = /Mac|iPhone|iPad|iPod/u.test(navigator.platform);
    return (
      <kbd part="shortcut" dir="ltr">
        {parseShortcut(this.keys).map((key, index) => {
          const [text, name] = this.keycap(key, apple);
          return (
            <kbd part="key" key={index}>
              {name && name !== text ? <span aria-hidden="true">{text}</span> : text}
              {name && name !== text && <span class="spoken">{name}</span>}
            </kbd>
          );
        })}
      </kbd>
    );
  }
}
