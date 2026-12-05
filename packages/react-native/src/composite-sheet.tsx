import { isValidElement, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { Animated, ScrollView, Text, View } from 'react-native';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';
import type { OverlayPlacement } from '#kimen-shared/anchored-overlay-position';

import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import type { Frame } from './overlay-anchor.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import { CompositeAction } from './composite-action.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { fullUsableExtent, insetWindow, useOverlayInsets } from './overlay-insets.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { prepareOverlayDisclosure } from './overlay-disclosure.js';
import { useThemeContext } from './theme-context.js';

export interface CompositeSheetProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  role: 'menu' | 'dialog';
  moveFocus?: boolean | undefined;
  label?: string | undefined;
  closeLabel: string;
  ink: string;
  trigger?: ReactNode;
  triggerName?: string | undefined;
  Trigger?: typeof OverlayTrigger | undefined;
  placement?: OverlayPlacement;
  openerRef?: OverlayOpenerRef | undefined;
  scrim?: boolean;
  lightDismiss?: boolean;
  onClosed?: (() => void) | undefined;
  initialFocus?: (() => void) | undefined;
  portal?: ((content: ReactNode) => ReactNode) | undefined;
  childEntry?: boolean;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    close: () => void,
    closing: OverlayClosingRef,
  ) => ReactNode;
  surface: ViewStyle & {
    backgroundColor: string;
    maxWidth: number;
    minWidth?: number;
    maxHeight?: number;
  };
}

export function CompositeSheet({
  open,
  setOpen,
  role,
  moveFocus = true,
  label,
  closeLabel,
  ink,
  trigger,
  triggerName,
  Trigger = OverlayTrigger,
  placement = 'bottom-start',
  openerRef,
  scrim = true,
  lightDismiss = true,
  onClosed,
  initialFocus,
  portal,
  childEntry = false,
  children,
  surface,
}: CompositeSheetProps) {
  const {
    value: { direction, reducedMotion, tokens },
    disclosureLabels,
  } = useThemeContext();
  const { window, insets } = useOverlayInsets();
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const external = isValidElement(trigger);
  const triggerRef = useRef<OverlayFocusTarget>(null);
  const [anchorReady, setAnchorReady] = useState(false);
  const shown = useRef(false);
  const settleAnchor = useCallback(() => {
    if (shown.current) setAnchorReady(true);
  }, []);
  const anchor = useMeasuredFrame(external && present, settleAnchor);
  const { measure: measureTrigger, frame: anchorFrame } = anchor;
  useLayoutEffect(() => {
    measureTrigger();
  }, [measureTrigger, trigger]);
  const zero = tokens['ki-layout-spacing-zero'];
  const viewport = useMeasuredFrame(present);
  const [safeLayout, setSafeLayout] = useState<Frame>();
  useLayoutEffect(() => {
    if (!present) {
      setSafeLayout(undefined);
      setAnchorReady(false);
      shown.current = false;
    }
  }, [present]);
  function layoutViewport({ nativeEvent: { layout } }: LayoutChangeEvent) {
    const { x, y, width, height } = layout;
    if (![x, y, width, height].every(Number.isFinite) || width < 0 || height < 0) return;
    setSafeLayout(layout);
    viewport.measure();
  }
  const { panel, onLayout } = usePanelLayout(external && present);
  const bounds = safeLayout ?? insetWindow(window, insets, direction);
  const refinement = viewport.frame;
  const usable =
    refinement?.width === bounds.width && refinement.height === bounds.height
      ? { ...bounds, x: refinement.x, y: refinement.y }
      : bounds;
  const maxWidth = Math.min(surface.maxWidth, usable.width);
  const maxHeight = Math.min(surface.maxHeight ?? usable.height, usable.height);
  const effective =
    anchorFrame &&
    panel &&
    anchorPosition(
      anchorFrame,
      { width: Math.min(panel.width, maxWidth), height: Math.min(panel.height, maxHeight) },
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
  const toggle = () => {
    if (open) close();
    else setOpen(true);
  };
  return (
    <>
      {external && (
        <Trigger
          anchorRef={anchor.ref}
          triggerRef={triggerRef}
          onLayout={measureTrigger}
          prepare={(control, pilot) =>
            prepareOverlayDisclosure(control, pilot, open, toggle, disclosureLabels, triggerName)
          }
          onActivate={toggle}
        >
          {trigger}
        </Trigger>
      )}
      <OverlayModal
        present={present}
        interactive={open}
        focusReady={open && (!external || (anchorReady && !!effective))}
        moveFocus={moveFocus}
        openerRef={openerRef ?? triggerRef}
        label={label}
        initialFocus={initialFocus}
        portal={portal}
        scrim={scrim}
        onScrim={lightDismiss ? close : undefined}
        onEscape={close}
        onShow={() => {
          if (!external) return;
          shown.current = true;
          measureTrigger();
        }}
        onClosed={onClosed}
      >
        {(entry, panelRef) => {
          const panelView = present && (
            <Animated.View
              ref={panelRef}
              onLayout={external ? onLayout : undefined}
              collapsable={false}
              role={role}
              accessibilityLabel={label}
              testID="kimen-composite-sheet"
              style={{
                ...surface,
                opacity,
                direction,
                alignSelf: external ? 'stretch' : 'center',
                position: external && !effective ? undefined : 'absolute',
                bottom: external ? undefined : zero,
                width: external ? undefined : fullUsableExtent,
                start: effective?.start,
                top: effective?.y,
                maxWidth,
                minWidth: Math.min(surface.minWidth ?? zero, maxWidth),
                maxHeight,
              }}
            >
              <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
                {children(entry, close, closing)}
              </ScrollView>
              <CompositeAction
                controlRef={childEntry ? undefined : entry}
                label={closeLabel}
                paint={{ fill: surface.backgroundColor, ink }}
                style={{ alignSelf: 'flex-end' }}
                onActivate={close}
              >
                {(color) => (
                  <Text style={{ color, fontSize: tokens['ki-typography-size-body'] }}>
                    {closeLabel}
                  </Text>
                )}
              </CompositeAction>
            </Animated.View>
          );
          return (
            <OverlayClosing.Provider value={closing}>
              <View
                ref={viewport.ref}
                onLayout={layoutViewport}
                collapsable={false}
                pointerEvents="box-none"
                style={{
                  flex: 1,
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                }}
              >
                {panelView}
              </View>
            </OverlayClosing.Provider>
          );
        }}
      </OverlayModal>
    </>
  );
}
