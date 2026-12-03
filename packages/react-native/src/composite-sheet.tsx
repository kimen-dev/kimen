import { isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { Animated, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { OverlayPlacement } from '#kimen-shared/anchored-overlay-position';

import type { Frame } from './overlay-anchor.js';
import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import { CompositeAction } from './composite-action.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { focusOverlayTarget } from './overlay-focus.js';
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
  stackAnchor?: {
    viewportActive: boolean;
    scope: string;
    entryReady: boolean;
    itemHeight: number;
    itemWidth: number;
    padding: number;
    observeEntry: (opacity: Animated.Value) => () => void;
    onPresentationChange: (presented: boolean) => void;
    resolvePlacement: (
      viewport: Frame,
      windowHeight: number,
      canAnchor: boolean,
      stayAtFallback: boolean,
    ) =>
      | {
          trigger: Frame;
          above: boolean;
          room: number;
          gap: number;
          fallback?: boolean;
          openerWidth?: number | undefined;
          openerPadding?: number | undefined;
        }
      | undefined;
    renderOpener: (present: boolean) => ReactNode;
    renderDismiss: (
      entry: Ref<OverlayFocusTarget>,
      close: () => void,
      trigger: Frame,
      viewport: Frame,
      opacity: Animated.Value,
    ) => ReactNode;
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

interface StackDecision {
  scope: string;
  viewport: Frame;
  height: number;
  placement: 'measuring' | 'choose' | 'opener' | 'fallback';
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
  stackAnchor,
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
  const stackEntry = useRef<OverlayFocusTarget>(null);
  const onStackPresentation = stackAnchor?.onPresentationChange;
  useLayoutEffect(() => {
    if (!present) onStackPresentation?.(false);
  }, [onStackPresentation, present]);
  const anchor = useMeasuredFrame(external && present);
  const measureTrigger = anchor.measure;
  useLayoutEffect(() => {
    measureTrigger();
  }, [measureTrigger, trigger]);
  const anchored = external || stackAnchor !== undefined;
  const zero = tokens['ki-layout-spacing-zero'];
  const viewport = useMeasuredFrame(present && (stackAnchor?.viewportActive ?? true));
  const [placementDecision, setPlacementDecision] = useState<StackDecision>();
  const stackViewport = viewport.frame ?? placementDecision?.viewport;
  const usable = stackViewport ?? { x: zero, y: zero, width, height };
  const scope = stackAnchor?.scope;
  const decision =
    viewport.frame &&
    placementDecision?.viewport === viewport.frame &&
    placementDecision.scope === scope &&
    placementDecision.height === height
      ? placementDecision
      : undefined;
  // Invalidate the panel for one commit when the viewport or stack scope resets.
  const { panel, onLayout } = usePanelLayout(present && !!(external || decision));
  const reset =
    scope !== undefined && viewport.frame && !decision
      ? { scope, viewport: viewport.frame, height, placement: 'measuring' as const }
      : undefined;
  const entryReady = stackAnchor?.entryReady;
  useLayoutEffect(() => {
    if (reset) {
      setPlacementDecision(reset);
      return;
    }
    if (!open || !entryReady || decision?.placement !== 'measuring') return;
    // Choose with the measurements available for the first visible frame of this scope.
    const frame = requestAnimationFrame(() => {
      setPlacementDecision((current) =>
        current === decision ? { ...decision, placement: 'choose' } : current,
      );
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [decision, entryReady, open, reset]);
  const placementReady = !!decision && decision.placement !== 'measuring';
  const stack =
    stackAnchor &&
    stackViewport &&
    stackAnchor.resolvePlacement(
      stackViewport,
      viewport.frame ? height : (placementDecision?.height ?? height),
      placementReady,
      decision?.placement === 'fallback',
    );
  if (stack && decision) {
    if (decision.placement === 'choose' || (decision.placement === 'opener' && stack.fallback)) {
      setPlacementDecision({
        ...decision,
        placement: stack.fallback ? 'fallback' : 'opener',
      });
    }
  }
  const dismissFrame = stack?.trigger;
  const frame = dismissFrame ?? anchor.frame;
  const gap = stack?.gap ?? tokens['ki-anchored-surface-gap'];
  const maxWidth = Math.min(
    stack?.fallback && stackAnchor
      ? Math.max(surface.maxWidth, stackAnchor.itemWidth)
      : surface.maxWidth,
    usable.width,
  );
  const maxHeight = Math.min(
    surface.maxHeight ?? usable.height,
    stackAnchor ? (stack?.room ?? zero) : usable.height,
  );
  const stackPadding = stackAnchor && {
    paddingHorizontal:
      stack?.openerPadding ??
      (stack?.fallback
        ? Math.min(
            stackAnchor.padding,
            maxHeight < stackAnchor.itemHeight
              ? zero
              : Math.max(zero, (maxWidth - stackAnchor.itemWidth) / 2),
          )
        : stackAnchor.padding),
    paddingVertical: Math.min(
      stackAnchor.padding,
      Math.max(zero, (maxHeight - stackAnchor.itemHeight) / 2),
    ),
  };
  const stackWidth = stack?.openerWidth;
  const positionedWidth = stackWidth ?? (panel && Math.min(panel.width, maxWidth));
  const effective =
    frame && positionedWidth !== undefined
      ? anchorPosition(
          frame,
          { width: positionedWidth, height: Math.min(panel?.height ?? maxHeight, maxHeight) },
          usable,
          stack ? (stack.above ? 'top-end' : 'bottom-end') : placement,
          direction,
          gap,
        )
      : undefined;
  const sheet = !anchored;
  const closing = useOverlayClosing(open);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  const name = label ?? (external ? trigger.props.accessibilityLabel : undefined);

  return (
    <>
      {open && !reducedMotion && stackAnchor && (
        <StackEntryObserver opacity={opacity} observe={stackAnchor.observeEntry} />
      )}
      {stackAnchor?.renderOpener(present)}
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
        focusReady={open && (!stackAnchor || !!dismissFrame)}
        openerRef={openerRef ?? ownRef}
        label={name}
        initialFocus={
          onStackPresentation
            ? () => {
                focusOverlayTarget(stackEntry.current);
                onStackPresentation(true);
              }
            : initialFocus
        }
        scrim={scrim}
        onScrim={lightDismiss ? close : undefined}
        onEscape={close}
        onClosed={onClosed}
      >
        {(entry, panelRef) => {
          const closeAction = !stackAnchor && (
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
          return (
            <OverlayClosing.Provider value={closing}>
              <View
                ref={viewport.ref}
                onLayout={viewport.measure}
                collapsable={false}
                pointerEvents="box-none"
                style={{
                  flex: 1,
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  // Keep both animated layers attached while the initial placement is measured.
                  opacity: stackAnchor && !placementReady ? zero : undefined,
                }}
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
                      alignSelf: sheet ? 'center' : (surface.alignSelf ?? 'stretch'),
                      position: effective || sheet || stackAnchor ? 'absolute' : undefined,
                      bottom: stack?.above ? usable.height - stack.room : sheet ? zero : undefined,
                      padding: stackAnchor ? undefined : surface.padding,
                      overflow: stackAnchor ? 'hidden' : surface.overflow,
                      width: sheet ? maxWidth : stackWidth,
                      start: effective?.start,
                      top: stackAnchor
                        ? stack && !stack.above
                          ? stack.trigger.y + stack.trigger.height + gap - usable.y
                          : undefined
                        : effective?.y,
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
                      style={
                        stackAnchor ? { flexShrink: 1, maxWidth, maxHeight } : { flexShrink: 1 }
                      }
                      contentContainerStyle={stackPadding}
                    >
                      {children(entry, close, closing)}
                    </ScrollView>
                    {closeAction}
                  </Animated.View>
                )}
                {present &&
                  dismissFrame &&
                  stackAnchor?.renderDismiss(stackEntry, close, dismissFrame, usable, opacity)}
              </View>
            </OverlayClosing.Provider>
          );
        }}
      </OverlayModal>
    </>
  );
}
