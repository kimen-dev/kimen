export {
  optionValue,
  resolveSelection,
  selectFormValue,
  selectValueMissing,
  type SelectOptionRecord,
} from './ki-select.selection.js';

export function optionLabelText(node: Node): string {
  return node.textContent ?? '';
}
