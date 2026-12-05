import { useState } from 'react';
import type { ViewProps } from 'react-native';

interface PointerHover {
  hovered: boolean;
  pointer: Pick<ViewProps, 'onPointerEnter' | 'onPointerLeave'>;
  clearHover: () => void;
}

/** Pointer events keep hover local and distinguish a mouse or pen from touch. */
export function usePointerHover(): PointerHover {
  const [hovered, setHovered] = useState(false);
  return {
    hovered,
    pointer: {
      onPointerEnter: ({ nativeEvent }) => {
        if (nativeEvent.pointerType !== 'touch') setHovered(true);
      },
      onPointerLeave: ({ nativeEvent }) => {
        if (nativeEvent.pointerType !== 'touch') setHovered(false);
      },
    },
    clearHover: () => {
      setHovered(false);
    },
  };
}
