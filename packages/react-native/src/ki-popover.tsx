import { normalizePopoverPlacement } from '#kimen-shared/ki-popover-placement';
import { isValidElement, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, ScrollView, Text, View } from 'react-native';

import type { KiPopoverProps } from './generated/ki-popover.js';
import { resolveKiPopoverProps } from './generated/ki-popover.js';
import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import { OverlayArrow } from './overlay-arrow.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { useComponentTheme } from './theme-context.js';

export type { KiPopoverProps } from './generated/ki-popover.js';

export function KiPopover(props: KiPopoverProps) {
  const {
    appearance,
    arrow,
    closeLabel,
    children,
    for: trigger,
    initialFocus,
    kind,
    label,
    onKiClose,
    onKiOpen,
    open: requested,
    placement,
  } = resolveKiPopoverProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-popover');
  const [visible, setVisible] = useState(requested);
  const [previous, setPrevious] = useState(requested);
  if (previous !== requested) {
    setPrevious(requested);
    setVisible(requested);
  }
  const open = visible && isValidElement(trigger);
  const emitted = useRef(false);
  const message =
    kind === 'toggletip' && appearance !== 'rich' && typeof children === 'string'
      ? children
      : undefined;

  useEffect(() => {
    if (emitted.current === open) return;
    emitted.current = open;
    if (open) onKiOpen?.();
    else onKiClose?.();
  }, [onKiClose, onKiOpen, open]);

  useEffect(() => {
    if (open && message) AccessibilityInfo.announceForAccessibility(message);
  }, [open, message]);

  const { opacity, present } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const opener = useRef<OverlayFocusTarget>(null);
  const anchor = useMeasuredFrame(present);
  const viewport = useMeasuredFrame(present);
  const { panel, onLayout } = usePanelLayout();
  const gap = tokens['ki-popover-gap'];
  const arrowSize = tokens['ki-popover-arrow-size'];
  const position =
    anchor.frame && viewport.frame && panel
      ? anchorPosition(
          anchor.frame,
          panel,
          viewport.frame,
          normalizePopoverPlacement(placement),
          direction,
          gap + (arrow ? arrowSize : 0),
        )
      : undefined;
  const close = () => {
    setVisible(false);
  };

  return (
    <>
      <OverlayTrigger
        anchorRef={anchor.ref}
        triggerRef={opener}
        onLayout={anchor.measure}
        expanded={open}
        onActivate={() => {
          setVisible((value) => !value);
        }}
      >
        {trigger}
      </OverlayTrigger>
      <OverlayModal
        present={present}
        scrim={false}
        onScrim={close}
        onEscape={close}
        label={label}
        initialFocus={initialFocus}
        moveFocus={kind !== 'toggletip' || appearance === 'rich'}
        restoreFocus={() => {
          focusOverlayTarget(opener.current);
        }}
      >
        {(entry, surface) => (
          <View
            ref={viewport.ref}
            onLayout={viewport.measure}
            collapsable={false}
            pointerEvents="box-none"
            style={{ flex: 1 }}
          >
            <Animated.View
              ref={surface}
              collapsable={false}
              onLayout={onLayout}
              style={{
                position: 'absolute',
                direction,
                start: position?.start,
                top: position?.y,
                opacity: position ? opacity : tokens['ki-layout-spacing-zero'],
                maxWidth: Math.min(
                  viewport.frame?.width ?? tokens['ki-popover-max-width'],
                  tokens['ki-popover-max-width'],
                ),
                maxHeight: viewport.frame?.height,
                backgroundColor: tokens['ki-popover-bg'],
                borderColor: tokens['ki-popover-border'],
                borderWidth: tokens['ki-popover-border-width'],
                borderRadius: tokens['ki-popover-radius'],
                boxShadow: [...tokens['ki-popover-shadow']],
              }}
            >
              {arrow && position && (
                <OverlayArrow
                  color={tokens['ki-popover-bg']}
                  direction={direction}
                  placement={position.effectivePlacement}
                  size={arrowSize}
                  zero={tokens['ki-layout-spacing-zero']}
                />
              )}
              <ScrollView
                contentContainerStyle={{ padding: tokens['ki-popover-padding'] }}
                keyboardShouldPersistTaps="handled"
              >
                <View
                  role={kind === 'toggletip' && appearance !== 'rich' ? 'status' : 'dialog'}
                  ref={entry}
                  focusable={kind !== 'toggletip' || appearance === 'rich'}
                  accessibilityLabel={message ?? label}
                >
                  {message ? (
                    <Text
                      style={{
                        color: tokens['ki-popover-fg'],
                        fontSize: tokens['ki-typography-size-body'],
                      }}
                    >
                      {message}
                    </Text>
                  ) : (
                    <OverlayContent
                      style={{
                        color: tokens['ki-popover-fg'],
                        fontSize: tokens['ki-typography-size-body'],
                      }}
                    >
                      {children}
                    </OverlayContent>
                  )}
                </View>
              </ScrollView>
              {(kind !== 'toggletip' || appearance === 'rich') && (
                <View
                  style={{ alignSelf: 'flex-end', paddingHorizontal: tokens['ki-popover-padding'] }}
                >
                  <OverlayAction
                    label={closeLabel}
                    color={tokens['ki-popover-fg']}
                    onPress={close}
                  />
                </View>
              )}
            </Animated.View>
          </View>
        )}
      </OverlayModal>
    </>
  );
}
