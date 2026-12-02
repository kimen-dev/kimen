export function pixelDistance(actual: ArrayLike<number>, expected: ArrayLike<number>): number {
  let distance = 0;
  for (let offset = 0; offset < actual.length; offset += 1)
    distance += Math.abs((expected[offset] ?? 0) - (actual[offset] ?? 0));
  return distance / actual.length;
}

export function matchesFrameState(
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
  other: ArrayLike<number>,
): boolean {
  let gap = 0;
  let error = 0;
  for (let offset = 0; offset < expected.length; offset += 1) {
    const channel = expected[offset] ?? 0;
    const difference = Math.abs(channel - (other[offset] ?? 0));
    // Measure the paint that distinguishes the stills. Small shifts in the
    // shared background can otherwise outweigh even a correctly placed marker.
    if (difference < 64) continue;
    gap += difference;
    error += Math.abs(channel - (actual[offset] ?? 0));
  }
  // Half the reference gap keeps the two states' acceptance regions disjoint.
  return error * 2 < gap;
}
