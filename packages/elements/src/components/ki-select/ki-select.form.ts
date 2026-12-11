export {
  optionValue,
  resolveSelection,
  selectFormValue,
  selectValueMissing,
  type SelectOptionRecord,
} from './ki-select.selection.js';

// Content slotted into these names decorates the row. It is never the label.
const decorativeSlots = new Set(['start', 'end']);
const elementNode = 1;
const textNode = 3;
const cdataNode = 4;

/** The text of an option, leaving out `start` and `end` content. */
export function optionLabelText(node: Node): string {
  let text = '';
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === elementNode) {
      if (decorativeSlots.has((child as Element).getAttribute('slot') ?? '')) continue;
    } else if (child.nodeType !== textNode && child.nodeType !== cdataNode) {
      continue;
    }
    text += child.textContent ?? '';
  }
  return text;
}
