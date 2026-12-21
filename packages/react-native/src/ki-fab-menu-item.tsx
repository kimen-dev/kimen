import { fabMenuActionValue } from '#kimen-shared/ki-fab-menu-actions';
import { use } from 'react';
import { Platform, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { useActionFocusOrder } from './directional-focus.js';
import { FabMenuEntry, FabMenuSelection } from './fab-menu-selection.js';
import { feedbackText } from './feedback-announcement.js';
import type { KiFabMenuItemProps } from './generated/ki-fab-menu-item.js';
import { resolveKiFabMenuItemProps } from './generated/ki-fab-menu-item.js';
import { inlineLabel } from './inline-label.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiFabMenuItemProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu-item.js';

export function KiFabMenuItem(props: KiFabMenuItemProps) {
  const { children, href, iconName, onKiSelect, value, variant, testID } =
    resolveKiFabMenuItemProps(props);
  const { increasedContrast, reducedMotion, tokens } = useComponentTheme('ki-fab-menu-item');
  const { route } = useThemeContext();
  const report = use(FabMenuSelection);
  const entry = use(FabMenuEntry);
  const focusOrder = useActionFocusOrder(entry ?? undefined);
  const destination = href?.trim();
  const spoken = inlineLabel(children).trim();
  const prefix =
    variant === 'secondary' ? 'ki-fab-menu-item' : (`ki-fab-menu-item-${variant}` as const);
  // Outset shadows do not paint on Android before API 28.
  const outlined = increasedContrast || (Platform.OS === 'android' && Platform.Version < 28);
  return (
    <CompositeAction
      testID={testID}
      {...focusOrder}
      accessibilityRole={destination ? 'link' : 'menuitem'}
      label={spoken.length ? spoken : (value ?? '')}
      onActivate={() => {
        const detail = { value: fabMenuActionValue(value, feedbackText(children)) };
        if (destination) navigateNative(destination, route);
        else onKiSelect?.(detail);
        report?.(detail);
      }}
      paint={{
        fill: tokens[`${prefix}-bg`],
        ink: tokens[`${prefix}-fg`],
        hoverFill: tokens[`${prefix}-hover-bg`],
        hoverOverlay: tokens[`${prefix}-hover-overlay`],
        shadow: tokens['ki-fab-menu-item-shadow'],
        hoverShadow: tokens['ki-fab-menu-item-hover-shadow'],
        ...(reducedMotion ? {} : { pressedScale: tokens['ki-motion-scale-pressed'] }),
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
        borderWidth: tokens[outlined ? 'ki-control-border-width' : 'ki-fab-menu-item-border-width'],
        borderColor: tokens[outlined ? 'ki-outline-control' : 'ki-fab-menu-item-border-color'],
        gap: tokens['ki-fab-menu-item-content-gap'],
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
          <View style={{ flexShrink: 1 }}>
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

canonicalGenUiViews.set(KiFabMenuItem, 'ki-fab-menu-item');
