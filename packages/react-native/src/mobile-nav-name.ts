import { getIcon } from '#kimen-shared/icon-registry';
import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';
import { readAccessibilityProp, nativeHidden } from './accessibility-props.js';
import { hasAuthoredName } from './authored-interaction.js';
import type { KiIconProps } from './generated/ki-icon.js';
import { iconAccessibilityLabel, isAccessibilityIcon } from './icon-accessibility.js';

export function hasTabContent(content: ReactNode): boolean {
  return Children.toArray(content).some((node) => {
    if (typeof node === 'string') return node.trim() !== '';
    if (!isValidElement<ViewProps & Pick<KiIconProps, 'label' | 'name'>>(node))
      return typeof node === 'number' || typeof node === 'bigint';
    const { type, props } = node;
    if (
      readAccessibilityProp(props, nativeHidden) ||
      props.importantForAccessibility === 'no-hide-descendants' ||
      props.importantForAccessibility === 'no' ||
      StyleSheet.flatten(props.style)?.display === 'none'
    )
      return false;
    if (isAccessibilityIcon(type))
      return iconAccessibilityLabel(props.label) !== undefined && Boolean(getIcon(props.name));
    return (
      (type !== Fragment && type !== Text && type !== View) ||
      hasAuthoredName(props) ||
      hasTabContent(props.children)
    );
  });
}
