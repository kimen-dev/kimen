import { parseDelay } from '#kimen-shared/ki-tooltip-delay';
import { normalizePlacement } from '#kimen-shared/ki-tooltip-position';
import { readRichTooltipText } from '#kimen-shared/ki-tooltip-rich-text';
import {
  Children,
  cloneElement,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { Animated, BackHandler, Text, View, useWindowDimensions } from 'react-native';

import type { KiTooltipProps } from './generated/ki-tooltip.js';
import { resolveKiTooltipProps } from './generated/ki-tooltip.js';
import { GroupedAnchorPresentation, markGroupedAnchor } from './grouped-anchor.js';
import { inlineAnchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import { OverlayArrow } from './overlay-arrow.js';
import { useOverlayMotion } from './overlay-motion.js';
import { GroupedOverlayTrigger } from './grouped-overlay-trigger.js';
import { isOverlayPressDisabled } from './overlay-activation.js';
import { isOverlayControl } from './overlay-control.js';
import type { TriggerProps } from './overlay-trigger.js';
import { useComponentTheme } from './theme-context.js';
import { isDirectHoverPointer } from './pointer-hover.js';

export type { KiTooltipProps } from './generated/ki-tooltip.js';

export function KiTooltip(props: KiTooltipProps) {
  const { children, for: external, heading, label, placement } = resolveKiTooltipProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-tooltip');
  const { width, height } = useWindowDimensions();
  const group = use(GroupedAnchorPresentation);
  const candidate = external ?? children;
  const trigger = isValidElement<TriggerProps & { loading?: boolean }>(candidate)
    ? candidate
    : undefined;
  const triggerType = trigger?.type;
  const triggerKey = trigger?.key;
  const joined = group && group.anchor === candidate && group.presentation.joined;
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const title = heading?.trim();
  const rich = external != null;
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
  const eligible =
    Boolean(hint) &&
    trigger !== undefined &&
    !isOverlayPressDisabled(trigger.props) &&
    !(isOverlayControl(triggerType) && trigger.props.loading === true);
  const cancelHide = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const cancelHoverTimer = useCallback(() => {
    clearTimeout(hoverTimer.current);
  }, []);
  useLayoutEffect(() => {
    setHeld(false);
    setFocused(false);
    setHovered(false);
    return () => {
      cancelHide();
      cancelHoverTimer();
    };
  }, [triggerType, triggerKey, eligible, cancelHide, cancelHoverTimer]);

  const open = eligible && (focused || held || hovered);
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const anchor = useMeasuredFrame(present);
  const { panel, onLayout } = usePanelLayout(present);
  const zero = tokens['ki-layout-spacing-zero'];
  const arrowSize = tokens['ki-tooltip-arrow-size'];
  const gap = tokens['ki-tooltip-offset'];
  const position =
    anchor.frame && panel
      ? inlineAnchorPosition(
          anchor.frame,
          panel,
          { x: 0, y: 0, width, height },
          normalizePlacement(placement),
          direction,
          gap,
        )
      : undefined;
  const side = position?.effectivePlacement.split('-')[0];
  const bridge = {
    top: { bottom: -gap, start: zero, end: zero, height: gap },
    bottom: { top: -gap, start: zero, end: zero, height: gap },
    start: { end: -gap, top: zero, bottom: zero, width: gap },
    end: { start: -gap, top: zero, bottom: zero, width: gap },
  };
  const maxWidth = Math.min(
    width,
    tokens[rich ? 'ki-tooltip-rich-max-width' : 'ki-tooltip-max-inline-size'],
  );
  const maxHeight = height;
  const bg = tokens[rich ? 'ki-tooltip-rich-bg' : 'ki-tooltip-bg'];

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      cancelHide();
      setHeld(false);
      setFocused(false);
      cancelHoverTimer();
      setHovered(false);
      return true;
    });
    return () => {
      back.remove();
    };
  }, [open, cancelHide, cancelHoverTimer]);

  function leaveHover() {
    cancelHoverTimer();
    if (hovered) {
      hoverTimer.current = setTimeout(
        () => {
          setHovered(false);
        },
        parseDelay(`${String(tokens['ki-tooltip-hide-delay'])}ms`),
      );
    }
  }

  function prepareTrigger(trigger: ReactElement<TriggerProps>, pilot: boolean) {
    const original = trigger.props;
    const disabled =
      isOverlayPressDisabled(original) || (pilot && original.accessibilityState?.busy);
    return cloneElement(trigger, {
      onBlur: (event) => {
        original.onBlur?.(event);
        cancelHide();
        setFocused(false);
        setHeld(false);
      },
      ...(hint && !disabled
        ? {
            ...(hint !== original.accessibilityLabel
              ? { accessibilityHint: [original.accessibilityHint, hint].filter(Boolean).join(' ') }
              : {}),
            onFocus: (event: Parameters<NonNullable<TriggerProps['onFocus']>>[0]) => {
              original.onFocus?.(event);
              setFocused(true);
            },
            onPointerEnterCapture: (
              event: Parameters<NonNullable<TriggerProps['onPointerEnterCapture']>>[0],
            ) => {
              original.onPointerEnterCapture?.(event);
              if (!isDirectHoverPointer(event) || event.defaultPrevented === true) return;
              cancelHoverTimer();
              if (!hovered) {
                hoverTimer.current = setTimeout(
                  () => {
                    setHovered(true);
                  },
                  parseDelay(`${String(tokens['ki-tooltip-show-delay'])}ms`),
                );
              }
            },
            onPointerLeaveCapture: (
              event: Parameters<NonNullable<TriggerProps['onPointerLeaveCapture']>>[0],
            ) => {
              original.onPointerLeaveCapture?.(event);
              if (isDirectHoverPointer(event)) leaveHover();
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
              timer.current = setTimeout(
                () => {
                  timer.current = null;
                  setHeld(false);
                },
                parseDelay(`${String(tokens['ki-tooltip-hide-delay'])}ms`),
              );
            },
          }
        : {}),
    });
  }

  return (
    <View
      pointerEvents="box-none"
      style={{
        direction,
        alignSelf: joined ? 'stretch' : 'flex-start',
        flexGrow: joined ? 1 : undefined,
      }}
    >
      <GroupedOverlayTrigger
        anchorRef={anchor.ref}
        onLayout={anchor.measure}
        prepare={prepareTrigger}
      >
        {candidate}
      </GroupedOverlayTrigger>
      {present && (
        <Animated.View
          pointerEvents={position && hovered ? 'auto' : 'none'}
          onPointerEnterCapture={(event) => {
            if (isDirectHoverPointer(event)) cancelHoverTimer();
          }}
          onPointerLeaveCapture={(event) => {
            if (isDirectHoverPointer(event)) leaveHover();
          }}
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
          {hovered && side && side in bridge && (
            <View
              collapsable={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ position: 'absolute', ...bridge[side as keyof typeof bridge] }}
            />
          )}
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

markGroupedAnchor(KiTooltip, 'children');
