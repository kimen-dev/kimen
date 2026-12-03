import { isValidElement, useLayoutEffect, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { Animated, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { ViewProps, ViewStyle } from 'react-native';
import type { OverlayPlacement } from '#kimen-shared/anchored-overlay-position';

import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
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
  stack?: {
    viewport: {
      attach: (child: OverlayFocusTarget | null, root: OverlayOpenerRef) => void;
      onLayout: NonNullable<ViewProps['onLayout']>;
    };
    panel: ViewStyle & { width: number; maxHeight: number };
    padding: ViewStyle;
    hidden: boolean;
    observeEntry: (opacity: Animated.Value) => () => void;
    onPresentationChange: (presented: boolean) => void;
    renderOpener: (present: boolean) => ReactNode;
    renderDismiss: (close: () => void, opacity: Animated.Value) => ReactNode;
  };
  openerRef?: OverlayOpenerRef | undefined;
  scrim?: boolean;
  lightDismiss?: boolean;
  onClosed?: (() => void) | undefined;
  initialFocus?: (() => void) | undefined;
  childEntry?: boolean;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    close: () => void,
    closing: OverlayClosingRef,
  ) => ReactNode;
  surface: ViewStyle & { backgroundColor: string; maxWidth: number; maxHeight?: number };
}

function StackEntryObserver({
  opacity,
  observe,
}: {
  opacity: Animated.Value;
  observe: (opacity: Animated.Value) => () => void;
}) {
  // Child layout effects run before the sheet starts its native-driver animation.
  useLayoutEffect(() => observe(opacity), [observe, opacity]);
  return null;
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
  stack,
  openerRef,
  scrim = true,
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
  const onStackPresentation = stack?.onPresentationChange;
  useLayoutEffect(() => {
    if (!present) onStackPresentation?.(false);
  }, [onStackPresentation, present]);
  const anchor = useMeasuredFrame(external && present);
  const measureTrigger = anchor.measure;
  useLayoutEffect(() => {
    measureTrigger();
  }, [measureTrigger, trigger]);
  const zero = tokens['ki-layout-spacing-zero'];
  const viewport = useMeasuredFrame(!stack && present);
  const { panel, onLayout } = usePanelLayout(external && present);
  const usable = viewport.frame ?? { x: zero, y: zero, width, height };
  const maxWidth = stack?.panel.width ?? Math.min(surface.maxWidth, usable.width);
  const maxHeight =
    stack?.panel.maxHeight ?? Math.min(surface.maxHeight ?? usable.height, usable.height);
  const effective =
    anchor.frame &&
    panel &&
    anchorPosition(
      anchor.frame,
      { width: Math.min(panel.width, maxWidth), height: Math.min(panel.height, maxHeight) },
      usable,
      placement,
      direction,
      tokens['ki-anchored-surface-gap'],
    );
  const sheet = !external && !stack;
  const closing = useOverlayClosing(open);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  const name = label ?? (external ? trigger.props.accessibilityLabel : undefined);

  return (
    <>
      {open && !reducedMotion && stack && (
        <StackEntryObserver opacity={opacity} observe={stack.observeEntry} />
      )}
      {stack?.renderOpener(present)}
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
        interactive={open}
        focusReady={open}
        openerRef={openerRef ?? ownRef}
        label={name}
        initialFocus={
          onStackPresentation
            ? () => {
                onStackPresentation(true);
              }
            : initialFocus
        }
        scrim={scrim}
        onScrim={lightDismiss ? close : undefined}
        onEscape={close}
        onClosed={onClosed}
      >
        {(entry, panelRef, root) => {
          const stackViewport = stack?.viewport;
          const closeAction = !stack && (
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
          );
          const panelView = present && (
            <Animated.View
              ref={panelRef}
              onLayout={external ? onLayout : undefined}
              collapsable={false}
              role={role}
              accessibilityLabel={name}
              testID={stack ? undefined : 'kimen-composite-sheet'}
              style={{
                ...surface,
                opacity,
                direction,
                alignSelf: sheet ? 'center' : stack ? 'stretch' : (surface.alignSelf ?? 'stretch'),
                flexShrink: stack ? 1 : undefined,
                position: effective || sheet ? 'absolute' : undefined,
                bottom: sheet ? zero : undefined,
                padding: stack ? undefined : surface.padding,
                overflow: stack ? 'hidden' : surface.overflow,
                width: stack || sheet ? maxWidth : undefined,
                start: effective?.start,
                top: effective?.y,
                maxWidth,
                minWidth: Math.min(
                  typeof surface.minWidth === 'number' ? surface.minWidth : zero,
                  usable.width,
                ),
                maxHeight,
              }}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                style={stack ? { flexShrink: 1, maxWidth, maxHeight } : { flexShrink: 1 }}
                contentContainerStyle={stack?.padding}
              >
                {children(entry, close, closing)}
              </ScrollView>
              {closeAction}
            </Animated.View>
          );
          return (
            <OverlayClosing.Provider value={closing}>
              <View
                ref={
                  stackViewport
                    ? (child) => {
                        stackViewport.attach(child, root);
                      }
                    : viewport.ref
                }
                onLayout={stackViewport?.onLayout ?? viewport.measure}
                collapsable={false}
                pointerEvents="box-none"
                style={{
                  flex: 1,
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  // Mount both animated layers before presenting the first frame.
                  opacity: stack?.hidden ? zero : undefined,
                }}
              >
                {stack && present ? (
                  <View pointerEvents="box-none" testID="kimen-composite-sheet" style={stack.panel}>
                    {panelView}
                  </View>
                ) : (
                  panelView
                )}
                {present && stack?.renderDismiss(close, opacity)}
              </View>
            </OverlayClosing.Provider>
          );
        }}
      </OverlayModal>
    </>
  );
}
