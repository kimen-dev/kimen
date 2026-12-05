import { isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden, isDisplayHidden } from './accessibility-visibility.js';
import { authoredChildren } from './authored-children.js';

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

/** Reads authored inline text without entering custom components. */
export function inlineLabel(
  children: ReactNode,
  visible = false,
  exclude?: ExcludeLabelNode,
  wrapped = false,
): string {
  return authoredChildren(children)
    .map((child) => {
      if (typeof child !== 'object') return String(child);
      if (
        !isValidElement<ViewProps>(child) ||
        (child.type !== Text && !(wrapped && (child.type === View || child.type === ScrollView)))
      )
        return '';
      const { props } = child;
      if (
        (visible ? isDisplayHidden(props) : isAccessibilitySubtreeHidden(props)) ||
        exclude?.(child)
      )
        return '';
      const name =
        visible || props.importantForAccessibility === 'no'
          ? undefined
          : (props['aria-label'] ?? props.accessibilityLabel);
      return name ?? inlineLabel(props.children, visible, exclude, wrapped);
    })
    .join('');
}

interface AccessibleNameSources {
  accessibilityLabel?: string | undefined;
  label?: string | undefined;
  children?: ReactNode;
  text?: string | undefined;
  defaultName?: string | undefined;
  value?: string | undefined;
  exclude?: ExcludeLabelNode | undefined;
  wrapped?: boolean | undefined;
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
