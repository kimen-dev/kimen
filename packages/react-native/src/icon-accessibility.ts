export function iconAccessibilityLabel(label: string | undefined): string | undefined {
  return label?.trim() ? label : undefined;
}
