import { getIcon } from '#kimen-shared/icon-registry';
import type { ReactElement } from 'react';
import { SvgXml } from 'react-native-svg';

interface DecorativeGlyphProps {
  readonly name: string;
  readonly size: number;
  readonly ink: string;
  readonly strokeWidth: number;
}

/** Draws an internal registered glyph with the enclosing component's tokens. */
export function DecorativeGlyph({
  name,
  size,
  ink,
  strokeWidth,
}: DecorativeGlyphProps): ReactElement | null {
  const geometry = getIcon(name);
  if (!geometry) return null;
  return (
    <SvgXml
      xml={`<svg viewBox="0 0 24 24">${geometry}</svg>`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      width={size}
      height={size}
      fill="none"
      stroke={ink}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
