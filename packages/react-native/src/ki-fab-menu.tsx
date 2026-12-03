import '#kimen-glyph/plus';
import '#kimen-glyph/x';
import { FAB_MENU_MAX_ACTIONS, FAB_MENU_MIN_ACTIONS } from '#kimen-shared/ki-fab-menu-actions';
import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';

import { CompositeSheet } from './composite-sheet.js';
import { FabControl, FabPosition } from './fab-control.js';
import { FabMenuSelection } from './fab-menu-selection.js';
import type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';
import { resolveKiFabMenuProps } from './generated/ki-fab-menu.js';
import { KiFabMenuItem } from './ki-fab-menu-item.js';
import type { Frame } from './overlay-anchor.js';
import { useMeasuredFrame } from './overlay-anchor.js';
import { useOverlayValue } from './overlay-value.js';
import { useComponentTheme } from './theme-context.js';

export type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';

function visibleTriggerFrame(
  trigger: Frame | undefined,
  viewport: Frame,
  direction: 'ltr' | 'rtl',
  offset: number,
  bottomLimit: number,
  fallbackSize: number,
): Frame {
  const right = viewport.x + viewport.width;
  const bottom = Math.min(viewport.y + viewport.height, bottomLimit);
  if (
    trigger &&
    trigger.x >= viewport.x &&
    trigger.y >= viewport.y &&
    trigger.x + trigger.width <= right &&
    trigger.y + trigger.height <= bottom
  ) {
    return trigger;
  }

  const width = Math.min(trigger?.width ?? fallbackSize, viewport.width);
  const height = Math.min(trigger?.height ?? fallbackSize, viewport.height);
  const margin = Math.min(offset, viewport.width - width);
  return {
    x: direction === 'rtl' ? viewport.x + margin : right - width - margin,
    y: Math.max(viewport.y, bottom - height - offset),
    width,
    height,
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
  const { direction, tokens } = useComponentTheme('ki-fab-menu', 'ki-fab');
  const [visible, setOpen] = useOverlayValue(requested, provided.open);
  const [selection, setSelection] = useState<KiFabMenuSelectDetail>();
  const actions = Children.toArray(children)
    .filter((node) => isValidElement(node) && node.type === KiFabMenuItem)
    .slice(0, FAB_MENU_MAX_ACTIONS);
  const available = actions.length >= FAB_MENU_MIN_ACTIONS;
  const open = visible && available;
  const inset = bottomInset ?? tokens['ki-layout-spacing-zero'];
  const trigger = useMeasuredFrame(available, inset);
  const measureTrigger = trigger.measure;
  const triggerGap = tokens['ki-fab-menu-trigger-gap'];
  const fallbackSize = Math.max(
    tokens['ki-fab-size'],
    tokens['ki-fab-coarse-min-size'],
    tokens['ki-layout-touch-target'],
  );
  const wasOpen = useRef(open);

  useLayoutEffect(() => {
    if (!available && visible) setOpen(false);
  }, [available, setOpen, visible]);

  useLayoutEffect(() => {
    // Programmatic opening can follow a scroll that moved the opener without laying it out again.
    if (requested && !wasOpen.current) measureTrigger();
  }, [measureTrigger, requested]);

  useLayoutEffect(() => {
    const previous = wasOpen.current;
    wasOpen.current = open;
    if (open && !previous) onKiOpen?.();
    if (selection) {
      setSelection(undefined);
      onKiSelect?.(selection);
    }
  }, [open, onKiOpen, onKiSelect, selection]);

  return (
    <CompositeSheet
      open={open}
      setOpen={setOpen}
      role="menu"
      label={label}
      closeLabel={closeLabel}
      ink={tokens['ki-text-high-em']}
      openerRef={trigger.ref}
      stackAnchor={{
        resolveFrame: (viewport, windowHeight) =>
          visibleTriggerFrame(
            trigger.frame,
            viewport,
            direction,
            tokens['ki-fab-offset'],
            windowHeight - inset,
            fallbackSize,
          ),
        gap: triggerGap,
        renderOpener: (present) =>
          available && (
            <FabPosition position={position} bottomInset={bottomInset} onLayout={measureTrigger}>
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
                  onLayout={measureTrigger}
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
                    measureTrigger();
                    setOpen(true);
                  }}
                />
              </View>
            </FabPosition>
          ),
        renderDismiss: (entry, close, bounds, viewport, opacity) => (
          <Animated.View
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
      scrimColor={tokens['ki-fab-menu-scrim-bg']}
      lightDismiss={scrim}
      onClosed={onKiClose}
      surface={{
        alignSelf: 'flex-end',
        padding: tokens['ki-layout-spacing-md'],
        maxWidth: tokens['ki-anchored-surface-max-width'],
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
            {actions}
          </FabMenuSelection.Provider>
        </View>
      )}
    </CompositeSheet>
  );
}
