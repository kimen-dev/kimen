import { useLayoutEffect, useState } from 'react';
import { Animated, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { CompositeAction } from './composite-action.js';
import type { CompositeSheetProps } from './composite-sheet-frame.js';
import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import type { Frame } from './overlay-anchor.js';
import { OverlayClosing } from './overlay-closing.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useThemeContext } from './theme-context.js';

export interface CompositeSheetPanelProps {
  options: CompositeSheetProps;
  anchor: Frame | undefined;
  anchorReady: boolean;
  external: boolean;
  present: boolean;
  opacity: Animated.Value;
  moveFocus: boolean;
  openerRef: OverlayOpenerRef;
  name: string | undefined;
  onShow: () => void;
  close: () => void;
  closing: OverlayClosingRef;
}

export function CompositeSheetPanel({
  options,
  anchor,
  anchorReady,
  external,
  present,
  opacity,
  moveFocus,
  openerRef,
  name,
  onShow,
  close,
  closing,
}: CompositeSheetPanelProps) {
  const {
    open,
    placement = 'bottom-start',
    initialFocus,
    scrim = true,
    lightDismiss = true,
    onClosed,
    childEntry = false,
    closeLabel,
    ink,
    role,
    surface,
    children,
  } = options;
  const { direction, tokens } = useThemeContext().value;
  const { width, height } = useWindowDimensions();
  const zero = tokens['ki-layout-spacing-zero'];
  const viewport = useMeasuredFrame(present);
  const [safeLayout, setSafeLayout] = useState<Frame>();
  useLayoutEffect(() => {
    if (!present) {
      setSafeLayout(undefined);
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
  const bounds = safeLayout ?? { x: zero, y: zero, width, height };
  const refinement = viewport.frame;
  const usable =
    refinement?.width === bounds.width && refinement.height === bounds.height
      ? { ...bounds, x: refinement.x, y: refinement.y }
      : bounds;
  const maxWidth = Math.min(surface.maxWidth, usable.width);
  const maxHeight = Math.min(surface.maxHeight ?? usable.height, usable.height);
  const effective =
    anchor &&
    panel &&
    anchorPosition(
      anchor,
      { width: Math.min(panel.width, maxWidth), height: Math.min(panel.height, maxHeight) },
      usable,
      placement,
      direction,
      tokens['ki-anchored-surface-gap'],
    );
  const sheet = !external;
  return (
    <OverlayModal
      present={present}
      interactive={open}
      focusReady={open && (!external || (anchorReady && Boolean(effective)))}
      moveFocus={moveFocus}
      openerRef={openerRef}
      label={name}
      initialFocus={initialFocus}
      scrim={scrim}
      onScrim={lightDismiss ? close : undefined}
      onEscape={close}
      onShow={onShow}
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
              width: sheet ? maxWidth : undefined,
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
  );
}
