export function normalizeListItemText(text: string): string {
  return text.replace(/\s+/gu, ' ').trim();
}

export function listItemLabel(primary: string, secondary: string): string {
  return primary || secondary;
}

export function listItemOptionValue(value: string | undefined, primary: string): string {
  return value ?? primary;
}
