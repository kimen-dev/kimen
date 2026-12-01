import type { SceneDefinition } from '../engine/stage.js';

interface Point {
  readonly x: number;
  readonly y: number;
}

interface RelationshipData {
  readonly x: string;
  readonly y: string;
  readonly points: readonly Point[];
  readonly outlierPoint: Point;
  readonly shift: number;
  readonly outlier?: string;
  readonly note?: string;
}

const text = { kind: 'text', min: 1, max: 60, nonblank: true } as const;
const position = { kind: 'number', min: 0, max: 1, required: true } as const;
const point = { kind: 'object', fields: { x: position, y: position } } as const;

function trend(points: readonly Point[], floor: number, ceiling: number): readonly [Point, Point] {
  const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const variance = points.reduce((sum, point) => sum + (point.x - x) ** 2, 0);
  const low = Math.min(...points.map((point) => point.y));
  const high = Math.max(...points.map((point) => point.y));
  if (variance < 1e-12) {
    return [
      { x, y: Math.max(floor, Math.min(ceiling - 0.02, low)) },
      { x, y: Math.min(ceiling, Math.max(high, floor + 0.02, low + 0.02)) },
    ];
  }
  const covariance = points.reduce((sum, point) => sum + (point.x - x) * (point.y - y), 0);
  const slope = covariance / variance;
  const from = Math.max(0, Math.min(...points.map((point) => point.x)) - 15 / 480);
  const to = Math.min(1, Math.max(...points.map((point) => point.x)) + 30 / 480);
  const lower = slope === 0 ? -Infinity : x + (floor - y) / slope;
  const upper = slope === 0 ? Infinity : x + (ceiling - y) / slope;
  const estimate = (at: number) => ({ x: at, y: y + slope * (at - x) });
  return [
    estimate(Math.max(from, Math.min(lower, upper))),
    estimate(Math.min(to, Math.max(lower, upper))),
  ];
}

export const definition: SceneDefinition<RelationshipData> = {
  descriptor: {
    id: 'relationship',
    name: 'Relationship',
    family: 'compare-and-compose',
    question: 'Does one thing go with the other?',
    use: 'To compare paired measurements with a trend, a vertical shift and a selected exception.',
    avoid: 'For one measure at a time or a series ordered by time.',
    fields: {
      x: { ...text, required: true, target: { pattern: 'lx', slot: 'text' } },
      y: { ...text, required: true, target: { pattern: 'ly', slot: 'text' } },
      points: { kind: 'list', min: 2, max: 10, required: true, item: point },
      outlierPoint: { ...point, required: true },
      shift: { kind: 'number', min: -1, max: 1, required: true },
      outlier: { ...text, target: { pattern: 'co', slot: 'text' } },
      note: { ...text, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      { pattern: 'lx' },
      { pattern: 'ly' },
      { pattern: 'co' },
      { pattern: 'note' },
      { pattern: 'ax' },
      { pattern: 'tr' },
      { pattern: 'o' },
      { pattern: 'co-line' },
      { pattern: 'p{i}', list: 'points' },
    ],
    schedule: {
      profile: {
        duration: 9.2,
        steps: [
          [0, 'Each dot is a model: size across, cost up.'],
          [2.6, 'The trend: the bigger, the costlier.'],
          [4.6, 'A year later, they all get cheaper.'],
          [6.8, 'This one breaks the trend: it costs a lot for its size.'],
        ],
      },
    },
  },
  build(stage, data) {
    const observations = [...data.points, data.outlierPoint];
    const heights = observations.map(({ y }) => y);
    const min = Math.min(...heights) + Math.min(0, data.shift);
    const max = Math.max(...heights) + Math.max(0, data.shift);
    // Keep an entire radius inside the plot at both ends of the shift.
    const scale = Math.min(220, 250 / (max - min));
    const origin = Math.min(293 + min * scale, Math.max(43 + max * scale, 280));
    const xAt = (value: number) => 90 + value * 480;
    const yAt = (value: number) => origin - value * scale;
    const travel = -data.shift * scale;
    const [start, end] = trend(
      data.points,
      Math.max(0, (origin + Math.max(0, travel) - 299) / scale),
      Math.min(1, (origin + Math.min(0, travel) - 37) / scale),
    );
    stage.line({ id: 'ax', d: 'M70 36V300H604', weight: 1.25, hidden: true });
    stage.text({
      id: 'lx',
      x: 604,
      y: 322,
      text: data.x,
      size: 13,
      weight: 500,
      width: 400,
      height: 21,
      ink: 'ink-muted',
      anchor: 'end',
      hidden: true,
    });
    stage.text({
      id: 'ly',
      x: 80,
      y: 46,
      text: data.y,
      size: 13,
      weight: 500,
      width: 400,
      height: 24,
      ink: 'ink-muted',
      anchor: 'start',
      halo: true,
      hidden: true,
    });
    const ids = observations.map(({ x, y }, index) => {
      const id = index === data.points.length ? 'o' : `p${String(index)}`;
      stage.dot({ id, x: xAt(x), y: yAt(y), radius: 7, hidden: true });
      return id;
    });
    stage.line({
      id: 'tr',
      d: `M${String(xAt(start.x))} ${String(yAt(start.y))}L${String(xAt(end.x))} ${String(yAt(end.y))}`,
      dashed: true,
      hidden: true,
    });
    if (data.outlier !== undefined) {
      const x = xAt(data.outlierPoint.x);
      const y = yAt(data.outlierPoint.y) + travel;
      const direction = x < 384 ? 1 : -1;
      const anchor = direction === 1 ? 'start' : 'end';
      const labelX = x + direction * 48;
      stage.callout({
        id: 'co',
        x: labelX,
        y: Math.min(326, y + (y < 70 ? 24 : 5)),
        text: data.outlier,
        width: direction === 1 ? 632 - labelX : labelX - 8,
        height: 24,
        size: 15,
        weight: 600,
        anchor,
        ink: 'ink-muted',
        halo: true,
        arrow: false,
        d: `M${String(x + direction * 12)} ${String(y)}H${String(x + direction * 42)}`,
      });
    }
    if (data.note !== undefined) {
      stage.text({
        id: 'note',
        x: 626,
        y: 348,
        text: data.note,
        anchor: 'end',
        width: 450,
        height: 18,
        size: 12,
        weight: 450,
        ink: 'ink-muted',
      });
    }
    stage.draw(0.2, 'ax', { duration: 0.8 });
    stage.appear(0.6, ['lx', 'ly'], { rise: 0 });
    stage.appear(0.9, ids, { stagger: 0.08, rise: 0 });
    stage.draw(2.7, 'tr', { duration: 0.9 });
    stage.move(4.7, [...ids, 'tr'], { x: 0, y: travel, duration: 1.1, stagger: 0.02 });
    stage.highlight(6.9, 'o');
    if (data.outlier !== undefined) stage.point(7, 'co');
  },
};
