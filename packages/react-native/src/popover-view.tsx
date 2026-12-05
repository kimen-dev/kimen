import { normalizePopoverPlacement } from '#kimen-shared/ki-popover-placement';
import { isValidElement, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Platform,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';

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
import { useAuthoredOverlayEntry } from './overlay-authored-entry.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { focusOverlayField } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { prepareOverlayDisclosure } from './overlay-disclosure.js';
import { useComponentTheme } from './theme-context.js';

/** Present the resolved Popover with an optional composite state callback. */
export function usePopoverView(
  resolved: ReturnType<typeof resolveKiPopoverProps>,
  onClosed?: () => void,
) {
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
    portal,
  } = resolved;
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
  const closeTarget = useRef<OverlayFocusTarget>(null);
  const body = useAuthoredOverlayEntry(children, !plain && !initialFocus);
  const window = useWindowDimensions();
  const { ref: anchorRef, measure: measureAnchor, frame: anchor } = useMeasuredFrame(present);
  const measureInsets = plain && Platform.OS === 'ios';
  const viewport = useMeasuredFrame(present && (!plain || measureInsets));
  const { panel, onLayout } = usePanelLayout(present);
  const gap = tokens['ki-popover-gap'];
  const arrowSize = tokens['ki-popover-arrow-size'];
  const offset = gap + (arrow ? arrowSize : 0);
  const side = normalizePopoverPlacement(placement);
  const usable = plain && !measureInsets ? { ...window, x: 0, y: 0 } : viewport.frame;
  const position =
    anchor &&
    panel &&
    usable &&
    (!plain || (panel.width <= usable.width && panel.height <= usable.height))
      ? (plain ? inlineAnchorPosition : anchorPosition)(
          anchor,
          panel,
          usable,
          side,
          direction,
          offset,
        )
      : undefined;
  const close = () => {
    setVisible(false);
  };
  const maxWidth = tokens[rich ? 'ki-tooltip-rich-max-width' : 'ki-popover-max-width'];
  const paddingHorizontal = tokens[rich ? 'ki-tooltip-rich-padding-inline' : 'ki-popover-padding'];
  const paddingVertical = tokens[rich ? 'ki-tooltip-rich-padding-block' : 'ki-popover-padding'];
  const zero = tokens['ki-layout-spacing-zero'];
  const backgroundColor = tokens[rich ? 'ki-tooltip-rich-bg' : 'ki-popover-bg'];
  const bounds = usable ?? (plain ? window : undefined);
  const surfaceStyle = {
    backgroundColor,
    borderColor: tokens[rich ? 'ki-tooltip-rich-border-color' : 'ki-popover-border'],
    borderWidth: tokens[rich ? 'ki-tooltip-rich-border-width' : 'ki-popover-border-width'],
    borderRadius: tokens[rich ? 'ki-tooltip-rich-radius' : 'ki-popover-radius'],
    boxShadow: [...tokens[rich ? 'ki-tooltip-rich-shadow' : 'ki-popover-shadow']],
    position: 'absolute' as const,
    direction,
    start: position?.start,
    top: position?.y,
    opacity: position ? opacity : zero,
    maxWidth: Math.min(maxWidth, bounds?.width ?? maxWidth),
    maxHeight: bounds?.height,
  };
  const text = {
    color: tokens[rich ? 'ki-tooltip-rich-fg' : 'ki-popover-fg'],
    fontSize: tokens[rich ? 'ki-tooltip-rich-font-size' : 'ki-typography-size-body'],
    fontWeight: rich ? tokens['ki-tooltip-rich-font-weight'] : undefined,
    lineHeight: rich ? tokens['ki-tooltip-rich-line-height'] : undefined,
  };

  const toggle = () => {
    setVisible((value) => !value);
  };
  const triggerElement = (
    <OverlayTrigger
      anchorRef={anchorRef}
      triggerRef={opener}
      onLayout={measureAnchor}
      prepare={(control, pilot) => prepareOverlayDisclosure(control, pilot, open, setVisible)}
      onActivate={toggle}
    >
      {trigger}
    </OverlayTrigger>
  );
  const arrowElement = arrow && position && (
    <OverlayArrow
      color={backgroundColor}
      direction={direction}
      placement={position.effectivePlacement}
      size={arrowSize}
      zero={zero}
    />
  );

  if (plain) {
    const reading = Boolean(position) && open;
    return (
      <View pointerEvents="box-none" style={{ alignSelf: 'flex-start', direction }}>
        {triggerElement}
        {/* Measure the full-window safe area without changing the trigger's layout. */}
        {measureInsets && present && anchor && (
          <OverlaySafeArea
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              position: 'absolute',
              start: direction === 'rtl' ? anchor.x + anchor.width - window.width : -anchor.x,
              top: -anchor.y,
              width: window.width,
              height: window.height,
            }}
          >
            <View
              ref={viewport.ref}
              onLayout={viewport.measure}
              collapsable={false}
              testID="kimen-inline-overlay-viewport"
              style={{ flex: 1 }}
            />
          </OverlaySafeArea>
        )}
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
            style={{ ...surfaceStyle, paddingHorizontal, paddingVertical }}
          >
            {arrowElement}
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
        portal={portal}
        initialFocus={
          initialFocus ??
          (() => {
            focusOverlayField(body.target.current ?? closeTarget.current);
          })
        }
        openerRef={opener}
        focusReady={Boolean(position)}
        onClosed={onClosed}
        onDismissed={onKiClose}
      >
        {(_entry, surface) => (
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
              style={surfaceStyle}
            >
              {arrowElement}
              <ScrollView
                contentContainerStyle={{ paddingHorizontal, paddingVertical }}
                keyboardShouldPersistTaps="handled"
                style={{ flexShrink: 1 }}
              >
                <View role="dialog" accessibilityLabel={label}>
                  <OverlayContent style={text}>{body.children}</OverlayContent>
                </View>
              </ScrollView>
              <View style={{ alignSelf: 'flex-end', paddingHorizontal }}>
                <OverlayAction
                  controlRef={closeTarget}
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

interface DisclosurePopoverProps extends KiPopoverProps {
  onClosed: () => void;
}

export function DisclosurePopover({ onClosed, ...props }: DisclosurePopoverProps) {
  return usePopoverView(resolveKiPopoverProps(props), onClosed);
}
