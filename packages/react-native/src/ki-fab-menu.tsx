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

import { CompositeSheet } from './composite-sheet.js';
import { FabControl, FabPosition } from './fab-control.js';
import { FabMenuFirstActionLayout, FabMenuSelection } from './fab-menu-selection.js';
import type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';
import { resolveKiFabMenuProps } from './generated/ki-fab-menu.js';
import { KiFabMenuItem } from './ki-fab-menu-item.js';
import type { Frame } from './overlay-anchor.js';
import { useMeasuredFrame } from './overlay-anchor.js';
import { useOverlayValue } from './overlay-value.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';

function useFabOpener(
  available: boolean,
  opening: number,
  inset: number,
  { width, height, fontScale }: ReturnType<typeof useWindowDimensions>,
) {
  const [layoutVersion, onLayout] = useReducer((version: number) => version + 1, 0);
  const request = JSON.stringify([opening, inset, width, height, fontScale, layoutVersion]);
  const [activeRequest, setActiveRequest] = useState(request);
  const { ref, frame } = useMeasuredFrame(available && activeRequest === request);
  // Deactivate the generic measurement for a commit to clear its frame and pending callback.
  useLayoutEffect(() => {
    setActiveRequest(request);
  }, [request]);
  return { ref, frame, onLayout };
}

function useCurrentFabViewport({ width, height }: ReturnType<typeof useWindowDimensions>) {
  const [resize, setResize] = useState({ width, height, generation: 0 });
  if (resize.width !== width || resize.height !== height) {
    setResize({ width, height, generation: resize.generation + 1 });
  }
  const [measuringGeneration, setMeasuringGeneration] = useState(resize.generation);
  useLayoutEffect(() => {
    // Let the shared measurement clear its frame and cancel its callback before measuring again.
    setMeasuringGeneration(resize.generation);
  }, [resize.generation]);
  return measuringGeneration === resize.generation;
}

function resolveFabStack(
  trigger: Frame | undefined,
  viewport: Frame,
  {
    direction,
    offset,
    bottomLimit,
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
    bottomLimit: number;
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
  const bottom = Math.min(viewport.y + viewport.height, bottomLimit);
  const usableHeight = bottom - viewport.y;
  if (usableHeight <= 0) return undefined;
  const required = itemHeight + gap;
  let openerWidth: number | undefined;
  let openerPadding: number | undefined;
  if (
    !stayAtFallback &&
    trigger &&
    trigger.x >= viewport.x &&
    trigger.y >= viewport.y &&
    trigger.x + trigger.width <= right &&
    trigger.y + trigger.height <= bottom
  ) {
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
  const height = Math.min(fallbackSize, usableHeight);
  const inlineMargin = Math.min(offset, viewport.width - width);
  // Give the stack priority over the bottom margin when vertical space is short.
  const bottomMargin = stayAtFallback
    ? 0
    : Math.min(offset, Math.max(0, usableHeight - height - required));
  const spaceAbove = usableHeight - height - bottomMargin;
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
  const [laidOutOpening, setLaidOutOpening] = useState(0);
  const [revealedOpening, setRevealedOpening] = useState(0);
  const [presented, setPresented] = useState(false);
  const fallbackLaidOut = laidOutOpening === opening;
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
  const inset = bottomInset ?? tokens['ki-layout-spacing-zero'];
  const window = useWindowDimensions();
  const trigger = useFabOpener(available, opening, inset, window);
  const viewportActive = useCurrentFabViewport(window);
  const actionScope = JSON.stringify([opening, actionSet.version]);
  const [actionLayout, setActionLayout] = useState<{
    scope: string;
    size?: { width: number; height: number };
  }>({ scope: actionScope });
  if (actionLayout.scope !== actionScope) setActionLayout({ scope: actionScope });
  const firstAction = actionLayout.scope === actionScope ? actionLayout.size : undefined;
  const triggerGap = tokens['ki-fab-menu-trigger-gap'];
  const fallbackSize = Math.max(
    tokens['ki-fab-size'],
    tokens['ki-fab-coarse-min-size'],
    tokens['ki-layout-touch-target'],
  );
  const itemHeight = firstAction?.height ?? tokens['ki-layout-touch-target'];
  const itemWidth = firstAction?.width ?? tokens['ki-layout-touch-target'];
  const padding = tokens['ki-layout-spacing-md'];
  const panelMaxWidth = tokens['ki-anchored-surface-max-width'];
  const wasOpen = useRef(open);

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

  const sheet = (
    <CompositeSheet
      open={open}
      setOpen={setOpen}
      role="menu"
      label={label}
      closeLabel={closeLabel}
      ink={tokens['ki-text-high-em']}
      openerRef={trigger.ref}
      stackAnchor={{
        viewportActive,
        scope: JSON.stringify([actionScope, inset]),
        entryReady: presented && fallbackLaidOut && (reducedMotion || revealedOpening === opening),
        itemHeight,
        itemWidth,
        padding,
        observeEntry,
        onPresentationChange: setPresented,
        resolvePlacement: (viewport, windowHeight, canAnchor, stayAtFallback) =>
          resolveFabStack(trigger.frame, viewport, {
            direction,
            offset: tokens['ki-fab-offset'],
            bottomLimit: windowHeight - inset,
            fallbackSize,
            gap: triggerGap,
            itemHeight,
            action: firstAction,
            itemMinimum: tokens['ki-layout-touch-target'],
            panelMaxWidth,
            padding,
            canAnchor,
            stayAtFallback,
          }),
        renderOpener: (present) =>
          available && (
            <FabPosition position={position} bottomInset={bottomInset} onLayout={trigger.onLayout}>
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
                  onLayout={trigger.onLayout}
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
        renderDismiss: (entry, close, bounds, viewport, opacity) => (
          <Animated.View
            key={opening}
            onLayout={
              fallbackLaidOut
                ? undefined
                : () => {
                    setLaidOutOpening((previous) => Math.max(previous, opening));
                  }
            }
            style={{
              position: 'absolute',
              start:
                direction === 'rtl'
                  ? viewport.x + viewport.width - bounds.x - bounds.width
                  : bounds.x - viewport.x,
              top: bounds.y - viewport.y,
              width: bounds.width,
              height: bounds.height,
              opacity,
            }}
          >
            <FabControl
              controlRef={entry}
              label={closeLabel}
              iconName="x"
              size="md"
              variant="primary"
              expanded
              bounds={bounds}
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
