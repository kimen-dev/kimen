import { use } from 'react';
import { View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { carouselItem, CarouselItemContext } from './carousel-item-context.js';
import { resolveKiCarouselItemProps } from './generated/ki-carousel-item.js';
import type { KiCarouselItemProps } from './generated/ki-carousel-item.js';
import { NavigationName } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiCarouselItemProps } from './generated/ki-carousel-item.js';

export function KiCarouselItem(props: KiCarouselItemProps) {
  const { children, testID } = resolveKiCarouselItemProps(props);
  const slide = use(CarouselItemContext);
  const { tokens } = useComponentTheme('ki-carousel', 'ki-carousel-item');
  const hidden = slide?.visible === false;
  return (
    <View
      testID={testID}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : undefined}
      pointerEvents={hidden ? 'none' : undefined}
      style={{
        flexGrow: 1,
        minWidth: tokens['ki-layout-spacing-zero'],
        alignSelf: 'stretch',
        minHeight: tokens['ki-carousel-item-min-block-size'],
        padding: tokens['ki-carousel-item-padding'],
        backgroundColor: tokens['ki-carousel-item-bg'],
        borderRadius:
          tokens[slide?.fullScreen ? 'ki-carousel-full-screen-radius' : 'ki-carousel-radius'],
      }}
    >
      {slide?.visible && (
        <NavigationName label={slide.name} role="group" hint={slide.description} />
      )}
      <OverlayContent
        style={{
          color: tokens['ki-carousel-item-fg'],
          fontSize: tokens['ki-typography-size-body'],
        }}
      >
        {children}
      </OverlayContent>
    </View>
  );
}

Object.defineProperty(KiCarouselItem, carouselItem, { value: true });

canonicalGenUiViews.set(KiCarouselItem, 'ki-carousel-item');
