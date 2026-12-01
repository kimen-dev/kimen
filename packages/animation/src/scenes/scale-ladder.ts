import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition, Stage } from '../engine/stage.js';

const illustrations = ['person', 'house', 'field', 'neighborhood', 'city'] as const;
type Illustration = (typeof illustrations)[number];

export interface ScaleLadderData {
  readonly rungs: readonly {
    readonly size: string;
    readonly label: string;
    readonly illustration?: Illustration;
  }[];
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const x = 320;
const y = 180;
const width = 140;
const outline = { fill: 'node', outline: true, fixedStroke: true, x, y } as const;

const exampleLines = [
  'A person: one meter.',
  'A house: ten meters.',
  'A football field: a hundred meters.',
  'A neighborhood: one kilometer.',
  'A city: ten kilometers. Each jump multiplies by ten.',
];

function profile(duration: number, starts: readonly number[]): Schedule {
  return {
    duration,
    steps: starts.map((time, index) => [
      time,
      exampleLines[index] ?? 'Zoom out to the next scale.',
    ]),
  };
}

function rectangle(left: number, top: number, w: number, h: number): string {
  return `M${String(left)} ${String(top)}h${String(w)}v${String(h)}h${String(-w)}Z`;
}

function frame(size: number): string {
  const left = x - size / 2;
  const top = y - size / 2;
  const right = left + size;
  const bottom = top + size;
  const corner = size * 0.05;
  const at = (...values: number[]) => values.join(' ');
  return `M${at(left + corner, top)}H${at(right - corner)}A${at(corner, corner)} 0 0 1 ${at(right, top + corner)}V${at(bottom - corner)}A${at(corner, corner)} 0 0 1 ${at(right - corner, bottom)}H${at(left + corner)}A${at(corner, corner)} 0 0 1 ${at(left, bottom - corner)}V${at(top + corner)}A${at(corner, corner)} 0 0 1 ${at(left + corner, top)}Z`;
}

function drawReference(
  stage: Stage<ScaleLadderData>,
  illustration: Illustration,
  index: number,
): void {
  const size = width * 10 ** index;
  const u = size / 100;
  const at = (...values: number[]) => values.join(' ');
  switch (illustration) {
    case 'city': {
      let coordinate = 0;
      const zoom = (d: string) =>
        d.replace(/\d+/gu, (value) => {
          const horizontal = coordinate++ % 2 === 0;
          return (
            (horizontal ? x : y) +
            ((Number(value) - (horizontal ? 326 : 186)) * size) / 600
          ).toFixed(0);
        });
      stage.shape({
        ...outline,
        id: `city-${String(index)}`,
        fill: 'node-muted',
        d: zoom(
          'M96 72C170 34 300 42 382 62C472 82 560 72 590 140C614 202 560 272 482 300C402 330 302 322 222 302C142 282 62 240 62 170C62 124 74 92 96 72Z',
        ),
      });
      stage.line({
        id: `river-${String(index)}`,
        d: zoom('M40 250C160 200 240 300 360 240C460 190 520 120 620 110'),
        weight: 3,
        fixedStroke: true,
      });
      break;
    }
    case 'neighborhood': {
      const block = (size * 160) / 1100;
      const gap = (size * 55) / 1100;
      const half = (5 * block + 4 * gap) / 2;
      for (let column = 0; column < 5; column += 1) {
        for (let row = 0; row < 5; row += 1) {
          if (column === 2 && row === 2) continue;
          stage.shape({
            ...outline,
            id: `block-${String(index)}-${String(column)}-${String(row)}`,
            d: rectangle(
              x - half + column * (block + gap),
              y - half + row * (block + gap),
              block,
              block,
            ),
          });
        }
      }
      break;
    }
    case 'field': {
      const pitchWidth = 50 * u;
      const pitchHeight = 32 * u;
      stage.shape({
        ...outline,
        id: `pitch-${String(index)}`,
        d: rectangle(x - pitchWidth, y - pitchHeight, 2 * pitchWidth, 2 * pitchHeight),
      });
      const center = 9.15 * u;
      const box = 16.5 * u;
      const top = y - 20.15 * u;
      stage.line({
        id: `pitch-lines-${String(index)}`,
        weight: 1.25,
        fixedStroke: true,
        d: `M${at(x, y - pitchHeight)}V${at(y + pitchHeight)}M${at(x - center, y)}a${at(center, center)} 0 1 0 ${at(2 * center, 0)}a${at(center, center)} 0 1 0 ${at(-2 * center, 0)}M${at(x - pitchWidth, top)}h${at(box)}v${at(40.3 * u)}h${at(-box)}M${at(x + pitchWidth, top)}h${at(-box)}v${at(40.3 * u)}h${at(box)}`,
      });
      break;
    }
    case 'house':
      stage.shape({
        ...outline,
        id: `house-${String(index)}`,
        d: `M${at(x - 36 * u, y + 31 * u)}V${at(y - 16 * u)}L${at(x, y - 46 * u)}L${at(x + 36 * u, y - 16 * u)}V${at(y + 31 * u)}Z`,
      });
      break;
    case 'person': {
      const id = `me-${String(index)}`;
      stage.person({ id, x, y: y + 8 * 10 ** index, silhouette: true });
      stage.resize(0, id, 2.4 * 10 ** index, { duration: 0 });
      break;
    }
  }
}

export const definition: SceneDefinition<ScaleLadderData> = {
  descriptor: {
    id: 'scale-ladder',
    name: 'Scale ladder',
    family: 'things-and-quantities',
    question: 'How big is it, compared with things I know?',
    use: 'To explain sizes that span orders of magnitude with a familiar reference at each rung.',
    avoid: 'For a single figure or two sizes of the same order.',
    fields: {
      rungs: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            size: { ...text, target: { pattern: 'a{i}', slot: 'text' } },
            label: { ...text, target: { pattern: 'b{i}', slot: 'text' } },
            illustration: { kind: 'text', enum: illustrations },
          },
        },
      },
    },
    parts: [
      { pattern: 'a{i}', list: 'rungs' },
      { pattern: 'b{i}', list: 'rungs' },
      { pattern: 'q{i}', list: 'rungs' },
    ],
    schedule: {
      list: 'rungs',
      profiles: {
        2: profile(6, [0, 3]),
        3: profile(6, [0, 2, 4]),
        4: profile(8, [0, 1.8, 3.6, 5.4]),
        5: profile(9.8, [0, 1.8, 3.6, 5.4, 7.2]),
        6: profile(10.8, [0, 1.8, 3.6, 5.4, 7.2, 9]),
      },
    },
  },
  build(stage, data, schedule) {
    for (let index = data.rungs.length - 1; index >= 0; index -= 1) {
      const illustration = data.rungs[index]?.illustration;
      if (illustration) drawReference(stage, illustration, index);
    }
    data.rungs.forEach((_rung, index) => {
      stage.line({
        id: `q${String(index)}`,
        d: frame(width * 10 ** index),
        dashed: true,
        fixedStroke: true,
        weight: 1.25,
      });
    });
    stage.onHud(() => {
      data.rungs.forEach(({ size, label }, index) => {
        const suffix = String(index);
        stage.text({
          id: `a${suffix}`,
          x: 28,
          y: 314,
          text: size,
          font: 'display',
          anchor: 'start',
          width: 580,
          height: 50,
          size: 36,
          weight: 500,
          halo: true,
          hidden: true,
        });
        stage.text({
          id: `b${suffix}`,
          x: 28,
          y: 340,
          text: label,
          anchor: 'start',
          width: 580,
          height: 18,
          size: 15,
          weight: 500,
          ink: 'ink-muted',
          halo: true,
          hidden: true,
        });
        stage.spaceScaledLabels(`a${suffix}`, `b${suffix}`, 4);
      });
    });
    stage.appear(0.2, ['a0', 'b0'], { rise: 0 });
    stage.highlight(0.2, 'q0');
    schedule.steps.slice(1).forEach(([time], previous) => {
      const earlier = String(previous);
      const next = String(previous + 1);
      const start = time + 0.1;
      stage.camera(start, { x, y, zoom: 10 ** -(previous + 1), duration: 1.3 });
      stage.exit(start, [`a${earlier}`, `b${earlier}`], { duration: 0.3 });
      stage.appear(start + 0.5, [`a${next}`, `b${next}`], { rise: 0 });
      stage.unhl(start, `q${earlier}`);
      stage.highlight(start + 0.8, `q${next}`);
    });
  },
};
