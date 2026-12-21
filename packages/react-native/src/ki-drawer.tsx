import { isDownwardSwipe } from '#kimen-shared/ki-drawer-gesture';
import { useLayoutEffect, useRef } from 'react';
import type { Ref } from 'react';
import { Animated, ScrollView, Text, View } from 'react-native';

import type { KiDrawerCloseReason, KiDrawerProps } from './generated/ki-drawer.js';
import { formInk } from './form-contrast.js';
import { resolveKiDrawerProps } from './generated/ki-drawer.js';
import { useLocalizer } from './locale-text.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { useOverlayDismissal, usePresentedProps } from './overlay-dismissal.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { fullUsableExtent, useOverlayInsets } from './overlay-insets.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { KeyedOverlayModal } from './overlay-keyed-modal.js';
import { useAuthoredOverlayEntry } from './overlay-authored-entry.js';
import { focusOverlayField } from './overlay-focus.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type {
  KiDrawerCloseDetail,
  KiDrawerCloseReason,
  KiDrawerProps,
} from './generated/ki-drawer.js';

// Match the native token projection's 16 dp root unit.
const rootRem = 16;

function drawerSize(size: string | number | undefined, fallback: number): number | `${number}%` {
  const match = /^(\d+(?:\.\d+)?)(dp|px|rem|%)?$/u.exec(String(size ?? '').trim());
  if (!match) return fallback;
  const amount = Number(match[1]);
  if (match[2] === '%') return `${String(Math.min(amount, 100))}%` as `${number}%`;
  return match[2] === 'rem' ? amount * rootRem : amount;
}

export function KiDrawer(props: KiDrawerProps) {
  const resolved = resolveKiDrawerProps(props);
  const presentation = <DrawerPresentation {...resolved} />;
  return presentation as typeof presentation | null;
}

function DrawerPresentation(props: ReturnType<typeof resolveKiDrawerProps>) {
  const { open: requested } = props;
  const closeGuard = useRef(props.onKiClose);
  useLayoutEffect(() => {
    closeGuard.current = props.onKiClose;
  }, [props.onKiClose]);
  const { direction, increasedContrast, reducedMotion, tokens } = useComponentTheme('ki-drawer');
  const available = useThemeContext().value.tokens;
  const { insets } = useOverlayInsets();
  const localized = useLocalizer('ki-drawer');
  const { close, open, modal, attempt, restoration, isCurrent, shown, settled } =
    useOverlayDismissal<KiDrawerCloseReason>(
      requested,
      (reason): unknown => closeGuard.current?.({ reason }),
      'method',
      props.restoreFocus,
      props.modal,
    );
  const {
    children,
    closeLabel,
    closeOnBackdrop,
    footer,
    headerActions,
    heading,
    initialFocus,
    openerRef,
    placement,
    size,
  } = usePresentedProps(props, open);

  const {
    present,
    opacity: progress,
    exitOpacity,
  } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-medium-2'],
    tokens['ki-motion-easing-standard'],
    true,
  );
  useLayoutEffect(() => {
    if (modal) return;
    if (open) shown();
    else if (!present) settled();
  }, [modal, open, present, shown, settled]);
  const isPresented = () => isCurrent() && (!modal || attempt.openingId !== undefined);
  const dismiss = (reason: KiDrawerCloseReason) => {
    if (isPresented()) close(reason);
  };
  const gesture = useRef<{ openingId: number; identifier: number; x: number; y: number } | null>(
    null,
  );
  const body = useAuthoredOverlayEntry(children, modal && !initialFocus);
  const namedEntry = useRef<OverlayFocusTarget>(null);
  const closeEntry = useRef<OverlayFocusTarget>(null);
  const bottom = placement === 'bottom';
  const zero = tokens['ki-layout-spacing-zero'];
  const padding = tokens['ki-layout-spacing-md'];
  const extent = drawerSize(size, tokens['ki-drawer-size']);
  const ink = tokens['ki-drawer-fg'];

  const towardStart = (placement === 'start') === (direction === 'ltr');
  const distance = tokens['ki-motion-distance-md'];
  const translation = progress.interpolate({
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
          opacity: exitOpacity,
          transform: reducedMotion
            ? undefined
            : bottom
              ? [{ translateY: translation }]
              : [{ translateX: translation }],
          width: bottom ? undefined : extent,
          maxWidth: fullUsableExtent,
          flex: bottom ? undefined : 1,
          flexShrink: bottom ? 1 : undefined,
          maxHeight: bottom ? extent : fullUsableExtent,
          backgroundColor: tokens['ki-drawer-bg'],
          borderColor: increasedContrast
            ? formInk(tokens, tokens['ki-outline-low-em'], tokens['ki-drawer-bg'])
            : tokens['ki-outline-low-em'],
          borderWidth: tokens['ki-outline-hairline-width'],
          borderRadius: tokens['ki-drawer-radius'],
          boxShadow: [...tokens['ki-drawer-shadow']],
        }}
      >
        {bottom && (
          <View
            testID="kimen-drawer-handle"
            onTouchStart={({ nativeEvent }) => {
              if (!isPresented()) return;
              gesture.current = {
                openingId: attempt.id,
                identifier: nativeEvent.identifier,
                x: nativeEvent.pageX,
                y: nativeEvent.pageY,
              };
            }}
            onTouchCancel={({ nativeEvent }) => {
              const start = gesture.current;
              if (
                isPresented() &&
                start?.openingId === attempt.id &&
                start.identifier === nativeEvent.identifier
              ) {
                gesture.current = null;
              }
            }}
            onTouchEnd={({ nativeEvent }) => {
              const start = gesture.current;
              if (
                !isPresented() ||
                start?.openingId !== attempt.id ||
                start.identifier !== nativeEvent.identifier
              )
                return;
              gesture.current = null;
              if (isDownwardSwipe(nativeEvent.pageX - start.x, nativeEvent.pageY - start.y))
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
                fontWeight: tokens['ki-typography-weight-body-semibold'],
                lineHeight: tokens['ki-typography-line-height-title-2'],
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
              label={localized('closeLabel', closeLabel)}
              onPress={() => {
                dismiss('button');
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
              borderTopColor: tokens['ki-outline-low-em'],
              borderTopWidth:
                tokens['ki-drawer-footer-divider-width'] ??
                available['ki-dialog-divider-width'] ??
                tokens['ki-outline-hairline-width'],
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
      <KeyedOverlayModal
        testID={props.testID}
        present={present}
        presentationId={attempt.id}
        onShow={() => {
          attempt.openingId = attempt.id;
          shown();
        }}
        onSettled={settled}
        interactive={open}
        focusReady={open}
        label={heading}
        onEscape={() => {
          dismiss('escape');
        }}
        onScrim={
          closeOnBackdrop
            ? () => {
                dismiss('backdrop');
              }
            : undefined
        }
        openerRef={openerRef}
        initialFocus={
          initialFocus ??
          (() => {
            focusOverlayField(body.target.current ?? closeEntry.current ?? namedEntry.current);
          })
        }
        restoration={restoration}
      >
        {(_entry, surface) => panel(namedEntry, surface)}
      </KeyedOverlayModal>
    );
  }
  return present ? (
    <OverlaySafeArea
      testID={props.testID}
      insets={insets}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: zero, bottom: zero, start: zero, end: zero }}
    >
      {panel()}
    </OverlaySafeArea>
  ) : null;
}
