import '#kimen-glyph/plus';
import '#kimen-glyph/x';
import { FAB_MENU_MAX_ACTIONS, FAB_MENU_MIN_ACTIONS } from '#kimen-shared/ki-fab-menu-actions';
import {
  Children,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { ReactElement } from 'react';
import { Animated, PixelRatio, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { CompositeSheet } from './composite-sheet.js';
import { FabControl, FabPosition } from './fab-control.js';
import { FabMenuFirstActionLayout, FabMenuSelection } from './fab-menu-selection.js';
import type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';
import { resolveKiFabMenuProps } from './generated/ki-fab-menu.js';
import { KiFabMenuItem } from './ki-fab-menu-item.js';
import type { Frame } from './overlay-anchor.js';
import { anchorPosition, useMeasuredFrame } from './overlay-anchor.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { useOverlayValue } from './overlay-value.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';

function useFabFrame(active: boolean, request: string) {
  const [activeRequest, setActiveRequest] = useState(request);
  const measured = useMeasuredFrame(active && activeRequest === request);
  // Clear the last frame and cancel its callback before measuring for the new request key.
  useLayoutEffect(() => {
    setActiveRequest(request);
  }, [request]);
  return measured;
}

function contains(bounds: Frame, frame: Frame) {
  return (
    frame.x >= bounds.x &&
    frame.y >= bounds.y &&
    frame.x + frame.width <= bounds.x + bounds.width &&
    frame.y + frame.height <= bounds.y + bounds.height
  );
}

function matchesSize(frame: Frame, width: number, height: number) {
  return Math.abs(frame.width - width) <= 1 && Math.abs(frame.height - height) <= 1;
}

function useFabViewport(open: boolean, opening: number, width: number, height: number) {
  const key = JSON.stringify([opening, width, height]);
  const [layout, setLayout] = useState<Frame>();
  const [sample, setSample] = useState<{ key: string; frame?: Frame }>({ key });
  if (sample.key !== key) setSample({ key });
  const targets = useRef<{ child: OverlayFocusTarget; root: OverlayOpenerRef } | null>(null);
  const sequence = useRef(0);
  const measure = useCallback(() => {
    const child = targets.current?.child;
    const root = targets.current?.root.current;
    if (!open || !child || !root) return;

    const request = ++sequence.current;
    root.measureInWindow((x, y, measuredWidth, measuredHeight) => {
      const outer = { x, y, width: measuredWidth, height: measuredHeight };
      if (
        request !== sequence.current ||
        !matchesSize(outer, width, height) ||
        !contains({ x: 0, y: 0, width, height }, outer)
      )
        return;
      child.measureInWindow((x, y, width, height) => {
        const frame = { x, y, width, height };
        if (request !== sequence.current || width <= 0 || height <= 0 || !contains(outer, frame))
          return;
        setSample((previous) =>
          previous.key !== key ||
          (previous.frame?.x === frame.x &&
            previous.frame.y === frame.y &&
            previous.frame.width === frame.width &&
            previous.frame.height === frame.height)
            ? previous
            : { key, frame },
        );
      });
    });
  }, [open, key, width, height]);
  useLayoutEffect(() => {
    if (!open) setLayout(undefined);
    measure();
    return () => {
      sequence.current += 1;
    };
  }, [measure, open]);

  return {
    attach: (child: OverlayFocusTarget | null, root: OverlayOpenerRef) => {
      targets.current = child && { child, root };
    },
    onLayout: (event: LayoutChangeEvent) => {
      if (!open) return;
      // Child layout already uses modal coordinates and can lead a window resize.
      setLayout(event.nativeEvent.layout);
      setSample({ key });
      measure();
    },
    layout,
    frame: sample.key === key ? sample.frame : undefined,
  };
}

function clampStart(start: number, size: number, extent: number) {
  return Math.max(0, Math.min(start, extent - size));
}

function resolveFabStack(
  trigger: Frame | undefined,
  viewport: Frame,
  {
    direction,
    offset,
    fallbackSize,
    gap,
    itemHeight,
    action,
    itemMinimum,
    panelMaxWidth,
    padding,
    canAnchor,
    stayAtFallback,
  }: {
    direction: 'ltr' | 'rtl';
    offset: number;
    fallbackSize: number;
    gap: number;
    itemHeight: number;
    action?: { width: number; height: number } | undefined;
    itemMinimum: number;
    panelMaxWidth: number;
    padding: number;
    canAnchor: boolean;
    stayAtFallback: boolean;
  },
) {
  const right = viewport.x + viewport.width;
  const bottom = viewport.y + viewport.height;
  const required = itemHeight + gap;
  let openerWidth: number | undefined;
  let openerPadding: number | undefined;
  if (!stayAtFallback && trigger && contains(viewport, trigger)) {
    const above = trigger.y - viewport.y;
    const below = bottom - trigger.y - trigger.height;
    const room = Math.max(above, below);
    if (room >= itemMinimum + gap) {
      const width = Math.min(panelMaxWidth, viewport.width);
      const inline = Math.min(padding, Math.max(0, (width - itemMinimum) / 2));
      const measuredAtOpener =
        action && Math.abs(action.width - (width - 2 * inline)) < 1 / PixelRatio.get();
      if (measuredAtOpener && room >= action.height + gap && canAnchor) {
        return {
          trigger,
          above: above > below,
          room: room - gap,
          gap,
          openerWidth: width,
          openerPadding: inline,
        };
      }
      if (!canAnchor) {
        // Lay out the real action at the opener's width before the first visible frame.
        openerWidth = width;
        openerPadding = inline;
      }
    }
  }

  const width = Math.min(fallbackSize, viewport.width);
  const height = Math.min(fallbackSize, viewport.height);
  const inlineMargin = Math.min(offset, viewport.width - width);
  // Give the stack priority over the bottom margin when vertical space is short.
  const bottomMargin = stayAtFallback
    ? 0
    : Math.min(offset, Math.max(0, viewport.height - height - required));
  const spaceAbove = viewport.height - height - bottomMargin;
  const fallbackGap = Math.min(gap, Math.max(0, spaceAbove - itemHeight));
  return {
    trigger: {
      x: direction === 'rtl' ? viewport.x + inlineMargin : right - width - inlineMargin,
      y: bottom - height - bottomMargin,
      width,
      height,
    },
    above: true,
    fallback: true,
    openerWidth,
    openerPadding,
    room: spaceAbove - fallbackGap,
    gap: fallbackGap,
  };
}

export function KiFabMenu(props: KiFabMenuProps) {
  const {
    bottomInset,
    children,
    closeLabel,
    iconName,
    label,
    onKiClose,
    onKiOpen,
    onKiSelect,
    open: requested,
    position,
    provided,
    scrim,
    variant,
  } = resolveKiFabMenuProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-fab-menu', 'ki-fab');
  const theme = useThemeContext();
  const scrimColor = tokens['ki-fab-menu-scrim-bg'];
  const modalTheme = useMemo(
    () => ({
      ...theme,
      value: {
        ...theme.value,
        tokens: { ...theme.value.tokens, 'ki-overlay-med-em': scrimColor },
      },
    }),
    [theme, scrimColor],
  );
  const [visible, setOpen] = useOverlayValue(requested, provided.open);
  const [selection, setSelection] = useState<KiFabMenuSelectDetail>();
  const { actions, identities } = useMemo(() => {
    const authored: ReactElement[] = [];
    const actions =
      Children.map(children, (node) => {
        if (
          !isValidElement(node) ||
          node.type !== KiFabMenuItem ||
          authored.length >= FAB_MENU_MAX_ACTIONS
        ) {
          return null;
        }
        authored.push(node);
        return node;
      }) ?? [];
    // Keep authored element identity for unkeyed actions and React's scoped key for keyed ones.
    const identities = authored.map((node, index) =>
      node.key === null ? node : (actions[index]?.key ?? node),
    );
    return { actions, identities };
  }, [children]);
  const [actionSet, setActionSet] = useState({ identities, version: 0 });
  if (
    identities.length !== actionSet.identities.length ||
    identities.some((identity, index) => identity !== actionSet.identities[index])
  ) {
    setActionSet({ identities, version: actionSet.version + 1 });
  }
  const available = actions.length >= FAB_MENU_MIN_ACTIONS;
  const open = visible && available;
  const [presentation, setPresentation] = useState({ open, opening: 1 });
  if (presentation.open !== open) {
    setPresentation({ open, opening: presentation.opening + Number(open) });
  }
  const { opening } = presentation;
  const [revealedOpening, setRevealedOpening] = useState(0);
  const [presented, setPresented] = useState(false);
  const observeEntry = useCallback(
    (opacity: Animated.Value) => {
      const listener = opacity.addListener(({ value }) => {
        if (value <= 0) return;
        opacity.removeListener(listener);
        setRevealedOpening((previous) => Math.max(previous, opening));
      });
      return () => {
        opacity.removeListener(listener);
      };
    },
    [opening],
  );
  const { width, height, fontScale } = useWindowDimensions();
  const viewport = useFabViewport(open || presented, opening, width, height);
  const measuredArea = viewport.frame;
  const modalBounds = viewport.layout ?? measuredArea ?? { x: 0, y: 0, width, height };
  const inset = Math.max(0, bottomInset ?? 0);
  // Window measurements supply an origin for the opener. The child layout determines the size.
  const measuredOrigin =
    measuredArea && matchesSize(measuredArea, modalBounds.width, modalBounds.height)
      ? measuredArea
      : undefined;
  const usable = {
    x: measuredOrigin?.x ?? modalBounds.x,
    y: measuredOrigin?.y ?? modalBounds.y,
    width: modalBounds.width,
    height: inset
      ? Math.max(0, Math.min(modalBounds.height, height - inset - modalBounds.y))
      : modalBounds.height,
  };
  const [layoutVersion, onOpenerLayout] = useReducer((version: number) => version + 1, 0);
  const trigger = useFabFrame(
    available,
    JSON.stringify([opening, width, height, inset, fontScale, layoutVersion]),
  );
  const actionScope = JSON.stringify([opening, actionSet.version]);
  const [actionLayout, setActionLayout] = useState<{
    scope: string;
    size?: { width: number; height: number };
  }>({ scope: actionScope });
  if (actionLayout.scope !== actionScope) setActionLayout({ scope: actionScope });
  const firstAction = actionLayout.scope === actionScope ? actionLayout.size : undefined;
  const triggerGap = tokens['ki-fab-menu-trigger-gap'];
  const touchTarget = tokens['ki-layout-touch-target'];
  const fallbackSize = Math.max(
    tokens['ki-fab-size'],
    tokens['ki-fab-coarse-min-size'],
    touchTarget,
  );
  const itemHeight =
    firstAction?.height ??
    Math.max(touchTarget, theme.value.tokens['ki-fab-menu-item-height'] ?? touchTarget);
  const itemWidth = firstAction?.width ?? touchTarget;
  const padding = tokens['ki-layout-spacing-md'];
  const panelMaxWidth = tokens['ki-anchored-surface-max-width'];
  const scope = JSON.stringify([
    actionScope,
    width,
    height,
    inset,
    modalBounds.x,
    modalBounds.y,
    modalBounds.width,
    modalBounds.height,
  ]);
  const [decision, setDecision] = useState<{
    scope: string;
    opening: number;
    placement: 'pending-frame' | 'choose' | 'opener' | 'fallback';
    shown: boolean;
  }>({ scope, opening, placement: 'pending-frame', shown: false });
  if (decision.scope !== scope) {
    setDecision({
      scope,
      opening,
      placement: 'pending-frame',
      shown: decision.opening === opening && decision.shown,
    });
  }
  useLayoutEffect(() => {
    if (
      !open ||
      !presented ||
      (!reducedMotion && revealedOpening !== opening) ||
      decision.placement !== 'pending-frame'
    )
      return;
    const frame = requestAnimationFrame(() => {
      setDecision((current) =>
        current === decision ? { ...decision, placement: 'choose' } : current,
      );
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [decision, open, opening, presented, reducedMotion, revealedOpening]);
  const stack = resolveFabStack(measuredOrigin && trigger.frame, usable, {
    direction,
    offset: tokens['ki-fab-offset'],
    fallbackSize,
    gap: triggerGap,
    itemHeight,
    action: firstAction,
    itemMinimum: touchTarget,
    panelMaxWidth,
    padding,
    canAnchor: decision.placement !== 'pending-frame',
    stayAtFallback: decision.placement === 'fallback',
  });
  if (decision.placement === 'choose' || (decision.placement === 'opener' && stack.fallback)) {
    setDecision({ ...decision, placement: stack.fallback ? 'fallback' : 'opener', shown: true });
  }
  const panelWidth =
    stack.openerWidth ?? Math.min(Math.max(panelMaxWidth, itemWidth), usable.width);
  const { start, y: panelTop } = anchorPosition(
    stack.trigger,
    { width: panelWidth, height: stack.room },
    usable,
    stack.above ? 'top-end' : 'bottom-end',
    direction,
    stack.gap,
  );
  const offset =
    direction === 'rtl'
      ? usable.x + usable.width - stack.trigger.x - stack.trigger.width
      : stack.trigger.x - usable.x;
  const closeStart = clampStart(offset, stack.trigger.width, usable.width);
  const closeTop = clampStart(stack.trigger.y - usable.y, stack.trigger.height, usable.height);
  const paddingHorizontal =
    stack.openerPadding ??
    Math.min(padding, stack.room < itemHeight ? 0 : Math.max(0, (panelWidth - itemWidth) / 2));
  const paddingVertical = Math.min(padding, Math.max(0, (stack.room - itemHeight) / 2));
  const wasOpen = useRef(open);
  const closeRef = useRef<OverlayFocusTarget>(null);
  const focusedOpening = useRef(0);

  useLayoutEffect(() => {
    if (!available && visible) setOpen(false);
  }, [available, setOpen, visible]);

  useLayoutEffect(() => {
    const previous = wasOpen.current;
    wasOpen.current = open;
    if (open && !previous) onKiOpen?.();
    if (selection) {
      setSelection(undefined);
      onKiSelect?.(selection);
    }
  }, [open, onKiOpen, onKiSelect, selection]);

  useLayoutEffect(() => {
    // A logical opening can reuse the native modal while its exit animation is running.
    if (!open || !presented || focusedOpening.current === opening) return;
    focusedOpening.current = opening;
    focusOverlayTarget(closeRef.current);
  }, [open, opening, presented]);

  const sheet = (
    <CompositeSheet
      open={open}
      setOpen={setOpen}
      role="menu"
      label={label}
      closeLabel={closeLabel}
      ink={tokens['ki-text-high-em']}
      openerRef={trigger.ref}
      stack={{
        viewport,
        panel: {
          position: 'absolute',
          start,
          top: panelTop,
          width: panelWidth,
          height: stack.room,
          maxHeight: stack.room,
          maxWidth: panelWidth,
          justifyContent: stack.above ? 'flex-end' : 'flex-start',
        },
        padding: { paddingHorizontal, paddingVertical },
        hidden: decision.opening !== opening || !decision.shown,
        observeEntry,
        onPresentationChange: setPresented,
        renderOpener: (present) =>
          available && (
            <FabPosition position={position} bottomInset={bottomInset} onLayout={onOpenerLayout}>
              <View
                pointerEvents={present ? 'none' : undefined}
                importantForAccessibility={present ? 'no-hide-descendants' : undefined}
                accessibilityElementsHidden={present}
                style={{
                  alignSelf: 'flex-start',
                  opacity: present ? tokens['ki-layout-spacing-zero'] : undefined,
                }}
              >
                <FabControl
                  controlRef={trigger.ref}
                  onLayout={onOpenerLayout}
                  label={label}
                  iconName={iconName}
                  size="md"
                  variant={variant}
                  paintOverride={
                    variant === 'secondary'
                      ? {
                          fill: tokens['ki-fab-menu-trigger-bg'],
                          ink: tokens['ki-fab-menu-trigger-fg'],
                          pressedFill: tokens['ki-fab-menu-trigger-active-bg'],
                          pressedOverlay: tokens['ki-fab-menu-trigger-active-overlay'],
                        }
                      : undefined
                  }
                  expanded={false}
                  disabled={present}
                  onActivate={() => {
                    setOpen(true);
                  }}
                />
              </View>
            </FabPosition>
          ),
        renderDismiss: (close, opacity) => (
          <Animated.View
            key={opening}
            style={{
              position: 'absolute',
              start: closeStart,
              top: closeTop,
              width: stack.trigger.width,
              height: stack.trigger.height,
              opacity,
            }}
          >
            <FabControl
              controlRef={closeRef}
              label={closeLabel}
              iconName="x"
              size="md"
              variant="primary"
              expanded
              bounds={stack.trigger}
              onActivate={close}
            />
          </Animated.View>
        ),
      }}
      scrim={scrim}
      lightDismiss={scrim}
      onClosed={onKiClose}
      surface={{
        alignSelf: 'flex-end',
        maxWidth: panelMaxWidth,
        backgroundColor: tokens['ki-surface-s0'],
        borderRadius: tokens['ki-corner-anchored-panel'],
      }}
    >
      {(_entry, close) => (
        <View style={{ gap: tokens['ki-fab-menu-gap'] }}>
          <FabMenuSelection.Provider
            value={(detail) => {
              close();
              setSelection(detail);
            }}
          >
            <FabMenuFirstActionLayout.Provider
              key={actionScope}
              value={({
                nativeEvent: {
                  layout: { width, height },
                },
              }) => {
                if (
                  !open ||
                  !Number.isFinite(width) ||
                  !Number.isFinite(height) ||
                  width <= 0 ||
                  height <= 0
                )
                  return;
                setActionLayout((previous) =>
                  previous.scope !== actionScope ||
                  (previous.size?.width === width && previous.size.height === height)
                    ? previous
                    : { scope: actionScope, size: { width, height } },
                );
              }}
            >
              {actions[0]}
            </FabMenuFirstActionLayout.Provider>
            {actions.slice(1)}
          </FabMenuSelection.Provider>
        </View>
      )}
    </CompositeSheet>
  );
  return <Theme.Provider value={modalTheme}>{sheet}</Theme.Provider>;
}
