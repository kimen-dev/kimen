interface ChipBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface DropPosition {
  index: number;
  after: boolean;
}

export function gapPosition(
  bounds: readonly ChipBounds[],
  x: number,
  y: number,
  rtl: boolean,
): DropPosition | undefined {
  // Chips in a flex row share a block centre, even when their heights differ.
  let row = Number.POSITIVE_INFINITY;
  for (const { top, bottom } of bounds) {
    const centre = (top + bottom) / 2;
    if (Math.abs(y - centre) < Math.abs(y - row)) {
      row = centre;
    }
  }

  let last: DropPosition | undefined;
  for (const [index, { top, bottom, left, right }] of bounds.entries()) {
    if (row < top || row > bottom) {
      continue;
    }
    const centre = (left + right) / 2;
    if (rtl ? x > centre : x < centre) {
      return { index, after: false };
    }
    last = { index, after: true };
  }
  return last;
}
