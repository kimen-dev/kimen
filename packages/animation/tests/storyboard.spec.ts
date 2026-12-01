// @spec:275-animation-agent-tools
import { expect, it } from 'vitest';

import { pathMetrics } from '../src/storyboard/path-metrics.js';
import { storyboardMeasurer } from '../src/storyboard/text-measurer.js';

it('S5 measures straight, curved and elliptical motion paths in authored units', () => {
  const polyline = pathMetrics('M10 10h30v40z');
  expect(polyline.segments.map(([, , length]) => length)).toEqual([30, 40, 50]);
  const bezier = pathMetrics('M0 0C0 100 100 100 100 0s100-100 100 0');
  expect(bezier.segments.at(-1)?.[1]).toEqual([200, 0]);
  expect(bezier.segments[15]?.[1]).toEqual([50, 75]);
  const arc = pathMetrics('M0 0A50 50 0 0 1 100 0');
  expect(arc.segments.reduce((length, segment) => length + segment[2], 0)).toBeCloseTo(157, 0);
});

it('S6 measures lowercase, accents, weights and monospace fonts deterministically', () => {
  const sans = storyboardMeasurer("'Instrument Sans', sans-serif");
  const serif = storyboardMeasurer("'Newsreader', Georgia, serif");
  const mono = storyboardMeasurer("'JetBrains Mono', monospace");
  const roboto = storyboardMeasurer('Roboto, system-ui');
  expect(sans('W', 16, 600).width).toBeGreaterThan(sans('i', 16, 600).width);
  expect(sans('W', 16, 600).width).not.toBe(sans('W', 16, 400).width);
  expect(sans('é', 16, 600)).toEqual(sans('e\u0301', 16, 600));
  expect(serif('Word', 16, 450).width).not.toBe(roboto('Word', 16, 450).width);
  expect(mono('W', 16, 600)).toEqual(mono('i', 16, 400));
});
