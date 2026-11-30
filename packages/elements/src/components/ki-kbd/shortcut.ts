export function parseShortcut(shortcut: string | null | undefined): string[] {
  if (shortcut == null) return [];
  const keys = shortcut.trim();
  if (keys === '+') return ['+'];

  const parts = keys
    .split('+')
    .map((key) => key.trim())
    .filter(Boolean);
  if (keys.endsWith('++')) parts.push('+');
  return parts;
}
