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

export function shortcutKeycap(key: string, apple: boolean): [string, ShortcutLabel?] {
  switch (key.toLowerCase()) {
    case 'mod':
      return apple ? ['⌘', 'commandLabel'] : ['Ctrl', 'controlLabel'];
    case 'meta':
      return apple ? ['⌘', 'commandLabel'] : ['Meta', 'metaLabel'];
    case 'cmd':
    case 'command':
    case '⌘':
      return ['⌘', 'commandLabel'];
    case 'ctrl':
    case 'control':
    case '⌃':
      return apple ? ['⌃', 'controlLabel'] : ['Ctrl', 'controlLabel'];
    case 'alt':
      return apple ? ['⌥', 'optionLabel'] : ['Alt', 'altLabel'];
    case 'option':
    case '⌥':
      return ['⌥', 'optionLabel'];
    case 'shift':
    case '⇧':
      return apple ? ['⇧', 'shiftLabel'] : ['Shift', 'shiftLabel'];
    case 'enter':
    case 'return':
    case '↵':
      return ['↵', 'enterLabel'];
    case 'esc':
    case 'escape':
      return ['Esc', 'escapeLabel'];
    default:
      return [key];
  }
}
