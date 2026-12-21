import { use, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { passiveAccessibility } from './passive-focus.js';
import { BreadcrumbItemContext, breadcrumbItem } from './breadcrumb-item-context.js';
import { resolveKiBreadcrumbItemProps } from './generated/ki-breadcrumb-item.js';
import type { KiBreadcrumbItemProps } from './generated/ki-breadcrumb-item.js';
import { resolveAccessibleName } from './inline-label.js';
import { allowsNavigation, navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiBreadcrumbItemProps } from './generated/ki-breadcrumb-item.js';

export function KiBreadcrumbItem(props: KiBreadcrumbItemProps) {
  const {
    accessibilityLabel,
    children,
    current,
    currentLabel: authoredCurrentLabel,
    href,
    onClick,
    testID,
  } = resolveKiBreadcrumbItemProps(props);
  const currentLabel = useLocalizer('ki-breadcrumb-item')('currentLabel', authoredCurrentLabel);
  const context = use(BreadcrumbItemContext);
  const { tokens } = useComponentTheme('ki-breadcrumb');
  const { route } = useThemeContext();
  const [focused, setFocused] = useState(false);
  const here = context?.current ?? current;
  const target = tokens['ki-layout-touch-target'];
  const ink =
    tokens[
      here
        ? 'ki-breadcrumb-current-fg'
        : context?.inModal
          ? 'ki-breadcrumb-menu-fg'
          : 'ki-breadcrumb-fg'
    ];
  const unavailable = context?.inModal === true && href === undefined && !onClick;
  const unavailableName = unavailable
    ? resolveAccessibleName({ accessibilityLabel, children })
    : undefined;
  const type: TextStyle = {
    color: ink,
    fontSize: tokens['ki-typography-size-body'],
    fontWeight: here ? tokens['ki-typography-weight-body-medium'] : undefined,
  };
  const content = <OverlayContent style={type}>{children}</OverlayContent>;
  const currentPage = currentLabel
    .replaceAll('{label}', '')
    .replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '');
  const style = {
    minHeight: target,
    flexShrink: 1,
    justifyContent: 'center',
    paddingInline: tokens['ki-breadcrumb-padding-inline'],
    paddingBlock: tokens['ki-breadcrumb-padding-block'],
    borderRadius: tokens['ki-breadcrumb-radius'],
  } as const;

  if (here || (href === undefined && !onClick)) {
    return (
      <View
        testID={testID}
        {...(here || unavailable || accessibilityLabel ? passiveAccessibility() : undefined)}
        accessibilityLabel={unavailableName ?? accessibilityLabel}
        accessibilityRole={unavailable ? 'text' : undefined}
        accessibilityState={unavailable ? { disabled: true } : undefined}
        accessibilityValue={here ? { text: currentPage } : undefined}
        style={{ ...style, backgroundColor: here ? tokens['ki-breadcrumb-current-bg'] : undefined }}
      >
        {unavailableName ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {content}
          </View>
        ) : (
          content
        )}
      </View>
    );
  }

  function activate() {
    context?.dismiss?.();
    if (href !== undefined && allowsNavigation(onClick)) navigateNative(href, route);
    onClick?.();
  }

  return (
    <Pressable
      testID={testID}
      ref={context?.entry}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      onAccessibilityTap={activate}
      onPress={activate}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      style={({ pressed }) => ({
        ...style,
        minWidth: target,
        backgroundColor: pressed ? tokens['ki-state-layer-pressed'] : undefined,
        outlineColor: focused || pressed ? tokens['ki-focus-ring-color'] : undefined,
        outlineWidth: focused || pressed ? tokens['ki-focus-ring-width'] : undefined,
        outlineOffset: focused || pressed ? tokens['ki-focus-ring-offset'] : undefined,
      })}
    >
      {content}
    </Pressable>
  );
}

Object.defineProperty(KiBreadcrumbItem, breadcrumbItem, { value: true });

canonicalGenUiViews.set(KiBreadcrumbItem, 'ki-breadcrumb-item');
