import type { PointerEvent } from 'react-native';

/** Fabric emits enter and leave at each boundary. Handle the direct mouse or pen event. */
export function isDirectHoverPointer(event: PointerEvent): boolean {
  const { pointerType } = event.nativeEvent;
  return event.target === event.currentTarget && (pointerType === 'mouse' || pointerType === 'pen');
}
