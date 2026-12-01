import type { SceneDefinition } from '../engine/stage.js';

type SamplingData = Readonly<Record<string, never>>;
type Point = readonly [number, number];

const namespace = 'http://www.w3.org/2000/svg';
const rows = 7;
const origin = 320;
const spacing = 34;
const top = 60;
const rowHeight = 24;
const binY = top + rows * rowHeight + 8;
const floor = 330;
const ballCount = 40;
const step = spacing / 2;
const leftEdge = origin - (rows + 1) * step;
const bellStart = 7.7;

function makeFalls() {
  let seed = 5;
  const occupancy = Array.from({ length: rows + 1 }, () => 0);
  return Array.from({ length: ballCount }, (_, index) => {
    let x = origin;
    const points: Point[] = [[x, top - 26]];
    for (let row = 0; row < rows; row += 1) {
      points.push([x, top + row * rowHeight - 7]);
      seed = (seed * 16807) % 2147483647;
      x += seed / 2147483647 < 0.5 ? -step : step;
    }
    const bin = (x - origin) / spacing + rows / 2;
    const count = occupancy[bin] ?? 0;
    occupancy[bin] = count + 1;
    const restingY = floor - 4 - count * 7;
    points.push([x, Math.min(binY, restingY)], [x, restingY]);
    return { points, start: index === 0 ? 0.4 : 2.4 + index * 0.11 };
  });
}

function bellCurve(): string {
  let combinations = 1;
  return Array.from({ length: rows + 1 }, (_, bin) => {
    const x = origin + (bin - rows / 2) * spacing;
    const expected = (combinations / 2 ** rows) * ballCount;
    const y = floor - 4 - (expected - 1) * 7 - 8;
    combinations = (combinations * (rows - bin)) / (bin + 1);
    return `${bin ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
}

export const definition: SceneDefinition<SamplingData> = {
  descriptor: {
    id: 'sampling',
    name: 'Chance and sampling',
    family: 'systems-and-chance',
    question: 'How does chance become a shape?',
    use: 'To show a distribution emerge from repeated random outcomes.',
    avoid: 'For measured values, use Distribution. For one outcome, use Big number.',
    fields: {},
    parts: [{ pattern: 'pegs' }, { pattern: 'balls' }, { pattern: 'bell' }],
    schedule: {
      profile: {
        duration: 9.6,
        steps: [
          [0, 'Each ball falls and at every peg goes left or right, at random.'],
          [2.2, 'A single one is unpredictable...'],
          [4.2, '...but many draw a bell.'],
          [7.6, 'Each one’s chance turns into a shape you can predict.'],
        ],
      },
    },
  },
  build(stage) {
    stage.custom(
      'pegs',
      (document) => {
        const board = document.createElementNS(namespace, 'g');
        for (let row = 0; row < rows; row += 1) {
          for (let i = 0; i <= row; i += 1) {
            const peg = document.createElementNS(namespace, 'circle');
            peg.setAttribute('cx', String(origin + (i - row / 2) * spacing));
            peg.setAttribute('cy', String(top + row * rowHeight));
            peg.setAttribute('r', '3');
            peg.style.fill = 'var(--_scene-connector)';
            board.append(peg);
          }
        }
        const border = document.createElementNS(namespace, 'path');
        const dividers = Array.from({ length: rows + 2 }, (_, index) => {
          const x = leftEdge + index * spacing;
          return `M${String(x)} ${String(binY)}V${String(floor)}`;
        });
        border.setAttribute('d', dividers.join(''));
        border.style.fill = 'none';
        border.style.stroke = 'var(--_scene-connector)';
        border.style.strokeWidth = 'calc(var(--_scene-stroke-connector) * 0.833333)';
        board.append(border);
        const base = document.createElementNS(namespace, 'path');
        base.setAttribute(
          'd',
          `M${String(leftEdge)} ${String(floor)}H${String(2 * origin - leftEdge)}`,
        );
        base.style.stroke = 'var(--_scene-connector)';
        base.style.strokeWidth = 'var(--_scene-stroke)';
        board.append(base);
        return board;
      },
      {},
      () => undefined,
    );

    const falls = makeFalls();
    const balls: SVGCircleElement[] = [];
    stage.custom(
      'balls',
      (document) => {
        const group = document.createElementNS(namespace, 'g');
        falls.forEach(() => {
          const ball = document.createElementNS(namespace, 'circle');
          ball.setAttribute('r', '3.4');
          group.append(ball);
          balls.push(ball);
        });
        return group;
      },
      {},
      (_write, _frame, seconds) => {
        balls.forEach((ball, index) => {
          const fall = falls[index];
          if (!fall) return;
          const elapsed = (seconds - fall.start) / 1.5;
          ball.style.opacity = elapsed < 0 ? '0' : '1';
          const last = fall.points.length - 1;
          const progress = Math.max(0, Math.min(1, elapsed)) * last;
          const segment = Math.min(last - 1, Math.floor(progress));
          const start = fall.points[segment];
          const end = fall.points[segment + 1];
          if (!start || !end) return;
          const p = progress - segment;
          ball.setAttribute('cx', (start[0] + (end[0] - start[0]) * p).toFixed(1));
          ball.setAttribute('cy', (start[1] + (end[1] - start[1]) * p ** 2).toFixed(1));
          ball.style.fill =
            index === 0 && seconds < bellStart ? 'var(--_scene-accent)' : 'var(--_scene-mark)';
        });
      },
    );
    stage.line({ id: 'bell', d: bellCurve(), ink: 'accent', weight: 2.5, hidden: true });
    stage.draw(bellStart, 'bell', { duration: 1.2 });
  },
};
