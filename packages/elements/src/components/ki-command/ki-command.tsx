import { Component, Prop } from '@stencil/core';

/**
 * An authored command for a command palette.
 *
 * @whenToUse Declare commands as children of ki-command-palette in HTML or a guarded spec.
 * @whenNotToUse Standalone actions or navigation links.
 * @slot - Plain text command name.
 */
@Component({ tag: 'ki-command', styleUrl: 'ki-command.css', shadow: true })
export class KiCommand {
  /**
   * Stable identifier reported when this command runs.
   * @catalogRequired
   */
  @Prop({ reflect: true }) value = '';

  /** Optional group name. */
  @Prop({ reflect: true }) group = '';

  /** Optional registered icon name. */
  @Prop({ reflect: true }) iconName = '';

  /** Display-only shortcut, such as Mod+K. */
  @Prop({ reflect: true }) shortcut = '';

  render(): null {
    return null;
  }
}
