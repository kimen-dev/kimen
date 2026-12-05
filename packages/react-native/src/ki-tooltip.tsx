import { parseDelay } from '#kimen-shared/ki-tooltip-delay';
import { normalizePlacement } from '#kimen-shared/ki-tooltip-position';
import { readRichTooltipText } from '#kimen-shared/ki-tooltip-rich-text';
import {
  Children,
  cloneElement,
  isValidElement,
  use,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement } from 'react';
import type { GestureResponderEvent, PointerEvent } from 'react-native';
import { Animated, Platform, Text, View } from 'react-native';

import type { KiTooltipProps } from './generated/ki-tooltip.js';
import { resolveKiTooltipProps } from './generated/ki-tooltip.js';
import { GroupedAnchorPresentation, markGroupedAnchor } from './grouped-anchor.js';
import { isDirectHoverPointer } from './hover-pointer.js';
import { inlineAnchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import type { Frame } from './overlay-anchor.js';
import { InlineOverlayViewport } from './inline-overlay-viewport.js';
import { insetWindow, useOverlayInsets } from './overlay-insets.js';
import { OverlayArrow } from './overlay-arrow.js';
import { useOverlayEscape } from './overlay-escape.js';
import { useOverlayMotion } from './overlay-motion.js';
import { GroupedOverlayTrigger } from './grouped-overlay-trigger.js';
import { isOverlayPressDisabled } from './overlay-activation.js';
import { isOverlayControl } from './overlay-control.js';
import type { TriggerProps } from './overlay-trigger.js';
import {
  readAccessibilityProp,
  nativeBusy,
  nativeLabelledBy,
  nativeName,
} from './accessibility-props.js';
import { plainText } from './plain-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTooltipProps } from './generated/ki-tooltip.js';

function tooltipTriggerSlot(props: Pick<KiTooltipProps, 'for'>): 'children' | 'for' {
  return props.for == null ? 'children' : 'for';
}

function hoverBridge(
  anchor: Pick<Frame, 'width' | 'height'>,
  panel: Pick<Frame, 'width' | 'height'>,
  { effectivePlacement, start, y }: ReturnType<typeof inlineAnchorPosition>,
) {
  const side = effectivePlacement.split('-')[0];
  if (side === 'top' || side === 'bottom') {
    const top = side === 'top' ? y + panel.height : anchor.height;
    return {
      start: Math.min(0, start),
      top,
      width: Math.max(anchor.width, start + panel.width) - Math.min(0, start),
      height: Math.max(0, (side === 'top' ? 0 : y) - top),
    };
  }
  const bridgeStart = side === 'start' ? start + panel.width : anchor.width;
  return {
    start: bridgeStart,
    top: Math.min(0, y),
    width: Math.max(0, (side === 'start' ? 0 : start) - bridgeStart),
    height: Math.max(anchor.height, y + panel.height) - Math.min(0, y),
  };
}

export function KiTooltip(props: KiTooltipProps) {
  const resolved = resolveKiTooltipProps(props);
  const { children, closeLabel, heading, label, placement } = resolved;
  const slot = tooltipTriggerSlot(resolved);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-tooltip');
  const { window, insets } = useOverlayInsets();
  const measureInsets = Platform.OS === 'ios' && !insets;
  const group = use(GroupedAnchorPresentation);
  const candidate = resolved[slot];
  const trigger = isValidElement<TriggerProps & { label?: string; loading?: boolean }>(candidate)
    ? candidate
    : undefined;
  const triggerType = trigger?.type;
  const triggerKey = trigger?.key;
  const control = isOverlayControl(triggerType);
  const joined = group && group.anchor === candidate && group.presentation.joined;
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const title = heading?.trim();
  const rich = slot === 'for';
  const text = rich
    ? readRichTooltipText(
        Children.toArray(children).flatMap((node) =>
          typeof node === 'string' || typeof node === 'number'
            ? [{ nodeName: '#text', textContent: String(node) }]
            : [],
        ),
      )
    : label.trim();
  const hint = rich ? title && [title, text].filter(Boolean).join(' ') : text;
  const authored = trigger?.props;
  const triggerText =
    typeof authored?.children === 'function'
      ? undefined
      : plainText(authored?.children, control ? 'text' : 'view');
  const eligible =
    Boolean(hint) &&
    trigger !== undefined &&
    !isOverlayPressDisabled(trigger.props) &&
    !(control && trigger.props.loading === true);
  const cancelHide = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useLayoutEffect(() => {
    setHeld(false);
    setFocused(false);
    setHovered(false);
    return cancelHide;
  }, [triggerType, triggerKey, eligible, cancelHide]);

  const open = eligible && (focused || held || hovered);
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const anchor = useMeasuredFrame(present);
  const viewport = useMeasuredFrame(present && measureInsets);
  const available = insetWindow(window, insets, direction);
  const usable = measureInsets ? viewport.frame : available;
  const { panel, onLayout } = usePanelLayout(present);
  const zero = tokens['ki-layout-spacing-zero'];
  const arrowSize = tokens['ki-tooltip-arrow-size'];
  const position =
    anchor.frame && panel && usable
      ? inlineAnchorPosition(
          anchor.frame,
          panel,
          usable,
          normalizePlacement(placement),
          direction,
          tokens['ki-tooltip-offset'],
        )
      : undefined;
  const maxWidth = Math.min(
    (usable ?? available).width,
    tokens[rich ? 'ki-tooltip-rich-max-width' : 'ki-tooltip-max-inline-size'],
  );
  const maxHeight = (usable ?? available).height;
  const bg = tokens[rich ? 'ki-tooltip-rich-bg' : 'ki-tooltip-bg'];
  const bridge =
    hovered && position && anchor.frame && panel
      ? hoverBridge(anchor.frame, panel, position)
      : undefined;

  const dismiss = useCallback(() => {
    cancelHide();
    setHeld(false);
    setFocused(false);
    setHovered(false);
  }, [cancelHide]);
  useOverlayEscape(open, dismiss);

  const hideDelay = parseDelay(`${String(tokens['ki-tooltip-hide-delay'])}ms`);
  function enterHover(event: PointerEvent): void {
    if (!isDirectHoverPointer(event) || event.defaultPrevented === true) return;
    setHovered(true);
  }

  function leaveHover(event: PointerEvent): void {
    if (isDirectHoverPointer(event)) setHovered(false);
  }

  function prepareTrigger(trigger: ReactElement<TriggerProps>, pilot: boolean) {
    const original = trigger.props;
    const disabled =
      isOverlayPressDisabled(original) || (pilot && readAccessibilityProp(original, nativeBusy));
    const name = readAccessibilityProp(
      original,
      nativeName,
      authored && readAccessibilityProp(authored, nativeName, authored.label ?? triggerText),
    );
    const labelledBy =
      readAccessibilityProp(original, nativeLabelledBy) ??
      (authored && readAccessibilityProp(authored, nativeLabelledBy));
    const repeatsName = !labelledBy && name?.trim() === hint;
    const repeatsHint = original.accessibilityHint?.trim() === hint;
    return cloneElement(trigger, {
      ...(open && !disabled
        ? {
            onAccessibilityEscape: () => {
              original.onAccessibilityEscape?.();
              dismiss();
            },
            accessibilityActions: [
              ...(original.accessibilityActions ?? []).filter(({ name }) => name !== 'dismiss'),
              { name: 'dismiss', label: closeLabel },
            ],
            onAccessibilityAction: (
              event: Parameters<NonNullable<TriggerProps['onAccessibilityAction']>>[0],
            ) => {
              if (event.nativeEvent.actionName === 'dismiss') dismiss();
              else original.onAccessibilityAction?.(event);
            },
          }
        : {}),
      onBlur: (event) => {
        original.onBlur?.(event);
        cancelHide();
        setFocused(false);
        setHeld(false);
      },
      ...(hint && !disabled
        ? {
            ...(!repeatsName && !repeatsHint
              ? { accessibilityHint: [original.accessibilityHint, hint].filter(Boolean).join(' ') }
              : {}),
            onFocus: (event: Parameters<NonNullable<TriggerProps['onFocus']>>[0]) => {
              original.onFocus?.(event);
              setFocused(true);
            },
            onPointerEnterCapture: (event: PointerEvent) => {
              original.onPointerEnterCapture?.(event);
              enterHover(event);
            },
            delayLongPress:
              original.delayLongPress ?? parseDelay(`${String(tokens['ki-tooltip-show-delay'])}ms`),
            onLongPress: (event: GestureResponderEvent) => {
              original.onLongPress?.(event);
              if (event.defaultPrevented === true) return;
              cancelHide();
              setHeld(true);
            },
            onPressOut: (event: GestureResponderEvent) => {
              original.onPressOut?.(event);
              cancelHide();
              timer.current = setTimeout(() => {
                timer.current = null;
                setHeld(false);
              }, hideDelay);
            },
          }
        : {}),
    });
  }

  return (
    <View
      pointerEvents="box-none"
      onPointerLeaveCapture={leaveHover}
      style={{
        direction,
        alignSelf: joined ? 'stretch' : 'flex-start',
        flexGrow: joined ? 1 : undefined,
      }}
    >
      {bridge && (
        <View
          testID="kimen-tooltip-hover-bridge"
          collapsable={false}
          pointerEvents="box-only"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', ...bridge }}
        />
      )}
      <GroupedOverlayTrigger
        anchorRef={anchor.ref}
        onLayout={anchor.measure}
        prepare={prepareTrigger}
      >
        {candidate}
      </GroupedOverlayTrigger>
      {measureInsets && present && anchor.frame && (
        <InlineOverlayViewport
          anchor={anchor.frame}
          window={window}
          direction={direction}
          viewportRef={viewport.ref}
          onLayout={viewport.measure}
        />
      )}
      {present && (
        <Animated.View
          pointerEvents={hovered && position ? 'auto' : 'none'}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="kimen-tooltip-preview"
          onLayout={onLayout}
          style={{
            opacity: position ? opacity : zero,
            position: 'absolute',
            top: position?.y ?? zero,
            start: position?.start ?? zero,
            maxWidth,
            maxHeight,
            backgroundColor: bg,
            borderColor: tokens[rich ? 'ki-tooltip-rich-border-color' : 'ki-tooltip-border-color'],
            borderWidth: tokens[rich ? 'ki-tooltip-rich-border-width' : 'ki-tooltip-border-width'],
            borderRadius: tokens[rich ? 'ki-tooltip-rich-radius' : 'ki-tooltip-radius'],
            paddingHorizontal:
              tokens[rich ? 'ki-tooltip-rich-padding-inline' : 'ki-tooltip-padding-inline'],
            paddingVertical:
              tokens[rich ? 'ki-tooltip-rich-padding-block' : 'ki-tooltip-padding-block'],
            boxShadow: [...tokens[rich ? 'ki-tooltip-rich-shadow' : 'ki-tooltip-shadow']],
            gap: rich ? tokens['ki-tooltip-rich-heading-gap'] : undefined,
          }}
        >
          {!rich && position && (
            <OverlayArrow
              color={bg}
              direction={direction}
              placement={position.effectivePlacement}
              size={arrowSize}
              zero={zero}
            />
          )}
          {rich && (
            <Text
              style={{
                color: tokens['ki-tooltip-rich-heading-fg'],
                fontFamily: tokens['ki-tooltip-rich-heading-family'],
                fontSize: tokens['ki-tooltip-rich-heading-size'],
                fontWeight: tokens['ki-tooltip-rich-heading-weight'],
              }}
            >
              {title}
            </Text>
          )}
          {text && (
            <Text
              style={{
                color: tokens[rich ? 'ki-tooltip-rich-fg' : 'ki-tooltip-fg'],
                fontSize: tokens[rich ? 'ki-tooltip-rich-font-size' : 'ki-tooltip-font-size'],
                fontWeight: tokens[rich ? 'ki-tooltip-rich-font-weight' : 'ki-tooltip-font-weight'],
                lineHeight: tokens[rich ? 'ki-tooltip-rich-line-height' : 'ki-tooltip-line-height'],
              }}
            >
              {text}
            </Text>
          )}
        </Animated.View>
      )}
    </View>
  );
}

markGroupedAnchor(KiTooltip, tooltipTriggerSlot);
