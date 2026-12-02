import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import type { KiTabProps } from './generated/ki-tab.js';

function labelSegments(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? labelSegments(child.props.children)
      : [child],
  );
}

export function tabName({ accessibilityLabel, children, icon }: KiTabProps): {
  label: string;
  unlabeledIcon: boolean;
} {
  const segments = labelSegments(children);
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
