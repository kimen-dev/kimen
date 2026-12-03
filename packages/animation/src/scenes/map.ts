import { captureTextLayout } from '../engine/text-layout.js';
import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface MapData {
  readonly places: readonly string[];
  readonly note?: string;
}

const lines = [
  'Three sites on a map.',
  'The dot sizes are illustrative.',
  'The camera moves in on the route that matters...',
  '...and the shipment travels from Center to South.',
] as const;
function timing(travelStart: number, duration: number): Schedule {
  return {
    duration,
    steps: [
      [0, lines[0]],
      [2, lines[1]],
      [4, lines[2]],
      [travelStart, lines[3]],
    ],
  };
}

const north = [236, 116, 1.6] as const;
const center = [330, 192, 2.4] as const;
const south = [452, 262, 1.2] as const;
const land =
  'M96 72C170 34 300 42 382 62C472 82 560 72 590 140C614 202 560 272 482 300C402 330 302 322 222 302C142 282 62 240 62 170C62 124 74 92 96 72Z';

export const definition: SceneDefinition<MapData> = {
  descriptor: {
    id: 'map',
    name: 'Map',
    family: 'things-and-quantities',
    question: 'Where are the places, and which route connects them?',
    use: 'To situate named places on a schematic and follow the route between the final two.',
    avoid: 'For positions that carry no meaning (Network), measured amounts or exact geography.',
    fields: {
      places: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { kind: 'text', min: 1, max: 60, nonblank: true },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      'land',
      'n',
      'nt',
      'c',
      'ct',
      's',
      'st',
      'rt',
      'tk',
      'note',
      'site1',
      'site1t',
      'site2',
      'site2t',
      'site3',
      'site3t',
      'site4',
      'site4t',
    ].map((pattern) => ({ pattern })),
    schedule: {
      list: 'places',
      profiles: {
        2: timing(5.8, 8.4),
        3: timing(5.8, 8.6),
        4: timing(5.9, 8.6),
        5: timing(6, 8.7),
        6: timing(6, 8.8),
      },
    },
  },
  build(stage, data, schedule) {
    const count = data.places.length;
    const points = data.places.map((label, index) => {
      const position = (2 * index) / (count - 1);
      const from = position > 1 ? center : north;
      const to = position > 1 ? south : center;
      const fraction = position > 1 ? position - 1 : position;
      const x = from[0] + (to[0] - from[0]) * fraction;
      const y = from[1] + (to[1] - from[1]) * fraction;
      const scale = from[2] + (to[2] - from[2]) * fraction;
      const id =
        index === 0 ? 'n' : index === count - 1 ? 's' : count === 3 ? 'c' : `site${String(index)}`;
      return { id, label, x, y, scale };
    });
    const start = points[count - 2];
    const end = points[count - 1];
    if (!start || !end) return;
    const zoom = count === 2 ? 1.45 : 1.7;
    const cameraX = count === 3 ? 400 : (start.x + end.x) / 2 + 22;
    const cameraY = count === 3 ? 236 : (start.y + end.y) / 2 + 9;

    stage.custom(
      'land',
      (document) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', land);
        path.style.fill = 'var(--_scene-node-muted)';
        path.style.stroke = 'var(--_scene-connector)';
        path.style.strokeWidth = 'var(--_scene-stroke)';
        return path;
      },
      { opacity: 0 },
      () => undefined,
    );
    const revealed: string[] = [];
    points.forEach(({ id, label, x, y, scale }, index) => {
      const labelId = `${id}t`;
      const stays = index >= count - 2;
      const labelX = x + 22;
      const right = stays ? Math.min(625, cameraX + 306 / zoom) : 625;
      stage.dot({ id, x, y, radius: 7, hidden: true });
      stage.text({
        id: labelId,
        ...(captureTextLayout ? { sourcePath: `data.places[${String(index)}]` } : {}),
        x: labelX,
        y: y + 5,
        text: label,
        width: right - labelX,
        size: 15,
        weight: 600,
        anchor: 'start',
        hidden: true,
      });
      revealed.push(id, labelId);
      stage.resize(2.1 + index * 0.15, id, index === count - 1 ? south[2] : scale);
      if (!stays && y - 10 < cameraY - 180 / zoom) stage.exit(4, labelId, { duration: 0.4 });
    });
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const curve =
      count === 3
        ? 'M330 192C372 206 414 228 452 262'
        : `M${String(start.x)} ${String(start.y)}C${String(start.x + dx / 3)} ${String(start.y + dy * 0.2)} ${String(start.x + dx * 0.7)} ${String(start.y + dy * 0.5)} ${String(end.x)} ${String(end.y)}`;
    stage.line({ id: 'rt', d: curve, weight: 2.5, hidden: true });
    stage.token({ id: 'tk' });
    const note = data.note;
    if (note?.trim()) {
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          width: 420,
          size: 12,
          weight: 450,
          anchor: 'end',
          ink: 'ink-subtle',
          text: note,
        });
      });
    }
    stage.appear(0.2, 'land', { duration: 0.7, rise: 0 });
    stage.appear(0.7, revealed, { stagger: count > 3 ? 0.06 : 0.12 });
    stage.camera(4.1, { x: cameraX, y: cameraY, zoom, duration: 1.4 });
    const trip = schedule.steps[3]?.[0] ?? 5.8;
    stage.highlight(trip + 0.1, 'rt', { duration: 0 });
    stage.draw(trip + 0.1, 'rt', { duration: 1 });
    stage.travel(trip + 0.3, 'tk', 'rt', { duration: 1.6 });
    stage.highlight(trip + 1.8, end.id);
  },
};
