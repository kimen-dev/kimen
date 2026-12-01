import type { SceneField } from '../contracts/scene-definition.js';
import type { SceneDefinition, WordBounds } from '../engine/stage.js';

interface SetData {
  readonly name: string;
  readonly items: readonly string[];
}
interface VennData {
  readonly a: SetData;
  readonly b: SetData;
  readonly shared: readonly string[];
  readonly name: string;
}

const text = (pattern: string): SceneField => ({
  kind: 'text',
  min: 1,
  max: 60,
  nonblank: true,
  required: true,
  target: { pattern, slot: 'text' },
});
const members = (pattern: string): SceneField => ({
  kind: 'list',
  min: 2,
  max: 6,
  required: true,
  item: text(pattern),
});
const set = (id: 'a' | 'b'): SceneField => ({
  kind: 'object',
  required: true,
  fields: { name: text(`t${id}`), items: members(`${id}{i}`) },
});

const radius = 95;
const cy = 178;
const leftCenter = 270;
const rightCenter = 370;

function inCircle(center: number, { x, y, width, height }: WordBounds): boolean {
  const horizontal = Math.max(Math.abs(x - center), Math.abs(x + width - center));
  const vertical = Math.max(Math.abs(y - cy), Math.abs(y + height - cy));
  return Math.hypot(horizontal, vertical) <= radius;
}

function memberFits(region: 'a' | 'b' | 'i', bounds: WordBounds): boolean {
  if (region === 'a')
    return bounds.x + bounds.width <= rightCenter - radius && inCircle(leftCenter, bounds);
  if (region === 'b') return bounds.x >= leftCenter + radius && inCircle(rightCenter, bounds);
  return inCircle(leftCenter, bounds) && inCircle(rightCenter, bounds);
}

const halfLens = Math.sqrt(radius ** 2 - 50 ** 2);
const circle = (x: number) => `M${String(x - radius)} 178a95 95 0 1 0 190 0a95 95 0 1 0 -190 0`;
const lens = `M320 ${String(cy - halfLens)}A95 95 0 0 1 320 ${String(cy + halfLens)}A95 95 0 0 1 320 ${String(cy - halfLens)}Z`;

export const definition: SceneDefinition<VennData> = {
  descriptor: {
    id: 'venn',
    name: 'Intersection',
    family: 'compare-and-compose',
    question: 'What do they share?',
    use: 'To show two sets, what belongs only to each and what belongs to both.',
    avoid: 'Use a table for several sets or versus to compare two options by criteria.',
    fields: { a: set('a'), b: set('b'), shared: members('i{i}'), name: text('co') },
    parts: [
      { pattern: 'ta' },
      { pattern: 'tb' },
      { pattern: 'a-outline' },
      { pattern: 'b-outline' },
      { pattern: 'lens' },
      { pattern: 'co' },
      { pattern: 'co-line' },
      { pattern: 'a{i}', list: 'a.items' },
      { pattern: 'b{i}', list: 'b.items' },
      { pattern: 'i{i}', list: 'shared' },
    ],
    schedule: {
      profile: {
        duration: 8.4,
        steps: [
          [0, 'Meet the two sets.'],
          [2.4, 'They move closer.'],
          [4.2, 'What they share sits in the middle.'],
          [6.2, 'Name the intersection.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.shape({ id: 'lens', x: 320, y: cy, d: lens, accent: true, hidden: true });
    stage.line({ id: 'a-outline', d: circle(leftCenter), weight: 2, paint: 'mark', hidden: true });
    stage.line({ id: 'b-outline', d: circle(rightCenter), weight: 2, paint: 'mark', hidden: true });
    stage.text({
      id: 'ta',
      x: 232,
      y: 66,
      text: data.a.name,
      size: 18,
      width: 152,
      weight: 600,
      hidden: true,
    });
    stage.text({
      id: 'tb',
      x: 408,
      y: 66,
      text: data.b.name,
      size: 18,
      width: 152,
      weight: 600,
      hidden: true,
    });

    const list = (items: readonly string[], id: 'a' | 'b' | 'i', x: number) =>
      items.map((item, index) => {
        const part = `${id}${String(index)}`;
        const shared = id === 'i';
        const pitch = items.length === 2 ? (shared ? 24 : 54) : 18;
        const y = (shared ? 182 : 177) + (index - (items.length - 1) / 2) * pitch;
        const size = shared && index > 0 ? 13 : 14;
        stage.text({
          id: part,
          x,
          y,
          text: item,
          size,
          width: 2 * radius,
          fitWithin: { contains: (bounds) => memberFits(id, bounds), scale: 0.85 },
          weight: shared ? 600 : 500,
          ink: shared ? 'ink' : 'ink-muted',
          hidden: true,
        });
        return part;
      });
    const a = list(data.a.items, 'a', 222);
    const b = list(data.b.items, 'b', 418);
    const shared = list(data.shared, 'i', 320);
    stage.callout({
      id: 'co',
      x: 320,
      y: 320,
      d: `M320 ${String(cy + halfLens + 4)}V302`,
      text: data.name,
      width: 510,
      size: 16,
    });
    const left = ['a-outline', 'ta', ...a];
    const right = ['b-outline', 'tb', ...b];
    stage.move(0, left, { x: -60, y: 0, duration: 0 });
    stage.move(0, right, { x: 60, y: 0, duration: 0 });
    stage.draw(0.2, ['a-outline', 'b-outline'], { duration: 1, stagger: 0.2 });
    stage.appear(0.8, ['ta', 'tb', ...a, ...b], { stagger: 0.08, rise: 0 });
    stage.move(2.5, [...left, ...right], { x: 0, y: 0, duration: 1.3 });
    stage.appear(4.3, 'lens', { duration: 0.6, rise: 0 });
    stage.appear(4.7, shared, { stagger: shared.length === 2 ? 0.2 : 0.12, rise: 0 });
    stage.point(6.3, 'co');
  },
};
