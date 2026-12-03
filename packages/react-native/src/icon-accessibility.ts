export const iconAccessibilityMarker = Symbol();

export function iconAccessibilityLabel(label: string | undefined): string | undefined {
  return label?.trim() ? label : undefined;
}

export function isAccessibilityIcon(type: unknown): boolean {
  while (type && typeof type === 'object') {
    const wrapper = type as { type?: unknown; render?: unknown };
    type = wrapper.type ?? wrapper.render;
  }
  return typeof type === 'function' && Object.hasOwn(type, iconAccessibilityMarker);
}
