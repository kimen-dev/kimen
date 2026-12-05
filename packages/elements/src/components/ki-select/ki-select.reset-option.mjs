// The lazy host and the component both snapshot the reset target before
// rendering. Read the default slot, including options forwarded by a parent.
export function findResetOption(children, value, assigned = false) {
  for (const element of children) {
    if (!assigned && element.getAttribute('slot')) continue;
    if (element.localName === 'slot') {
      const match = findResetOption(element.assignedElements({ flatten: true }), value, true);
      if (match) return match;
    } else if (element.localName === 'ki-option') {
      const property = element.value;
      const explicit = typeof property === 'string' ? property : element.getAttribute('value');
      if ((explicit ?? element.textContent?.trim() ?? '') === value) return element;
    }
  }
  return null;
}
