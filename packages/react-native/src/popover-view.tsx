import { normalizePopoverPlacement } from '#kimen-shared/ki-popover-placement';
import { isValidElement, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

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
import { focusOverlayField } from './overlay-focus.js';
import { OverlayContent } from './overlay-content.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { insetWindow, useOverlayInsets } from './overlay-insets.js';
import { AnchoredPopoverModal } from './anchored-popover-modal.js';
import { InlineOverlayViewport } from './inline-overlay-viewport.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { prepareOverlayDisclosure } from './overlay-disclosure.js';
import { useNamedOverlayTrigger } from './overlay-trigger-name.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

/** Present the resolved Popover with an optional composite state callback. */
export function usePopoverView(
  resolved: ReturnType<typeof resolveKiPopoverProps>,
  onClosed?: () => void,
) {
  const localized = useLocalizer('ki-popover');
  const {
    appearance,
    arrow,
    closeLabel: authoredCloseLabel,
    children,
    for: trigger,
    initialFocus,
    kind,
    label: authoredLabel,
    onKiClose,
    onKiOpen,
    open: requested,
    placement,
    portal,
  } = resolved;
  const closeLabel = localized('closeLabel', authoredCloseLabel);
  const label = authoredLabel === undefined ? undefined : localized('label', authoredLabel);
  const rich = appearance === 'rich';
  const plain = kind === 'toggletip' && !rich;
  const { direction, tokens } = useComponentTheme(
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
  const present = open;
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

  const { disclosureLabels } = useThemeContext();
  const { node: namedTrigger, name: triggerName } = useNamedOverlayTrigger(trigger);
  const opener = useRef<OverlayFocusTarget>(null);
  const closeTarget = useRef<OverlayFocusTarget>(null);
  const body = useAuthoredOverlayEntry(children, !plain && !initialFocus);
  const { window, insets } = useOverlayInsets();
  const windowBounds = insetWindow(window, insets, direction);
  const { ref: anchorRef, measure: measureAnchor, frame: anchor } = useMeasuredFrame(present);
  const measureInsets = plain && Platform.OS === 'ios' && !insets;
  const viewport = useMeasuredFrame(present && (!plain || measureInsets));
  const { panel, onLayout } = usePanelLayout(present);
  const gap = tokens['ki-popover-gap'];
  const arrowSize = tokens['ki-popover-arrow-size'];
  const offset = gap + (arrow ? arrowSize : 0);
  const side = normalizePopoverPlacement(placement);
  const usable = plain && !measureInsets ? windowBounds : viewport.frame;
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
  const bounds = usable ?? windowBounds;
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
    opacity: Number(Boolean(position)),
    maxWidth: Math.min(maxWidth, bounds.width),
    maxHeight: bounds.height,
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
      prepare={(control, pilot) =>
        prepareOverlayDisclosure(control, pilot, open, setVisible, disclosureLabels, triggerName)
      }
      onActivate={toggle}
    >
      {namedTrigger}
    </OverlayTrigger>
  );
  const edgeLength =
    position && panel
      ? /^(top|bottom)/u.test(position.effectivePlacement)
        ? panel.width
        : panel.height
      : zero;
  const edgeRadius = Math.min(
    surfaceStyle.borderRadius + surfaceStyle.borderWidth / 2,
    edgeLength / 2,
  );
  const fittedArrow = Math.min(arrowSize, Math.max(zero, edgeLength / 2 - edgeRadius));
  const arrowInset = edgeRadius + fittedArrow;
  const arrowElement = arrow && position && fittedArrow > zero && (
    <OverlayArrow
      color={backgroundColor}
      direction={direction}
      placement={position.effectivePlacement}
      size={fittedArrow}
      zero={zero}
      center={Math.min(edgeLength - arrowInset, Math.max(arrowInset, position.crossAxisCenter))}
      borderColor={surfaceStyle.borderColor}
      borderWidth={surfaceStyle.borderWidth}
    />
  );

  if (plain) {
    const reading = Boolean(position) && open;
    return (
      <View
        testID={resolved.testID}
        pointerEvents="box-none"
        style={{ alignSelf: 'flex-start', direction }}
      >
        {triggerElement}
        {/* Measure the full-window safe area without changing the trigger's layout. */}
        {measureInsets && present && anchor && (
          <InlineOverlayViewport
            anchor={anchor}
            window={window}
            direction={direction}
            viewportRef={viewport.ref}
            onLayout={viewport.measure}
          />
        )}
        {present && (
          <View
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
          </View>
        )}
      </View>
    );
  }

  return (
    <>
      {triggerElement}
      <AnchoredPopoverModal
        testID={resolved.testID}
        present={present}
        usablePosition={Boolean(position)}
        close={close}
        closeLabel={closeLabel}
        label={label}
        opener={opener}
        closeRef={closeTarget}
        portal={portal}
        initialFocus={
          initialFocus ??
          (() => {
            focusOverlayField(body.target.current ?? closeTarget.current);
          })
        }
        onClosed={onClosed}
        onDismissed={onKiClose}
        viewport={viewport}
        onLayout={onLayout}
        surfaceStyle={surfaceStyle}
        paddingHorizontal={paddingHorizontal}
        paddingVertical={paddingVertical}
        ink={text.color}
        arrow={arrowElement}
      >
        <OverlayContent style={text}>{body.children}</OverlayContent>
      </AnchoredPopoverModal>
    </>
  );
}

interface DisclosurePopoverProps extends KiPopoverProps {
  onClosed: () => void;
}

export function DisclosurePopover({ onClosed, ...props }: DisclosurePopoverProps) {
  return usePopoverView(resolveKiPopoverProps(props), onClosed);
}
