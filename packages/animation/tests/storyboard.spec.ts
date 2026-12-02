// @spec:275-animation-agent-tools
import { expect, it, vi } from 'vitest';

import type { TextFamily } from '../src/engine/metrics.js';
import { Stage } from '../src/engine/stage.js';
import { pathMetrics } from '../src/storyboard/path-metrics.js';
import { standaloneSvg } from '../src/storyboard/svg-document.js';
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

it('S6 reports a substituted family only when its metrics are used', () => {
  const messages = new Set<string>();
  const mono = storyboardMeasurer("'Roboto Mono', monospace", (message) => {
    messages.add(message);
  });
  expect(messages.size).toBe(0);
  expect(mono('Wi', 16, 600)).toEqual(
    storyboardMeasurer("'JetBrains Mono', monospace")('Wi', 16, 600),
  );
  expect([...messages]).toEqual([
    'Estimated font metrics for "Roboto Mono" using "JetBrains Mono".',
  ]);
});

it('S6 fits Stage text in the requested display, mono or default face', () => {
  const theme = {
    'font-body': "'Instrument Sans', sans-serif",
    'font-display': "'Newsreader', serif",
    'font-mono': "'JetBrains Mono', monospace",
    ink: '#181613',
  };
  const measured: (string | undefined)[] = [];
  const measure = (value: string, size: number, weight: number, font?: TextFamily) => {
    measured.push(font);
    return storyboardMeasurer(theme[`font-${font ?? 'body'}`])(value, size, weight);
  };
  const frame = standaloneSvg('Text faces.', theme, measure);
  const stage = new Stage(
    frame.element,
    {
      schedule: () => ({ duration: 1, steps: [[0, 'Text faces.']] }),
      build(scene) {
        const mono = { id: 'code', family: 'mono' as const, text: 'iiiiiiii' };
        const display = { id: 'heading', family: 'display' as const, text: 'Heading' };
        scene.text({ ...mono, x: 80, y: 30, width: 40, size: 16 });
        scene.text({ ...display, x: 80, y: 60, width: 120, size: 16 });
        scene.text({ id: 'body', text: mono.text, x: 80, y: 90, width: 40, size: 16 });
      },
    },
    {},
    { locale: 'en', radiusScale: 1, rise: 8, fontScale: 1, ease: (t) => t, measureText: measure },
  );
  stage.render(1);
  expect(new Set(measured)).toEqual(new Set(['mono', 'display', undefined]));
  const svg = frame.serialize();
  expect(svg).toMatch(/font-family="'JetBrains Mono', monospace"[^>]*>iii…<\/text>/u);
  expect(svg).toMatch(/font-family="'Newsreader', serif"[^>]*>Heading<\/text>/u);
  expect(svg).toContain('>iiiiiiii</text>');
});

it.each([
  [17.551, 14],
  [17, 14.551],
])(
  'S5 keeps the Process card baselines with label height %s and note ascent %s',
  (labelHeight, noteAscent) => {
    const frame = standaloneSvg(
      'Code is ready.',
      {
        node: 'white',
        border: 'black',
        stroke: '1px',
        'stroke-emphasis': '1px',
        'ink-muted': 'black',
        ink: 'black',
      },
      storyboardMeasurer('Instrument Sans'),
    );
    const svgPrototype = Object.getPrototypeOf(frame.element) as SVGGraphicsElement;
    const boxes = vi.spyOn(svgPrototype, 'getBBox').mockImplementation(function (this: SVGElement) {
      const baseline = Number(this.getAttribute('y'));
      // Both sets of native bounds produce the recorded 0.551-unit shift.
      // The full line is still inside the card in both cases.
      const note = this.textContent === 'You write it';
      const y = baseline - (note ? noteAscent : 13);
      const height = note ? 17 : labelHeight;
      return { y, height } as DOMRect;
    });
    try {
      const stage = new Stage(
        frame.element,
        {
          schedule: () => ({ duration: 1, steps: [[0, 'Code is ready.']] }),
          build(scene) {
            scene.box({
              id: 'b0',
              x: 28,
              y: 148,
              width: 124,
              height: 64,
              label: 'Code',
              note: 'You write it',
            });
          },
        },
        {},
        {
          locale: 'en',
          radiusScale: 1,
          rise: 8,
          fontScale: 1,
          ease: (t) => t,
          measureText: storyboardMeasurer('Instrument Sans'),
        },
      );
      stage.render(1);
      const svg = frame.serialize();
      expect(svg).toMatch(/<text x="90" y="178"[^>]*>Code<\/text>/u);
      expect(svg).toMatch(/<text x="90" y="196"[^>]*>You write it<\/text>/u);
    } finally {
      boxes.mockRestore();
    }
  },
);
