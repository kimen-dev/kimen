export function parseShortcut(shortcut: string): string[] {
  const keys = shortcut.trim();
  if (keys === '+') return ['+'];

  const parts = keys
    .split('+')
    .map((key) => key.trim())
    .filter(Boolean);
  if (keys.endsWith('++')) parts.push('+');
  return parts;
}
