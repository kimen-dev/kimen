import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Ref, RefObject } from 'react';
import { Animated, Keyboard, Platform, ScrollView, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { CompositeAction } from './composite-action.js';
import type { CompositeSheetProps } from './composite-sheet.js';
import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import type { Frame } from './overlay-anchor.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { fullUsableExtent, insetWindow, useOverlayInsets } from './overlay-insets.js';
import { useThemeContext } from './theme-context.js';

interface DeferredSheetLayoutProps {
  options: CompositeSheetProps;
  anchorRef: RefObject<OverlayFocusTarget | null>;
  anchorLayout: number;
  shown: boolean;
  external: boolean;
  opacity: Animated.Value;
  name: string | undefined;
  close: () => void;
  closing: OverlayClosingRef;
  entry: OverlayOpenerRef;
  panelRef: Ref<OverlayFocusTarget>;
  fillSheet?: boolean;
  onReady: (state: 'pending' | 'mounted' | 'positioned') => void;
}

export function DeferredSheetLayout({
  options,
  anchorRef,
  anchorLayout,
  shown,
  external,
  opacity,
  name,
  close,
  closing,
  entry,
  panelRef,
  fillSheet = false,
  onReady,
}: DeferredSheetLayoutProps) {
  const {
    placement = 'bottom-start',
    childEntry = false,
    closeLabel,
    ink,
    role,
    surface,
    children,
  } = options;
  const { direction, tokens } = useThemeContext().value;
  const { window, insets } = useOverlayInsets();
  const [anchorReady, setAnchorReady] = useState(false);
  const anchorRequest = useRef({ shown, layout: anchorLayout, trigger: options.trigger });
  const measured = useCallback(() => {
    if (anchorRequest.current.shown) setAnchorReady(true);
  }, []);
  const { frame: anchor, measure } = useMeasuredFrame(external, measured, anchorRef, true);
  useLayoutEffect(() => {
    const previous = anchorRequest.current;
    const trigger = options.trigger;
    if (
      previous.shown === shown &&
      previous.layout === anchorLayout &&
      previous.trigger === trigger
    )
      return;
    anchorRequest.current = { shown, layout: anchorLayout, trigger };
    measure();
  }, [measure, shown, anchorLayout, options.trigger]);
  const zero = tokens['ki-layout-spacing-zero'];
  const viewport = useMeasuredFrame(true);
  const [safeLayout, setSafeLayout] = useState<Frame>();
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
  const { panel, onLayout } = usePanelLayout(external);
  const bounds = safeLayout ?? insetWindow(window, insets, direction);
  const refinement = viewport.frame;
  const viewportBounds =
    refinement?.width === bounds.width && refinement.height === bounds.height
      ? { ...bounds, x: refinement.x, y: refinement.y }
      : bounds;
  const usable = useKeyboardViewport(viewportBounds);
  const [contentHeight, setContentHeight] = useState<number>();
  const [closeHeight, setCloseHeight] = useState<number>();
  const maxWidth = Math.min(surface.maxWidth, usable.width);
  const maxHeight = Math.min(surface.maxHeight ?? usable.height, usable.height);
  const chrome = 2 * (Number(surface.padding ?? zero) + (surface.borderWidth ?? zero));
  const height =
    contentHeight === undefined || closeHeight === undefined
      ? undefined
      : Math.min(maxHeight, contentHeight + closeHeight + chrome);
  // The account menu supplies equal min/max widths; keep its intended width
  // while clamping the panel to the current safe viewport.
  const preferredWidth = surface.minWidth === surface.maxWidth ? maxWidth : undefined;
  const effective =
    anchor &&
    panel &&
    anchorPosition(
      anchor,
      {
        width: preferredWidth ?? Math.min(panel.width, maxWidth),
        height: height ?? Math.min(panel.height, maxHeight),
      },
      usable,
      placement,
      direction,
      tokens['ki-anchored-surface-gap'],
    );
  const sheet = !external;
  const focusReady = !external || (anchorReady && Boolean(effective));
  useLayoutEffect(() => {
    onReady(focusReady ? 'positioned' : 'mounted');
    return () => {
      onReady('pending');
    };
  }, [focusReady, onReady]);
  const closeAction = (
    <View
      onLayout={({ nativeEvent: { layout } }) => {
        setCloseHeight(layout.height);
      }}
      style={{ alignSelf: 'flex-end', flexShrink: zero }}
    >
      <CompositeAction
        controlRef={childEntry ? undefined : entry}
        label={closeLabel}
        paint={{ fill: surface.backgroundColor, ink }}
        onActivate={close}
      >
        {(color) => (
          <Text style={{ color, fontSize: tokens['ki-typography-size-body'] }}>{closeLabel}</Text>
        )}
      </CompositeAction>
    </View>
  );
  const panelView = (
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
        bottom: sheet ? viewportBounds.height - usable.height : undefined,
        width: sheet ? (fillSheet ? fullUsableExtent : maxWidth) : preferredWidth,
        start: effective?.start,
        top: effective?.y,
        maxWidth,
        minWidth: Math.min(
          typeof surface.minWidth === 'number' ? surface.minWidth : zero,
          maxWidth,
        ),
        maxHeight,
        height,
      }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(_width, measuredHeight) => {
          setContentHeight(measuredHeight);
        }}
        style={{ flexGrow: zero, flexShrink: 1 }}
      >
        {children(entry, close, closing)}
      </ScrollView>
      {closeAction}
    </Animated.View>
  );
  return (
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
  );
}

/** Intersect the measured safe viewport with the keyboard's top in window coordinates. */
function useKeyboardViewport(bounds: Frame): Frame {
  const [keyboardTop, setKeyboardTop] = useState(() => Keyboard.metrics()?.screenY);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => {
      setKeyboardTop(endCoordinates.screenY);
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardTop(undefined);
    });
    // UIKit leaves the modal window at its original size while the keyboard moves.
    const moved =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardWillChangeFrame', ({ endCoordinates }) => {
            setKeyboardTop(endCoordinates.height > 0 ? endCoordinates.screenY : undefined);
          })
        : undefined;
    return () => {
      shown.remove();
      hidden.remove();
      moved?.remove();
    };
  }, []);
  return keyboardTop === undefined
    ? bounds
    : { ...bounds, height: Math.max(0, Math.min(bounds.height, keyboardTop - bounds.y)) };
}
