import { paintedPixels } from './painted-pixels';

/** Inks that tell the arc from the track, whatever the theme paints them with. */
export const RING_INKS = {
  '--ki-progress-indicator-color': 'rgb(255 0 0)',
  '--ki-progress-track-color': 'rgb(0 0 255)',
} as const;

export interface PaintedRing {
  /** Percentage of the turn the arc paints, read on the middle of the stroke. */
  arc: number;
  /** Percentage of the turn where anything is painted past the ring's circle. */
  spill: number;
  /** Percentage of the turn where anything is painted inside the ring's hole. */
  fill: number;
}

/** Read a circular ring, painted with RING_INKS on white, from its pixels. */
export async function paintedRing(svg: SVGElement, strokeWidth: number): Promise<PaintedRing> {
  const at = await paintedPixels(svg as unknown as HTMLElement);
  const size = svg.getBoundingClientRect().width;
  const turn = 360;
  // Coverage of one ink at a distance from the center, sampled around the turn.
  const share = (radius: number, painted: (red: number, green: number) => number) => {
    let total = 0;
    for (let step = 0; step < turn; step += 1) {
      const angle = ((step + 0.5) / turn) * 2 * Math.PI;
      const x = size / 2 + radius * Math.sin(angle);
      const y = size / 2 - radius * Math.cos(angle);
      // A point outside the box paints nothing of this element.
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const [red, green] = at(x - 0.5, y - 0.5);
      total += painted(red, green);
    }
    return (total / turn) * 100;
  };
  const anything = (_red: number, green: number) => (green < 200 ? 1 : 0);
  return {
    arc: share((size - strokeWidth) / 2, (red, green) => (red > 127 && green < 127 ? 1 : 0)),
    spill: share(size / 2 + 1.5, anything),
    fill: share(size / 2 - strokeWidth - 1.5, anything),
  };
}
