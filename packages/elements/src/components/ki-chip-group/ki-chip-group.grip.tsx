import { h, type VNode } from '@stencil/core';

// Only a reorderable group renders the grip. Its token sheet carries the
// tooltip styles, and direct imports register the tooltip once for the group.
const TOOLTIP_TAG = ['ki', 'tooltip'].join('-');

export function reorderGrip(glyph: VNode, label: string, help: string, shortcuts: string): VNode {
  const button: VNode = (
    <button
      part="drag-handle"
      type="button"
      draggable={true}
      aria-labelledby="reorder-label label"
      aria-describedby="reorder-help"
      aria-keyshortcuts={shortcuts}
    >
      <span id="reorder-label" hidden>
        {label}
      </span>
      <span id="reorder-help" hidden>
        {help}
      </span>
      {glyph}
    </button>
  );
  return h(TOOLTIP_TAG, { class: { grip: true }, label: help }, button);
}
