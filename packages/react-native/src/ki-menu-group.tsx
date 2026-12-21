import { use, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import type { KiMenuGroupProps } from './generated/ki-menu-group.js';
import { resolveKiMenuGroupProps } from './generated/ki-menu-group.js';
import { MenuGroupedContent, MenuRadios } from './menu-selection.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiMenuGroupProps } from './generated/ki-menu-group.js';

export function KiMenuGroup(props: KiMenuGroupProps) {
  const { label, children, testID } = resolveKiMenuGroupProps(props);
  const { tokens } = useComponentTheme('ki-menu');
  const content = use(MenuGroupedContent);
  const [selected, select] = useState<string | null>(null);
  const text = {
    color: tokens['ki-menu-group-fg'],
    fontFamily: tokens['ki-menu-font-family'],
    fontSize: tokens['ki-menu-font-size'],
    lineHeight: tokens['ki-menu-line-height'],
    fontWeight: tokens['ki-menu-group-label-weight'],
  };
  return (
    <MenuRadios.Provider value={{ selected, select }}>
      <View testID={testID}>
        {!!label && (
          <View
            accessibilityRole="header"
            accessibilityLabel={label}
            accessible={Platform.OS !== 'android'}
            focusable={false}
            importantForAccessibility="yes"
            style={{
              paddingHorizontal: tokens['ki-menu-inline-padding'],
              paddingTop: tokens['ki-menu-group-label-padding-block-start'],
              // Match the spacing between centered action line boxes at the native touch height.
              paddingBottom: Math.max(
                tokens['ki-menu-group-label-padding-block-end'],
                (Math.max(tokens['ki-menu-touch-target'], tokens['ki-layout-touch-target']) -
                  tokens['ki-menu-line-height']) /
                  2,
                tokens['ki-menu-item-padding'],
              ),
            }}
          >
            <Text style={text}>{label}</Text>
          </View>
        )}
        <OverlayContent style={text}>{content ?? children}</OverlayContent>
      </View>
    </MenuRadios.Provider>
  );
}

canonicalGenUiViews.set(KiMenuGroup, 'ki-menu-group');
