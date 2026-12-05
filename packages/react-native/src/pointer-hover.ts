import { useState } from 'react';
import type { PointerEvent, ViewProps } from 'react-native';

interface PointerHover {
  hovered: boolean;
  pointer: Pick<ViewProps, 'onPointerEnterCapture' | 'onPointerLeaveCapture'>;
  clearHover: () => void;
}

export function isHoverPointer(event: PointerEvent): boolean {
  const { pointerType } = event.nativeEvent;
  return pointerType === 'mouse' || pointerType === 'pen';
}

/** Fabric emits enter and leave at each boundary, including ancestors of the hit view. */
export function isDirectHoverPointer(event: PointerEvent): boolean {
  return event.target === event.currentTarget && isHoverPointer(event);
}

/** Capture retains the native pointer type when Pressability owns the target phase. */
export function usePointerHover(): PointerHover {
  const [hovered, setHovered] = useState(false);
  return {
    hovered,
    pointer: {
      onPointerEnterCapture: (event) => {
        if (isDirectHoverPointer(event)) setHovered(true);
      },
      onPointerLeaveCapture: (event) => {
        if (isDirectHoverPointer(event)) setHovered(false);
      },
    },
    clearHover: () => {
      setHovered(false);
    },
  };
}
