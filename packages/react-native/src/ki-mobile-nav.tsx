import { keyboardHasHeight } from '#kimen-shared/ki-mobile-nav-keyboard';
import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { resolveKiMobileNavProps } from './generated/ki-mobile-nav.js';
import { useLocalizer } from './locale-text.js';
import type { KiMobileNavProps } from './generated/ki-mobile-nav.js';
import { MobileNavRoute } from './mobile-nav-context.js';
import { OverlayContent } from './overlay-content.js';
import { NavigationName } from './navigation-accessibility.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiMobileNavProps } from './generated/ki-mobile-nav.js';

export function KiMobileNav(props: KiMobileNavProps) {
  const { children, label, onDestinationSelect, safeAreaInsets, variant, testID } =
    resolveKiMobileNavProps(props);
  const text = useLocalizer('ki-mobile-nav');
  const { direction, increasedContrast, tokens } = useComponentTheme('ki-mobile-nav');
  const { route } = useThemeContext();
  const [keyboard, setKeyboard] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => {
      setKeyboard(keyboardHasHeight(endCoordinates.height));
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboard(false);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  if (keyboard) return null;

  const floating = variant === 'floating';
  const zero = tokens['ki-layout-spacing-zero'];
  const inset = floating ? tokens['ki-mobile-nav-floating-inset'] : zero;
  return (
    <View
      testID={testID}
      style={{
        direction,
        paddingInlineStart: (safeAreaInsets?.start ?? zero) + inset,
        paddingInlineEnd: (safeAreaInsets?.end ?? zero) + inset,
        paddingBottom: (safeAreaInsets?.bottom ?? zero) + inset,
        backgroundColor: floating ? undefined : tokens['ki-mobile-nav-bg'],
      }}
    >
      <NavigationName label={text('label', label)} role="group" />
      <View
        role="tablist"
        accessible={false}
        style={{
          direction,
          flexDirection: 'row',
          flexWrap: 'wrap',
          minHeight: tokens['ki-mobile-nav-height'],
          backgroundColor: tokens[floating ? 'ki-mobile-nav-floating-bg' : 'ki-mobile-nav-bg'],
          borderColor: tokens[increasedContrast ? 'ki-outline-control' : 'ki-mobile-nav-border'],
          borderTopWidth: tokens['ki-mobile-nav-border-width'],
          borderWidth: floating ? tokens['ki-mobile-nav-border-width'] : undefined,
          paddingInline: floating ? tokens['ki-mobile-nav-floating-padding'] : undefined,
          borderRadius: floating ? tokens['ki-mobile-nav-floating-radius'] : undefined,
          boxShadow: floating ? [...tokens['ki-mobile-nav-floating-shadow']] : undefined,
        }}
      >
        <MobileNavRoute.Provider value={onDestinationSelect ?? route}>
          <OverlayContent style={{ color: tokens['ki-text-high-em'] }}>{children}</OverlayContent>
        </MobileNavRoute.Provider>
      </View>
    </View>
  );
}
