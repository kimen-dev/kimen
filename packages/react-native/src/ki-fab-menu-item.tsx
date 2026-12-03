import { fabMenuActionValue } from '#kimen-shared/ki-fab-menu-actions';
import { use } from 'react';
import { View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { FabMenuFirstActionLayout, FabMenuSelection } from './fab-menu-selection.js';
import { feedbackText } from './feedback-announcement.js';
import type { KiFabMenuItemProps } from './generated/ki-fab-menu-item.js';
import { resolveKiFabMenuItemProps } from './generated/ki-fab-menu-item.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiFabMenuItemProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu-item.js';

export function KiFabMenuItem(props: KiFabMenuItemProps) {
  const { children, href, iconName, onKiSelect, value, variant } = resolveKiFabMenuItemProps(props);
  const { tokens } = useComponentTheme('ki-fab-menu-item');
  const { route } = useThemeContext();
  const report = use(FabMenuSelection);
  const onLayout = use(FabMenuFirstActionLayout);
  const name = feedbackText(children);
  const destination = href?.trim();
  const prefix =
    variant === 'secondary' ? 'ki-fab-menu-item' : (`ki-fab-menu-item-${variant}` as const);
  return (
    <CompositeAction
      accessibilityRole={destination ? 'link' : 'menuitem'}
      label={name}
      onLayout={onLayout}
      onActivate={() => {
        const detail = { value: fabMenuActionValue(value, name) };
        if (destination) navigateNative(destination, route);
        else onKiSelect?.(detail);
        report?.(detail);
      }}
      paint={{
        fill: tokens[`${prefix}-bg`],
        ink: tokens[`${prefix}-fg`],
        pressedFill: tokens[`${prefix}-active-bg`],
        pressedOverlay: tokens[`${prefix}-active-overlay`],
      }}
      radius={tokens['ki-fab-menu-item-radius']}
      style={{
        alignSelf: 'stretch',
        justifyContent: 'flex-start',
        minHeight: tokens['ki-fab-menu-item-height'],
        paddingStart: tokens['ki-fab-menu-item-padding-start'],
        paddingEnd: tokens['ki-fab-menu-item-padding-end'],
        paddingVertical: tokens['ki-fab-menu-item-padding-block'],
        borderWidth: tokens['ki-fab-menu-item-border-width'],
        borderColor: tokens['ki-fab-menu-item-border-color'],
        gap: tokens['ki-fab-menu-item-content-gap'],
        boxShadow: [...tokens['ki-fab-menu-item-shadow']],
      }}
    >
      {(ink) => (
        <>
          {!!iconName && (
            <DecorativeGlyph
              name={iconName}
              size={tokens['ki-fab-menu-item-icon-size']}
              ink={ink}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          )}
          <View style={{ flex: 1 }}>
            <OverlayContent
              style={{
                color: ink,
                fontFamily: tokens['ki-fab-menu-item-font-family'],
                fontSize: tokens['ki-fab-menu-item-font-size'],
                fontWeight: tokens['ki-fab-menu-item-font-weight'],
                lineHeight: tokens['ki-fab-menu-item-line-height'],
              }}
            >
              {children}
            </OverlayContent>
          </View>
        </>
      )}
    </CompositeAction>
  );
}
