import { normalizePopoverPlacement } from '#kimen-shared/ki-popover-placement';
import { isValidElement, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, ScrollView, View, useWindowDimensions } from 'react-native';

import { feedbackText } from './feedback-announcement.js';
import type { KiPopoverProps } from './generated/ki-popover.js';
import { resolveKiPopoverProps } from './generated/ki-popover.js';
import {
  anchorPosition,
  inlineAnchorPosition,
  useMeasuredFrame,
  usePanelLayout,
} from './overlay-anchor.js';
import { OverlayArrow } from './overlay-arrow.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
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
  const rich = appearance === 'rich';
  const plain = kind === 'toggletip' && !rich;
  const { direction, reducedMotion, tokens } = useComponentTheme(
    'ki-popover',
    ...(rich ? (['ki-tooltip'] as const) : []),
  );
  const [visible, setVisible] = useState(requested);
  const [previous, setPrevious] = useState(requested);
  if (previous !== requested) {
    setPrevious(requested);
    setVisible(requested);
  }

  const open = visible && isValidElement(trigger);
  const announcedOpen = useRef(false);
  const message = plain ? feedbackText(children) : undefined;
  const { opacity, present } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  useEffect(() => {
    if (open && !announcedOpen.current) {
      announcedOpen.current = true;
      onKiOpen?.();
    }
    if (!present && announcedOpen.current) {
      announcedOpen.current = false;
      if (plain) onKiClose?.();
    }
  }, [onKiClose, onKiOpen, open, plain, present]);

  useEffect(() => {
    if (open && message) AccessibilityInfo.announceForAccessibility(message);
  }, [open, message]);

  const opener = useRef<OverlayFocusTarget>(null);
  const window = useWindowDimensions();
  const anchor = useMeasuredFrame(present);
  const viewport = useMeasuredFrame(present && !plain);
  const { panel, onLayout } = usePanelLayout(present);
  const gap = tokens['ki-popover-gap'];
  const arrowSize = tokens['ki-popover-arrow-size'];
  const offset = gap + (arrow ? arrowSize : 0);
  const side = normalizePopoverPlacement(placement);
  const position =
    anchor.frame && viewport.frame && panel
      ? anchorPosition(anchor.frame, panel, viewport.frame, side, direction, offset)
      : undefined;
  const inline =
    plain && anchor.frame && panel
      ? inlineAnchorPosition(anchor.frame, panel, window, side, direction, offset)
      : undefined;
  const close = () => {
    setVisible(false);
  };
  const maxWidth = tokens[rich ? 'ki-tooltip-rich-max-width' : 'ki-popover-max-width'];
  const paddingHorizontal = tokens[rich ? 'ki-tooltip-rich-padding-inline' : 'ki-popover-padding'];
  const paddingVertical = tokens[rich ? 'ki-tooltip-rich-padding-block' : 'ki-popover-padding'];
  const zero = tokens['ki-layout-spacing-zero'];
  const paint = {
    backgroundColor: tokens[rich ? 'ki-tooltip-rich-bg' : 'ki-popover-bg'],
    borderColor: tokens[rich ? 'ki-tooltip-rich-border-color' : 'ki-popover-border'],
    borderWidth: tokens[rich ? 'ki-tooltip-rich-border-width' : 'ki-popover-border-width'],
    borderRadius: tokens[rich ? 'ki-tooltip-rich-radius' : 'ki-popover-radius'],
    boxShadow: [...tokens[rich ? 'ki-tooltip-rich-shadow' : 'ki-popover-shadow']],
  };
  const text = {
    color: tokens[rich ? 'ki-tooltip-rich-fg' : 'ki-popover-fg'],
    fontSize: tokens[rich ? 'ki-tooltip-rich-font-size' : 'ki-typography-size-body'],
    fontWeight: rich ? tokens['ki-tooltip-rich-font-weight'] : undefined,
    lineHeight: rich ? tokens['ki-tooltip-rich-line-height'] : undefined,
  };

  const triggerElement = (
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
  );

  if (plain) {
    const reading = Boolean(inline) && open;
    return (
      <View pointerEvents="box-none" style={{ alignSelf: 'flex-start', direction }}>
        {triggerElement}
        {present && (
          <Animated.View
            collapsable={false}
            onLayout={onLayout}
            pointerEvents="none"
            accessible={reading}
            role="status"
            accessibilityLabel={message ?? label}
            accessibilityElementsHidden={!reading}
            importantForAccessibility={reading ? 'auto' : 'no-hide-descendants'}
            focusable={false}
            style={{
              ...paint,
              position: 'absolute',
              direction,
              start: inline?.start,
              top: inline?.y,
              opacity: inline ? opacity : zero,
              maxWidth: Math.min(maxWidth, window.width),
              maxHeight: window.height,
              paddingHorizontal,
              paddingVertical,
            }}
          >
            {arrow && inline && (
              <OverlayArrow
                color={paint.backgroundColor}
                direction={direction}
                placement={inline.effectivePlacement}
                size={arrowSize}
                zero={zero}
              />
            )}
            <OverlayContent style={text}>{children}</OverlayContent>
          </Animated.View>
        )}
      </View>
    );
  }

  return (
    <>
      {triggerElement}
      <OverlayModal
        present={present}
        scrim={false}
        onScrim={close}
        onEscape={close}
        label={label}
        initialFocus={initialFocus}
        openerRef={opener}
        focusReady={Boolean(position)}
        onClosed={onKiClose}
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
              pointerEvents={position ? 'auto' : 'none'}
              accessibilityElementsHidden={!position}
              importantForAccessibility={position ? 'auto' : 'no-hide-descendants'}
              style={{
                ...paint,
                position: 'absolute',
                direction,
                start: position?.start,
                top: position?.y,
                opacity: position ? opacity : zero,
                maxWidth: Math.min(viewport.frame?.width ?? maxWidth, maxWidth),
                maxHeight: viewport.frame?.height,
              }}
            >
              {arrow && position && (
                <OverlayArrow
                  color={paint.backgroundColor}
                  direction={direction}
                  placement={position.effectivePlacement}
                  size={arrowSize}
                  zero={zero}
                />
              )}
              <ScrollView
                contentContainerStyle={{ paddingHorizontal, paddingVertical }}
                keyboardShouldPersistTaps="handled"
                style={{ flexShrink: 1 }}
              >
                <View role="dialog" accessibilityLabel={label}>
                  <OverlayContent style={text}>{children}</OverlayContent>
                </View>
              </ScrollView>
              <View style={{ alignSelf: 'flex-end', paddingHorizontal }}>
                <OverlayAction
                  controlRef={entry}
                  label={closeLabel}
                  color={text.color}
                  onPress={close}
                />
              </View>
            </Animated.View>
          </View>
        )}
      </OverlayModal>
    </>
  );
}
