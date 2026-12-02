import { Children } from 'react';
import type { KiTabProps } from './generated/ki-tab.js';

export function tabName({ accessibilityLabel, children, icon }: KiTabProps): {
  label: string;
  unlabeledIcon: boolean;
} {
  const segments = Children.toArray(children);
  const inlineText = segments
    .filter(
      (child) =>
        typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint',
    )
    .map(String)
    .join('')
    .trim();
  const authored = accessibilityLabel?.trim() ?? '';
  const label = authored.length === 0 ? inlineText : authored;
  const hasVisibleContent =
    inlineText.length > 0 || segments.some((child) => typeof child === 'object');
  return { label, unlabeledIcon: icon != null && (!label || !hasVisibleContent) };
}
