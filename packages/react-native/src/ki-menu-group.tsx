import { Children, Fragment, isValidElement, use, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import type { KiMenuGroupProps } from './generated/ki-menu-group.js';
import { resolveKiMenuGroupProps } from './generated/ki-menu-group.js';
import type { ReactNode } from 'react';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { KiMenuItem } from './ki-menu-item.js';
import { MenuGroupedContent, MenuRadios, menuRadioOption } from './menu-selection.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiMenuGroupProps } from './generated/ki-menu-group.js';

function optionsFor(children: ReactNode): ReturnType<typeof menuRadioOption> {
  return Children.toArray(children).flatMap((node) => {
    if (!isValidElement<KiMenuItemProps>(node)) return [];
    if (node.type === KiMenuItem) return menuRadioOption(node.props);
    if (node.type === Fragment) return optionsFor(node.props.children);
    return [];
  });
}

export function KiMenuGroup(props: KiMenuGroupProps) {
  const { label, children } = resolveKiMenuGroupProps(props);
  const { tokens } = useComponentTheme('ki-menu');
  const content = use(MenuGroupedContent);
  const [selected, select] = useState<string | null>(null);
  const text = {
    color: tokens['ki-menu-group-fg'],
    fontFamily: tokens['ki-menu-font-family'],
    fontSize: tokens['ki-menu-font-size'],
    fontWeight: tokens['ki-menu-group-label-weight'],
  };
  return (
    <MenuRadios.Provider value={{ selected, select, options: optionsFor(children) }}>
      <View>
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
              paddingBottom: tokens['ki-menu-group-label-padding-block-end'],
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
