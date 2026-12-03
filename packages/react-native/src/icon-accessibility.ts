export const iconAccessibilityMarker = Symbol();

export function iconAccessibilityLabel(label: string | undefined): string | undefined {
  return label?.trim() ? label : undefined;
}
