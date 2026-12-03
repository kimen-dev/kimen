import { getIcon } from '#kimen-shared/icon-registry';
import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';
import { hasAuthoredName } from './authored-interaction.js';
import type { KiIconProps } from './generated/ki-icon.js';
import { iconAccessibilityLabel, iconAccessibilityMarker } from './icon-accessibility.js';

export function hasTabContent(content: ReactNode): boolean {
  return Children.toArray(content).some((node) => {
    if (typeof node === 'string') return node.trim() !== '';
    if (!isValidElement<ViewProps & Pick<KiIconProps, 'label' | 'name'>>(node))
      return typeof node === 'number' || typeof node === 'bigint';
    const { type, props } = node;
    if (
      props['aria-hidden'] ||
      props.accessibilityElementsHidden ||
      props.importantForAccessibility === 'no-hide-descendants' ||
      props.importantForAccessibility === 'no' ||
      StyleSheet.flatten(props.style)?.display === 'none'
    )
      return false;
    if (typeof type === 'function' && Object.hasOwn(type, iconAccessibilityMarker))
      return iconAccessibilityLabel(props.label) !== undefined && Boolean(getIcon(props.name));
    return (
      (type !== Fragment && type !== Text && type !== View) ||
      hasAuthoredName(props) ||
      hasTabContent(props.children)
    );
  });
}
