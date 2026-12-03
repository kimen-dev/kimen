export function fabMenuActionValue(value: string | undefined, label: string | null): string {
  return value ?? label?.trim() ?? '';
}

export const FAB_MENU_MIN_ACTIONS = 2;
export const FAB_MENU_MAX_ACTIONS = 6;
