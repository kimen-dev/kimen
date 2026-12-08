import { encodeQr } from '#kimen-shared/qr-encoder';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { accessibleGraphic } from './accessible-graphic.js';
import { resolveKiQrProps } from './generated/ki-qr.js';
import type { KiQrProps } from './generated/ki-qr.js';
import { qrBytes } from './qr-utf8.js';
import { useComponentTheme } from './theme-context.js';

export type { KiQrProps } from './generated/ki-qr.js';

function translate(x: number, y: number): string {
  return `translate(${String(x)} ${String(y)})`;
}

// These are symbol coordinates. The theme sets the physical size and paint.
const moduleUnits = 8;
const finderModules = 7;
const quietModules = 4;

/** Draws an encoded value locally. The host can offer a link or share action beside it. */
export function KiQr(props: KiQrProps): ReactElement | null {
  const { label, value, testID } = resolveKiQrProps(props);
  const { tokens } = useComponentTheme('ki-qr');
  const matrix = useMemo(() => (value ? encodeQr(qrBytes(value)) : null), [value]);
  if (!matrix) return null;

  const units = matrix.size * moduleUnits;
  const tileSize = tokens['ki-qr-size'];
  const quiet = Math.max(
    tokens['ki-qr-quiet-zone'],
    (tileSize * quietModules) / (matrix.size + 2 * quietModules),
  );
  const edge = tileSize - 2 * quiet;
  const ink = tokens['ki-qr-color'];
  const finderRadius = tokens['ki-qr-finder-radius'];
  const moduleRadius = Math.min(tokens['ki-qr-module-radius'], moduleUnits / 2 - 1);
  const corner = matrix.size - finderModules;
  const finders = [
    [0, 0],
    [corner, 0],
    [0, corner],
  ] as const;
  const modules: ReactElement[] = [];

  for (let y = 0; y < matrix.size; y += 1) {
    for (let x = 0; x < matrix.size; x += 1) {
      if (
        matrix.get(x, y) &&
        !finders.some(
          ([fx, fy]) => x >= fx && x < fx + finderModules && y >= fy && y < fy + finderModules,
        )
      ) {
        modules.push(
          <Rect
            key={y * matrix.size + x}
            transform={translate(x * moduleUnits, y * moduleUnits)}
            width={moduleUnits}
            height={moduleUnits}
            rx={moduleRadius}
            fill={ink}
            stroke={ink}
            strokeWidth={moduleUnits / 16}
          />,
        );
      }
    }
  }

  return (
    <View
      testID={testID}
      {...accessibleGraphic(label === '' ? value : (label ?? value))}
      pointerEvents="none"
      style={{
        alignSelf: 'flex-start',
        width: tileSize,
        height: tileSize,
        padding: quiet,
        backgroundColor: tokens['ki-qr-background'],
        borderRadius: tokens['ki-qr-radius'],
      }}
    >
      <Svg
        viewBox={`0 0 ${String(units)} ${String(units)}`}
        width={edge}
        height={edge}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {modules}
        {finders.flatMap(([x, y]) =>
          [0, 1, 2].map((inset) => {
            const extent = (finderModules - 2 * inset) * moduleUnits;
            const radius = !finderRadius
              ? finderRadius
              : inset === 2
                ? (finderRadius * 3) / finderModules
                : Math.max(0, finderRadius + (0.5 - inset) * moduleUnits);
            return (
              <Rect
                key={`${String(x)}/${String(y)}/${String(inset)}`}
                transform={translate((x + inset) * moduleUnits, (y + inset) * moduleUnits)}
                width={extent}
                height={extent}
                rx={radius}
                fill={inset === 1 ? tokens['ki-qr-background'] : ink}
              />
            );
          }),
        )}
      </Svg>
    </View>
  );
}
