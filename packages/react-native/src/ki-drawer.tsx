import { isDownwardSwipe } from '#kimen-shared/ki-drawer-gesture';
import { useRef } from 'react';
import type { Ref } from 'react';
import { Animated, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import type { KiDrawerCloseReason, KiDrawerProps } from './generated/ki-drawer.js';
import { resolveKiDrawerProps } from './generated/ki-drawer.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { useOverlayDismissal } from './overlay-dismissal.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useAuthoredOverlayEntry } from './overlay-authored-entry.js';
import { focusOverlayControl } from './overlay-focus.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiDrawerCloseDetail,
  KiDrawerCloseReason,
  KiDrawerProps,
} from './generated/ki-drawer.js';

// Match the native token projection's 16 dp root unit.
const rootRem = 16;

function drawerSize(size: string | number | undefined, viewport: number, fallback: number) {
  const match = /^(\d+(?:\.\d+)?)(dp|px|rem|%)?$/u.exec(String(size ?? '').trim());
  if (!match) return Math.min(fallback, viewport);
  const amount = Number(match[1]);
  const unit = match[2];
  const extent =
    unit === '%' ? (amount / 100) * viewport : unit === 'rem' ? amount * rootRem : amount;
  return Math.min(extent, viewport);
}

export function KiDrawer(props: KiDrawerProps) {
  const {
    children,
    closeLabel,
    closeOnBackdrop,
    footer,
    headerActions,
    heading,
    initialFocus,
    modal,
    onKiClose,
    openerRef,
    open: requested,
    placement,
    restoreFocus,
    size,
  } = resolveKiDrawerProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-drawer');
  const { height, width } = useWindowDimensions();
  const { close, open } = useOverlayDismissal<KiDrawerCloseReason>(
    requested,
    (reason) => onKiClose?.({ reason }),
    'method',
  );
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-medium-2'],
    tokens['ki-motion-easing-standard'],
  );
  const gesture = useRef<{ identifier: number; x: number; y: number } | null>(null);
  const body = useAuthoredOverlayEntry(children, modal && !initialFocus);
  const namedEntry = useRef<OverlayFocusTarget>(null);
  const closeEntry = useRef<OverlayFocusTarget>(null);
  const bottom = placement === 'bottom';
  const zero = tokens['ki-layout-spacing-zero'];
  const padding = tokens['ki-layout-spacing-md'];
  const extent = drawerSize(size, bottom ? height : width, tokens['ki-drawer-size']);
  const ink = tokens['ki-drawer-fg'];

  const towardStart = (placement === 'start') === (direction === 'ltr');
  const distance = tokens['ki-motion-distance-md'];
  const translation = opacity.interpolate({
    inputRange: [0, 1],
    outputRange: [bottom || !towardStart ? distance : -distance, zero],
  });
  const panel = (entry?: Ref<OverlayFocusTarget>, surface?: Ref<OverlayFocusTarget>) => (
    <View
      pointerEvents="box-none"
      style={{
        flex: 1,
        direction,
        justifyContent: bottom ? 'flex-end' : undefined,
        alignItems: bottom ? 'stretch' : placement === 'start' ? 'flex-start' : 'flex-end',
      }}
    >
      <Animated.View
        ref={surface}
        collapsable={false}
        role="dialog"
        accessibilityLabel={heading}
        style={{
          opacity,
          transform: reducedMotion
            ? undefined
            : bottom
              ? [{ translateY: translation }]
              : [{ translateX: translation }],
          width: bottom ? undefined : extent,
          flex: bottom ? undefined : 1,
          flexShrink: bottom ? 1 : undefined,
          maxHeight: bottom ? extent : undefined,
          backgroundColor: tokens['ki-drawer-bg'],
          borderColor: tokens['ki-outline-low-em'],
          borderWidth: tokens['ki-outline-hairline-width'],
          borderRadius: tokens['ki-drawer-radius'],
          boxShadow: [...tokens['ki-drawer-shadow']],
        }}
      >
        {bottom && (
          <View
            testID="kimen-drawer-handle"
            onTouchStart={({ nativeEvent }) => {
              gesture.current = {
                identifier: nativeEvent.identifier,
                x: nativeEvent.pageX,
                y: nativeEvent.pageY,
              };
            }}
            onTouchCancel={() => {
              gesture.current = null;
            }}
            onTouchEnd={({ nativeEvent }) => {
              const start = gesture.current;
              gesture.current = null;
              if (
                start?.identifier === nativeEvent.identifier &&
                isDownwardSwipe(nativeEvent.pageX - start.x, nativeEvent.pageY - start.y)
              )
                close('swipe');
            }}
            style={{
              minHeight: tokens['ki-layout-touch-target'],
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: tokens['ki-drawer-handle-size'],
                height: tokens['ki-drawer-handle-thickness'],
                borderRadius: tokens['ki-drawer-handle-thickness'] / 2,
                backgroundColor: tokens['ki-drawer-handle-color'],
              }}
            />
          </View>
        )}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            paddingHorizontal: padding,
            gap: padding,
          }}
        >
          <View
            ref={entry}
            accessible
            focusable={modal}
            accessibilityRole="header"
            accessibilityLabel={heading}
            style={{ flex: 1 }}
          >
            <Text
              style={{
                fontFamily: tokens['ki-drawer-heading-font-family'],
                fontSize: tokens['ki-typography-size-title-2'],
                fontWeight: tokens['ki-typography-weight-body-medium'],
                color: ink,
              }}
            >
              {heading}
            </Text>
          </View>
          {headerActions}
          {closeLabel && (
            <OverlayAction
              controlRef={modal ? closeEntry : undefined}
              label={closeLabel}
              onPress={() => {
                close('button');
              }}
              color={ink}
              size={tokens['ki-drawer-close-size']}
            />
          )}
        </View>
        <ScrollView
          style={{ flexGrow: bottom ? 0 : 1, flexShrink: 1 }}
          contentContainerStyle={{ padding }}
          keyboardShouldPersistTaps="handled"
        >
          <OverlayContent style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
            {body.children}
          </OverlayContent>
        </ScrollView>
        {footer != null && (
          <View
            style={{
              padding,
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: padding,
            }}
          >
            {footer}
          </View>
        )}
      </Animated.View>
    </View>
  );

  if (modal) {
    return (
      <OverlayModal
        present={present}
        label={heading}
        onEscape={() => {
          close('escape');
        }}
        onScrim={
          closeOnBackdrop
            ? () => {
                close('backdrop');
              }
            : undefined
        }
        openerRef={openerRef}
        initialFocus={
          initialFocus ??
          (() => {
            focusOverlayControl(body.target.current ?? closeEntry.current ?? namedEntry.current);
          })
        }
        restoreFocus={restoreFocus}
      >
        {(_entry, surface) => panel(namedEntry, surface)}
      </OverlayModal>
    );
  }
  return present ? (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: zero, bottom: zero, start: zero, end: zero }}
    >
      {panel()}
    </View>
  ) : null;
}
