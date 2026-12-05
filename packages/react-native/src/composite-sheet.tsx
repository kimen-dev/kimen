import { isValidElement, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { Animated, ScrollView, Text, View } from 'react-native';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';
import type { OverlayPlacement } from '#kimen-shared/anchored-overlay-position';

import { nativeName, readAccessibilityProp } from './accessibility-props.js';
import type { NativeAccessibilityProps } from './accessibility-props.js';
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
import { useSheetEntryFocus } from './sheet-entry-focus.js';
import { useThemeContext } from './theme-context.js';

interface CompositeSheetProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  role: 'menu' | 'dialog';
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
  childEntry?: boolean;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    close: () => void,
    closing: OverlayClosingRef,
  ) => ReactNode;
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
  triggerName,
  Trigger = OverlayTrigger,
  placement = 'bottom-start',
  openerRef,
  scrim = true,
  lightDismiss = true,
  onClosed,
  initialFocus,
  childEntry = false,
  children,
  surface,
}: CompositeSheetProps) {
  const moveFocus = useSheetEntryFocus(open);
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
  const external = isValidElement<NativeAccessibilityProps>(trigger);
  const ownRef = useRef<OverlayFocusTarget>(null);
  const [anchorReady, setAnchorReady] = useState(false);
  const awaitingAnchor = useRef(false);
  const settleAnchor = useCallback(() => {
    if (!awaitingAnchor.current) return;
    awaitingAnchor.current = false;
    setAnchorReady(true);
  }, []);
  const anchor = useMeasuredFrame(external && present, settleAnchor);
  const measureTrigger = anchor.measure;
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
      awaitingAnchor.current = false;
    }
  }, [present]);
  function layoutViewport({ nativeEvent: { layout } }: LayoutChangeEvent) {
    const { x, y, width, height } = layout;
    if (![x, y, width, height].every(Number.isFinite) || width < 0 || height < 0) return;
    setSafeLayout((previous) =>
      previous?.x === x &&
      previous.y === y &&
      previous.width === width &&
      previous.height === height
        ? previous
        : layout,
    );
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
  const sheet = !external;
  const closing = useOverlayClosing(open);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  const requestOpen = (next: boolean) => {
    if (next) setOpen(true);
    else close();
  };
  const name =
    label ??
    triggerName ??
    (external ? readAccessibilityProp(trigger.props, nativeName) : undefined);

  return (
    <>
      {external && (
        <Trigger
          anchorRef={anchor.ref}
          triggerRef={ownRef}
          onLayout={anchor.measure}
          prepare={(control, pilot) =>
            prepareOverlayDisclosure(
              control,
              pilot,
              open,
              requestOpen,
              disclosureLabels,
              triggerName,
            )
          }
          onActivate={() => {
            requestOpen(!open);
          }}
        >
          {trigger}
        </Trigger>
      )}
      <OverlayModal
        present={present}
        interactive={open}
        focusReady={open && (!external || (anchorReady && Boolean(effective)))}
        moveFocus={moveFocus}
        openerRef={openerRef ?? ownRef}
        label={name}
        initialFocus={initialFocus}
        scrim={scrim}
        onScrim={lightDismiss ? close : undefined}
        onEscape={close}
        onShow={() => {
          if (!external) return;
          awaitingAnchor.current = true;
          measureTrigger();
        }}
        onClosed={onClosed}
      >
        {(entry, panelRef) => {
          const closeAction = (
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
              testID="kimen-composite-sheet"
              style={{
                ...surface,
                opacity,
                direction,
                alignSelf: sheet ? 'center' : (surface.alignSelf ?? 'stretch'),
                position: effective || sheet ? 'absolute' : undefined,
                bottom: sheet ? zero : undefined,
                width: sheet ? fullUsableExtent : undefined,
                start: effective?.start,
                top: effective?.y,
                maxWidth,
                minWidth: Math.min(
                  typeof surface.minWidth === 'number' ? surface.minWidth : zero,
                  maxWidth,
                ),
                maxHeight,
              }}
            >
              <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
                {children(entry, close, closing)}
              </ScrollView>
              {closeAction}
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
