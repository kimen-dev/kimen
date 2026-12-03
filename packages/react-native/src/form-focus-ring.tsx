import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { NativeTokens } from './generated/theme-types.js';

export function FormFocusRing({
  tokens,
  radius,
}: {
  readonly tokens: NativeTokens;
  readonly radius: number;
}): ReactElement {
  const band = tokens['ki-focus-ring-width'];
  const gap = tokens['ki-focus-ring-offset'];

  function edge(color: string, distance: number) {
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -distance,
          bottom: -distance,
          start: -distance,
          end: -distance,
          borderColor: color,
          borderWidth: band,
          borderRadius: radius + distance,
        }}
      />
    );
  }

  return (
    <>
      {edge(tokens['ki-surface-white'], gap + band)}
      {edge(tokens['ki-surface-black'], gap + 2 * band)}
    </>
  );
}
