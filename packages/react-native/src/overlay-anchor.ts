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
  return {
    ...position,
    start: direction === 'rtl' ? viewport.width - position.x - panel.width : position.x,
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
): { effectivePlacement: OverlayPlacement; start: number; y: number } {
  const position = anchorPosition(trigger, panel, viewport, placement, direction, offset);
  const triggerX = trigger.x - viewport.x;
  const triggerStart = direction === 'rtl' ? viewport.width - triggerX - trigger.width : triggerX;
  return {
    effectivePlacement: position.effectivePlacement,
    start: position.start - triggerStart,
    y: position.y - (trigger.y - viewport.y),
  };
}

export function useMeasuredFrame(
  active: boolean,
  positionInset?: number,
  opening?: number,
): {
  ref: RefObject<OverlayFocusTarget | null>;
  measure: () => void;
  frame: Frame | undefined;
} {
  const ref = useRef<OverlayFocusTarget>(null);
  const [frame, setFrame] = useState<Frame & { opening: number | undefined }>();
  const sequence = useRef(0);
  const { width, height, fontScale } = useWindowDimensions();

  const measure = useCallback(() => {
    if (!active) return;
    const request = ++sequence.current;
    // A caller tracking its openings uses its fallback while a measure is pending.
    if (opening) setFrame(undefined);
    ref.current?.measureInWindow((x, y, width, height) => {
      if (
        request !== sequence.current ||
        width <= 0 ||
        height <= 0 ||
        ![x, y, width, height].every(Number.isFinite)
      )
        return;
      setFrame((previous) =>
        previous?.x === x &&
        previous.y === y &&
        previous.width === width &&
        previous.height === height
          ? previous
          : { x, y, width, height, opening },
      );
    });
  }, [active, opening]);

  useLayoutEffect(() => {
    setFrame(undefined);
    measure();
    return () => {
      sequence.current += 1;
    };
  }, [active, measure, width, height, fontScale, positionInset]);

  return { ref, measure, frame: active && frame?.opening === opening ? frame : undefined };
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
