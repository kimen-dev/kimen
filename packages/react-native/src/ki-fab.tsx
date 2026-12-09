import { scrollCollapsed } from '#kimen-shared/ki-fab-scroll';
import { useLayoutEffect, useRef, useState } from 'react';
import { LayoutAnimation } from 'react-native';

import { FabControl, FabPosition } from './fab-control.js';
import { feedbackText } from './feedback-announcement.js';
import type { KiFabProps } from './generated/ki-fab.js';
import { resolveKiFabProps } from './generated/ki-fab.js';
import { inlineLabel } from './inline-label.js';
import { allowsNavigation, navigateNative } from './navigation.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiFabProps } from './generated/ki-fab.js';

export function KiFab(props: KiFabProps) {
  const {
    bottomInset,
    children,
    collapseOnScroll,
    extended,
    href,
    icon,
    iconName,
    label,
    onClick,
    position,
    scrollOffset,
    size,
    variant,
    testID,
  } = resolveKiFabProps(props);
  const { reducedMotion, tokens } = useComponentTheme('ki-fab');
  const { route } = useThemeContext();
  const destination = href?.trim();
  const spoken = label?.trim();
  const [collapsed, setCollapsed] = useState(false);
  const offset =
    scrollOffset === undefined || !Number.isFinite(scrollOffset)
      ? undefined
      : Math.max(tokens['ki-layout-spacing-zero'], scrollOffset);
  const previous = useRef(offset);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = offset;
    const next =
      collapseOnScroll && extended && before !== undefined && offset !== undefined
        ? scrollCollapsed(before, offset, collapsed)
        : false;
    if (collapsed === next) return;
    if (!reducedMotion) {
      LayoutAnimation.configureNext({
        duration: tokens['ki-fab-collapse-duration'],
        update: { type: LayoutAnimation.Types.easeInEaseOut },
      });
    }
    setCollapsed(next);
  }, [collapseOnScroll, collapsed, extended, offset, reducedMotion, tokens]);

  return (
    <FabPosition position={position} bottomInset={bottomInset}>
      <FabControl
        testID={testID}
        label={spoken?.length ? spoken : inlineLabel(children).trim()}
        caption={label ?? feedbackText(children)}
        icon={icon}
        iconName={iconName}
        size={size}
        variant={variant}
        extended={extended && (!collapseOnScroll || !collapsed)}
        role={destination ? 'link' : 'button'}
        onActivate={() => {
          if (destination && allowsNavigation(onClick)) navigateNative(destination, route);
          onClick?.();
        }}
      />
    </FabPosition>
  );
}
