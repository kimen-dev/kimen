import { parseDelay } from '#kimen-shared/ki-tooltip-delay';
import { normalizePlacement } from '#kimen-shared/ki-tooltip-position';
import { readRichTooltipText } from '#kimen-shared/ki-tooltip-rich-text';
import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Text, View, useWindowDimensions } from 'react-native';

import type { KiTooltipProps } from './generated/ki-tooltip.js';
import { resolveKiTooltipProps } from './generated/ki-tooltip.js';
import { inlineAnchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import { OverlayArrow } from './overlay-arrow.js';
import { useOverlayMotion } from './overlay-motion.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTooltipProps } from './generated/ki-tooltip.js';

export function KiTooltip(props: KiTooltipProps) {
  const { children, for: external, heading, label, placement } = resolveKiTooltipProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-tooltip');
  const { width, height } = useWindowDimensions();
  const [held, setHeld] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
  const open = Boolean(hint && (held || hovered || focused));
  const showDelay = parseDelay(`${String(tokens['ki-tooltip-show-delay'])}ms`);
  const hideDelay = parseDelay(`${String(tokens['ki-tooltip-hide-delay'])}ms`);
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

  const cancelTimers = useCallback(() => {
    clearTimeout(holdTimer.current);
    clearTimeout(hoverTimer.current);
  }, []);

  useEffect(() => cancelTimers, [cancelTimers]);
  useEffect(() => {
    if (hint) return;
    cancelTimers();
    setHeld(false);
    setHovered(false);
    setFocused(false);
  }, [hint, cancelTimers]);

  function leaveHover() {
    clearTimeout(hoverTimer.current);
    if (hovered) {
      hoverTimer.current = setTimeout(() => {
        setHovered(false);
      }, hideDelay);
    }
  }
  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      cancelTimers();
      setHeld(false);
      setHovered(false);
      setFocused(false);
      return true;
    });
    return () => {
      back.remove();
    };
  }, [open, cancelTimers]);

  return (
    <View pointerEvents="box-none" style={{ direction, alignSelf: 'flex-start' }}>
      <OverlayTrigger
        anchorRef={anchor.ref}
        onLayout={anchor.measure}
        hint={hint === '' ? undefined : hint}
        delayLongPress={showDelay}
        onPointerEnter={
          hint
            ? ({ nativeEvent }) => {
                if (nativeEvent.pointerType === 'touch') return;
                clearTimeout(hoverTimer.current);
                if (!hovered) {
                  hoverTimer.current = setTimeout(() => {
                    setHovered(true);
                  }, showDelay);
                }
              }
            : undefined
        }
        onPointerLeave={({ nativeEvent }) => {
          if (nativeEvent.pointerType !== 'touch') leaveHover();
        }}
        onFocus={
          hint
            ? () => {
                setFocused(true);
              }
            : undefined
        }
        onBlur={() => {
          setFocused(false);
        }}
        onHold={
          hint
            ? () => {
                clearTimeout(holdTimer.current);
                setHeld(true);
              }
            : undefined
        }
        onRelease={
          hint
            ? () => {
                clearTimeout(holdTimer.current);
                holdTimer.current = setTimeout(() => {
                  setHeld(false);
                }, hideDelay);
              }
            : undefined
        }
      >
        {external ?? children}
      </OverlayTrigger>
      {present && (
        <Animated.View
          pointerEvents={position && hovered ? 'auto' : 'none'}
          onPointerEnter={({ nativeEvent }) => {
            if (nativeEvent.pointerType !== 'touch') clearTimeout(hoverTimer.current);
          }}
          onPointerLeave={({ nativeEvent }) => {
            if (nativeEvent.pointerType !== 'touch') leaveHover();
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
