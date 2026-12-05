import { Fragment, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden, isDisplayHidden } from './accessibility-visibility.js';
import { authoredChildren } from './authored-children.js';
import { plainSlotText } from './overlay-text.js';

type CaptionScope = boolean | 'authored';

type ExcludeLabelNode = (child: ReactElement<ViewProps>) => boolean;

/** Marks components that render their authored children as a native caption. */
export const nativeCaption = /* @__PURE__ */ Symbol();

export function isPlainCaption(
  children: ReactNode,
  exclude?: ExcludeLabelNode,
  wrapped = false,
): boolean {
  return authoredChildren(children).every(
    (child) =>
      typeof child !== 'object' ||
      (isValidElement<ViewProps>(child) &&
        (child.type === Text || (wrapped && child.type === View)) &&
        !exclude?.(child) &&
        isPlainCaption(child.props.children, exclude, wrapped)),
  );
}

/** Applies visibility and accessibility labels to the shared authored text walk. */
export function inlineLabel(
  children: ReactNode,
  visible = false,
  exclude?: ExcludeLabelNode,
  wrapped: CaptionScope = false,
): string {
  return plainSlotText(children, (child: ReactElement<ViewProps>) => {
    const { type, props } = child;
    if (
      wrapped !== 'authored' &&
      type !== Text &&
      !(wrapped && (type === View || type === ScrollView)) &&
      type !== Fragment
    )
      return undefined;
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
  wrapped?: CaptionScope | undefined;
}

export function resolveAccessibleName({
  accessibilityLabel,
  label,
  children,
  text,
  defaultName,
  value,
  exclude,
  wrapped,
}: AccessibleNameSources): string | undefined {
  const explicit = [accessibilityLabel, label].find((name) => name?.trim());
  if (explicit) return explicit.trim();
  return [
    (text ?? inlineLabel(children, false, exclude, wrapped)).trim(),
    defaultName?.trim(),
    value,
  ].find(Boolean);
}
