export function parseShortcut(shortcut: string | null | undefined): string[] {
  if (shortcut == null) return [];
  const keys = shortcut
    .trim()
    .replaceAll(/([⌘⌃⌥⇧])(?=\s*[^+\s])/gu, '$1+')
    .replaceAll(/([⌘⌃⌥⇧])\s*\+$/gu, '$1++');
  if (keys === '+') return ['+'];

  const parts = keys
    .split('+')
    .map((key) => key.trim())
    .filter(Boolean);
  if (keys.endsWith('++')) parts.push('+');
  return parts;
}

type ShortcutLabel =
  | 'altLabel'
  | 'commandLabel'
  | 'controlLabel'
  | 'enterLabel'
  | 'escapeLabel'
  | 'metaLabel'
  | 'optionLabel'
  | 'shiftLabel';

type VisibleLabel = 'altKeyLabel' | 'controlKeyLabel' | 'escapeKeyLabel' | 'shiftKeyLabel';

/**
 * The visible text of a key, its spoken-name prop and, for abbreviations that
 * exist only outside Apple platforms, the prop that localizes the visible text.
 */
export function shortcutKeycap(
  key: string,
  apple: boolean,
): [string, ShortcutLabel?, VisibleLabel?] {
  switch (key.toLowerCase()) {
    case 'mod':
      return apple ? ['⌘', 'commandLabel'] : ['Ctrl', 'controlLabel', 'controlKeyLabel'];
    case 'meta':
      return apple ? ['⌘', 'commandLabel'] : ['Meta', 'metaLabel'];
    case 'cmd':
    case 'command':
    case '⌘':
      return ['⌘', 'commandLabel'];
    case 'ctrl':
    case 'control':
    case '⌃':
      return apple ? ['⌃', 'controlLabel'] : ['Ctrl', 'controlLabel', 'controlKeyLabel'];
    case 'alt':
      return apple ? ['⌥', 'optionLabel'] : ['Alt', 'altLabel', 'altKeyLabel'];
    case 'option':
    case '⌥':
      return ['⌥', 'optionLabel'];
    case 'shift':
    case '⇧':
      return apple ? ['⇧', 'shiftLabel'] : ['Shift', 'shiftLabel', 'shiftKeyLabel'];
    case 'enter':
    case 'return':
    case '↵':
      return ['↵', 'enterLabel'];
    case 'esc':
    case 'escape':
      return ['Esc', 'escapeLabel', 'escapeKeyLabel'];
    default:
      return [key];
  }
}

/**
 * A shortcut as the one line of text a menu prints, with the same keys ki-kbd
 * draws: symbols run together, anything else is joined with a plus.
 */
export function shortcutText(
  shortcut: string,
  apple: boolean,
  localize: (label: VisibleLabel, glyph: string) => string,
): string {
  const keys = parseShortcut(shortcut).map((key) => {
    const [glyph, , visibleProp] = shortcutKeycap(key, apple);
    return visibleProp ? localize(visibleProp, glyph) : glyph;
  });
  return keys.reduce((text, key) => {
    if (!text) return key;
    return /[⌘⌃⌥⇧]$/u.test(text) ? `${text}${key}` : `${text}+${key}`;
  }, '');
}
