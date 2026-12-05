// Select's lazy host can receive a reset before its component is loaded.
// Keep this helper self-contained so the Stencil transform can also emit it
// into the host runtime.
export function findResetOption(children, value, assigned = false) {
  return (
    Array.from(children).find((option) => {
      if (option.localName !== 'ki-option' || (!assigned && option.getAttribute('slot')))
        return false;
      const property = option.value;
      const explicit = typeof property === 'string' ? property : option.getAttribute('value');
      return (explicit ?? option.textContent?.trim() ?? '') === value;
    }) ?? null
  );
}
