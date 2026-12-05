import { isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text } from 'react-native';
import type { ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden, isDisplayHidden } from './accessibility-visibility.js';
import { authoredChildren } from './authored-children.js';
import { plainSlotText } from './overlay-text.js';

type ExcludeLabelNode = (child: ReactElement<ViewProps>) => boolean;

export function isPlainCaption(children: ReactNode): boolean {
  return authoredChildren(children).every(
    (child) =>
      typeof child !== 'object' ||
      (isValidElement<ViewProps>(child) &&
        child.type === Text &&
        isPlainCaption(child.props.children)),
  );
}

/** Applies visibility and accessibility labels to the shared authored text walk. */
export function inlineLabel(
  children: ReactNode,
  visible = false,
  exclude?: ExcludeLabelNode,
): string {
  return plainSlotText(children, (child: ReactElement<ViewProps>) => {
    const { props } = child;
    if (
      (visible ? isDisplayHidden(props) : isAccessibilitySubtreeHidden(props)) ||
      exclude?.(child)
    )
      return undefined;

    const name =
      visible || props.importantForAccessibility === 'no'
        ? undefined
        : (props['aria-label'] ?? props.accessibilityLabel);
    return name ?? props.children;
  });
}

interface AccessibleNameSources {
  accessibilityLabel?: string | undefined;
  label?: string | undefined;
  children?: ReactNode;
  text?: string | undefined;
  defaultName?: string | undefined;
  value?: string | undefined;
  exclude?: ExcludeLabelNode | undefined;
}

export function resolveAccessibleName({
  accessibilityLabel,
  label,
  children,
  text,
  defaultName,
  value,
  exclude,
}: AccessibleNameSources): string | undefined {
  const explicit = [accessibilityLabel, label].find((name) => name?.trim());
  if (explicit) return explicit.trim();
  return [(text ?? inlineLabel(children, false, exclude)).trim(), defaultName?.trim(), value].find(
    Boolean,
  );
}
