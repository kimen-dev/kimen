import { Fragment, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden, isDisplayHidden } from './accessibility-visibility.js';

type ExcludeLabelNode = (child: ReactElement<ViewProps>) => boolean;

/** Marks components that render their authored children as a native caption. */
export const nativeCaption = /* @__PURE__ */ Symbol();

/** Reads authored inline text without entering custom components. */
export function inlineLabel(
  children: ReactNode,
  visible = false,
  exclude?: ExcludeLabelNode,
  wrapped = false,
): string {
  if (children && typeof children === 'object' && Symbol.iterator in children)
    return Array.from(children, (child) => inlineLabel(child, visible, exclude, wrapped)).join('');
  if (typeof children === 'string' || typeof children === 'number' || typeof children === 'bigint')
    return String(children);
  if (
    !isValidElement<ViewProps>(children) ||
    (children.type !== Text &&
      children.type !== Fragment &&
      !(wrapped && (children.type === View || children.type === ScrollView)))
  )
    return '';
  const { props } = children;
  if (
    (visible ? isDisplayHidden(props) : isAccessibilitySubtreeHidden(props)) ||
    exclude?.(children)
  )
    return '';
  const name =
    visible || props.importantForAccessibility === 'no'
      ? undefined
      : (props['aria-label'] ?? props.accessibilityLabel);
  return name ?? inlineLabel(props.children, visible, exclude, wrapped);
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
