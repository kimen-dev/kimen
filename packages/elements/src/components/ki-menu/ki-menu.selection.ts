import type { NavigationIntent } from '../../utils/keyboard-intent';
import { foldSearchText } from '../../utils/search-text';

interface MenuAction {
  value: string;
  type: 'item' | 'checkbox' | 'radio';
  checked: boolean;
  disabled: boolean;
}

export function menuNavigationIndex(
  intent: NavigationIntent,
  current: number,
  count: number,
): number {
  if (!count) return -1;
  if (intent === 'first') return 0;
  if (intent === 'last' || (intent === 'previous' && current < 0)) return count - 1;
  return (current + (intent === 'next' ? 1 : -1) + count) % count;
}

export function menuItemMatches(label: string, query: string): boolean {
  return foldSearchText(label).includes(foldSearchText(query.trim()));
}

export function menuKeepsOpen(type: MenuAction['type']): boolean {
  return type === 'checkbox';
}

export function menuSelection(item: MenuAction): { value: string; checked?: boolean } | undefined {
  if (item.disabled) return;
  const { type, value, checked } = item;
  const detail: { value: string; checked?: boolean } = { value };
  if (menuKeepsOpen(type)) detail.checked = !checked;
  if (type === 'radio') detail.checked = true;
  return detail;
}
