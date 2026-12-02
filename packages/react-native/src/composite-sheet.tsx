import { isValidElement, useLayoutEffect, useRef } from 'react';
import type { ReactNode, Ref } from 'react';
import { Animated, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { OverlayPlacement } from '#kimen-shared/anchored-overlay-position';

import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import { useOverlayClosing } from './overlay-closing.js';
import { CompositeAction } from './composite-action.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { useThemeContext } from './theme-context.js';

interface CompositeSheetProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  role: 'menu' | 'dialog';
  label?: string | undefined;
  closeLabel: string;
  ink: string;
  trigger?: ReactNode;
  placement?: OverlayPlacement;
  openerRef?: OverlayOpenerRef | undefined;
  scrim?: boolean;
  scrimColor?: string | undefined;
  lightDismiss?: boolean;
  onClosed?: (() => void) | undefined;
  initialFocus?: (() => void) | undefined;
  childEntry?: boolean;
  children: (entry: Ref<OverlayFocusTarget>, close: () => void) => ReactNode;
  surface: ViewStyle & { backgroundColor: string; maxWidth: number; maxHeight?: number };
}

export function CompositeSheet({
  open,
  setOpen,
  role,
  label,
  closeLabel,
  ink,
  trigger,
  placement = 'bottom-start',
  openerRef,
  scrim = true,
  scrimColor,
  lightDismiss = true,
  onClosed,
  initialFocus,
  childEntry = false,
  children,
  surface,
}: CompositeSheetProps) {
  const { direction, reducedMotion, tokens } = useThemeContext().value;
  const { width, height } = useWindowDimensions();
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const external = isValidElement<{ accessibilityLabel?: string }>(trigger);
  const ownRef = useRef<OverlayFocusTarget>(null);
  const anchor = useMeasuredFrame(external && present);
  const measureTrigger = anchor.measure;
  useLayoutEffect(() => {
    measureTrigger();
  }, [measureTrigger, trigger]);
  const viewport = useMeasuredFrame(external && present);
  const { panel, onLayout } = usePanelLayout(external && present);
  const zero = tokens['ki-layout-spacing-zero'];
  const usable = viewport.frame ?? { x: zero, y: zero, width, height };
  const effective =
    anchor.frame &&
    panel &&
    anchorPosition(
      anchor.frame,
      panel,
      usable,
      placement,
      direction,
      tokens['ki-anchored-surface-gap'],
    );
  const closing = useOverlayClosing(open);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  const name = label ?? (external ? trigger.props.accessibilityLabel : undefined);

  return (
    <>
      {external && (
        <OverlayTrigger
          anchorRef={anchor.ref}
          triggerRef={ownRef}
          onLayout={anchor.measure}
          expanded={open}
          onActivate={() => {
            if (open) close();
            else setOpen(true);
          }}
        >
          {trigger}
        </OverlayTrigger>
      )}
      <OverlayModal
        present={present}
        active={open}
        closingRef={closing}
        openerRef={openerRef ?? ownRef}
        label={name}
        initialFocus={initialFocus}
        scrim={scrim}
        scrimColor={scrimColor}
        onScrim={lightDismiss ? close : undefined}
        onEscape={close}
        onClosed={onClosed}
      >
        {(entry, panelRef) => (
          <View
            ref={viewport.ref}
            onLayout={viewport.measure}
            collapsable={false}
            pointerEvents="box-none"
            style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}
          >
            {present && (
              <Animated.View
                ref={panelRef}
                onLayout={onLayout}
                collapsable={false}
                role={role}
                accessibilityLabel={name}
                testID="kimen-composite-sheet"
                style={{
                  ...surface,
                  opacity,
                  direction,
                  alignSelf: surface.alignSelf ?? 'stretch',
                  position: effective ? 'absolute' : undefined,
                  start: effective?.start,
                  top: effective?.y,
                  maxWidth: Math.min(surface.maxWidth, usable.width),
                  minWidth: Math.min(
                    typeof surface.minWidth === 'number' ? surface.minWidth : zero,
                    usable.width,
                  ),
                  maxHeight: Math.min(surface.maxHeight ?? usable.height, usable.height),
                }}
              >
                <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
                  {children(entry, close)}
                </ScrollView>
                <View style={{ alignSelf: 'flex-end' }}>
                  <CompositeAction
                    controlRef={childEntry ? undefined : entry}
                    label={closeLabel}
                    paint={{ fill: surface.backgroundColor, ink }}
                    onActivate={close}
                  >
                    {(color) => (
                      <Text style={{ color, fontSize: tokens['ki-typography-size-body'] }}>
                        {closeLabel}
                      </Text>
                    )}
                  </CompositeAction>
                </View>
              </Animated.View>
            )}
          </View>
        )}
      </OverlayModal>
    </>
  );
}
