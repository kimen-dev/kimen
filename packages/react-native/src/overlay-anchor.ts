import { resolveOverlayPosition } from '#kimen-shared/anchored-overlay-position';
import type { OverlayPlacement, OverlayRect } from '#kimen-shared/anchored-overlay-position';
import type { RefObject } from 'react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import type { OverlayFocusTarget } from './overlay-focus.js';

interface Dimensions {
  width: number;
  height: number;
}
export interface Frame extends Dimensions {
  x: number;
  y: number;
}

function relativeRect(frame: Frame, origin: Frame): OverlayRect {
  const left = frame.x - origin.x;
  const top = frame.y - origin.y;
  return {
    left,
    top,
    width: frame.width,
    height: frame.height,
    right: left + frame.width,
    bottom: top + frame.height,
  };
}

/** Position against the usable window and return coordinates for a logical native style. */
export function anchorPosition(
  trigger: Frame,
  panel: Dimensions,
  viewport: Frame,
  placement: OverlayPlacement,
  direction: 'ltr' | 'rtl',
  offset: number,
): {
  effectivePlacement: OverlayPlacement;
  start: number;
  y: number;
  x: number;
  crossAxisShift: number;
  crossAxisCenter: number;
} {
  const popupRect = relativeRect({ ...panel, x: viewport.x, y: viewport.y }, viewport);
  const position = resolveOverlayPosition({
    placement,
    dir: direction,
    triggerRect: relativeRect(trigger, viewport),
    popupRect,
    viewport,
    offset,
  });
  const vertical = /^(top|bottom)/u.test(position.effectivePlacement);
  const inlineCenter = trigger.x - viewport.x + trigger.width / 2 - position.x;
  return {
    ...position,
    start: direction === 'rtl' ? viewport.width - position.x - panel.width : position.x,
    crossAxisCenter: vertical
      ? direction === 'rtl'
        ? panel.width - inlineCenter
        : inlineCenter
      : trigger.y - viewport.y + trigger.height / 2 - position.y,
  };
}

/** Use the usable viewport for placement, then position the result beside the inline trigger. */
export function inlineAnchorPosition(
  trigger: Frame,
  panel: Dimensions,
  viewport: Frame,
  placement: OverlayPlacement,
  direction: 'ltr' | 'rtl',
  offset: number,
): { effectivePlacement: OverlayPlacement; start: number; y: number; crossAxisCenter: number } {
  const position = anchorPosition(trigger, panel, viewport, placement, direction, offset);
  const triggerX = trigger.x - viewport.x;
  const triggerStart = direction === 'rtl' ? viewport.width - triggerX - trigger.width : triggerX;
  return {
    effectivePlacement: position.effectivePlacement,
    crossAxisCenter: position.crossAxisCenter,
    start: position.start - triggerStart,
    y: position.y - (trigger.y - viewport.y),
  };
}

export function useMeasuredFrame(
  active: boolean,
  onMeasureComplete?: () => void,
  measuredRef?: RefObject<OverlayFocusTarget | null>,
  retainFrame = !measuredRef,
): {
  ref: RefObject<OverlayFocusTarget | null>;
  measure: () => void;
  frame: Frame | undefined;
} {
  const ownRef = useRef<OverlayFocusTarget>(null);
  const ref = measuredRef ?? ownRef;
  const [frame, setFrame] = useState<Frame>();
  const sequence = useRef(0);
  const { width, height, fontScale } = useWindowDimensions();

  const measure = useCallback(() => {
    if (!active) return;
    const request = ++sequence.current;
    const target = ref.current;
    if (!target && measuredRef) setFrame(undefined);
    target?.measureInWindow((x, y, width, height) => {
      if (request !== sequence.current || target !== ref.current) return;
      if (width > 0 && height > 0 && [x, y, width, height].every(Number.isFinite)) {
        setFrame((value) =>
          value?.x === x && value.y === y && value.width === width && value.height === height
            ? value
            : { x, y, width, height },
        );
      } else if (!retainFrame) setFrame(undefined);
      // The completed request can use the retained frame when native returns no usable bounds.
      onMeasureComplete?.();
    });
  }, [active, measuredRef, onMeasureComplete, ref, retainFrame]);

  useLayoutEffect(() => {
    if (!active) setFrame(undefined);
    measure();
    return () => {
      sequence.current += 1;
    };
  }, [active, measure, width, height, fontScale]);

  return { ref, measure, frame: active ? frame : undefined };
}

export function usePanelLayout(active: boolean): {
  panel: Dimensions | undefined;
  onLayout: (event: LayoutChangeEvent) => void;
} {
  const [panel, setPanel] = useState<Dimensions>();
  useLayoutEffect(() => {
    if (!active) setPanel(undefined);
  }, [active]);
  const onLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      if (!active) return;
      const { width, height } = layout;
      if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
      setPanel((value) =>
        value?.width === width && value.height === height ? value : { width, height },
      );
    },
    [active],
  );
  return { panel: active ? panel : undefined, onLayout };
}
