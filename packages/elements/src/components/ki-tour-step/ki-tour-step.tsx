import { Component, Prop } from '@stencil/core';

/**
 * An authored step in a feature tour.
 *
 * @whenToUse Point a ki-tour step at an element with an ID in the same tree.
 * @whenNotToUse Standalone help that should remain visible.
 * @slot - Plain text instructions displayed in the tour dialog.
 */
@Component({ tag: 'ki-tour-step', styleUrl: 'ki-tour-step.css', shadow: true })
export class KiTourStep {
  /**
   * Literal target ID in the same tree.
   * @format idref
   * @catalogRequired
   */
  @Prop({ reflect: true }) for = '';

  /**
   * Visible heading and accessible name of the step.
   * @catalogRequired
   */
  @Prop({ reflect: true }) heading = '';

  render(): null {
    return null;
  }
}
