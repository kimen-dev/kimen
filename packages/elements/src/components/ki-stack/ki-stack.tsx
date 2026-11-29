import { Component, Prop, h } from '@stencil/core';
import type { KiLayoutGap } from '../../utils/layout-gap';
import { layoutGapToken } from '../../utils/layout-gap';

export type KiStackDirection = 'column' | 'row';
export type KiStackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type KiStackJustify = 'start' | 'center' | 'end' | 'between';

/**
 * An invisible flex container for one row or column with Kimen spacing steps.
 *
 * @whenToUse keep the same spacing in hand-written and generated layouts.
 * @whenNotToUse use ki-card for a visible surface, ki-grid for two axes, or navigation and sidebar for a page shell.
 * @slot - The content in reading order. A direct child with data-grow takes a share of free space.
 * @part stack - The flex layout containing the slotted content.
 * @cssprop --ki-stack-gap - The default gap on the host. An explicit non-default gap selects a semantic spacing step.
 */
// Shadow DOM isolates the layout rules while the slot preserves consumer semantics.
@Component({ tag: 'ki-stack', styleUrl: 'ki-stack.css', shadow: true })
export class KiStack {
  /** Main axis, column by default. */
  @Prop({ reflect: true }) direction: KiStackDirection = 'column';

  /** Kimen spacing step, md by default. Unsupported values keep the default gap. */
  @Prop() gap: KiLayoutGap = 'md';

  /** Aligns items on the cross axis (column: inline, row: block), with stretch as the default. Text inherits the page alignment. */
  @Prop({ reflect: true }) align: KiStackAlign = 'stretch';

  /** Distributes items on the main axis (column: block, row: inline), with start as the default. Use between to share spare space between items. */
  @Prop({ reflect: true }) justify: KiStackJustify = 'start';

  /** Allows items to continue on a new flex line when space runs out. Defaults to false. */
  @Prop({ reflect: true }) wrap = false;

  render() {
    const gap = layoutGapToken(this.gap, 'md');

    return (
      <div part="stack" style={gap === undefined ? {} : { '--ki-stack-gap': gap }}>
        <slot />
      </div>
    );
  }
}
