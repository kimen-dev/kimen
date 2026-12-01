import type { SceneDefinition } from '../engine/stage.js';

interface LensData {
  readonly finding: string;
  readonly note?: string;
}

const namespace = 'http://www.w3.org/2000/svg';
const originX = 190;
const originY = 110;
const radius = 62;
const magnification = 3;
let nextLens = 0;

function field(document: Document, parent: SVGGElement): SVGRectElement {
  let seed = 7;
  let finding: SVGRectElement | undefined;
  for (let row = 0; row < 12; row += 1) {
    for (let column = 0; column < 20; column += 1) {
      const cell = document.createElementNS(namespace, 'rect');
      const target = column === 14 && row === 7;
      if (target) finding = cell;
      else seed = (seed * 16807) % 2147483647;
      cell.setAttribute('x', String(102 + column * 22));
      cell.setAttribute('y', String(50 + row * 22));
      cell.setAttribute('width', '18');
      cell.setAttribute('height', '18');
      cell.style.setProperty('rx', 'calc(var(--ki-scene-radius-mark, var(--ki-radius-xs)) * 0.75)');
      cell.style.fill =
        !target && seed / 2147483647 < 0.1 ? 'var(--_scene-series-3)' : 'var(--_scene-connector)';
      parent.append(cell);
    }
  }
  if (!finding) throw new RangeError('Lens finding is outside the field');
  return finding;
}

export const definition: SceneDefinition<LensData> = {
  descriptor: {
    id: 'lens',
    name: 'Lens',
    family: 'things',
    question: 'Where is the detail inside the whole?',
    use: 'To single out a detail with a moving magnifier while keeping the surrounding field in view.',
    avoid: 'For a few distinct objects or a detail that needs a scene of its own (Anatomy).',
    fields: {
      finding: {
        kind: 'text',
        min: 1,
        max: 60,
        nonblank: true,
        required: true,
        target: { pattern: 'co', slot: 'text' },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: ['field', 'lens', 'co', 'co-line', 'note'].map((pattern) => ({ pattern })),
    schedule: {
      profile: {
        duration: 8.6,
        steps: [
          [0, '240 requests at a glance: each square is one.'],
          [2, 'The lens magnifies one area without losing the rest.'],
          [4.2, 'As it sweeps, it finds the one that failed...'],
          [6.4, '...one 500 error among them all.'],
        ],
      },
    },
  },
  build(stage, data) {
    const targets: SVGRectElement[] = [];
    stage.custom(
      'field',
      (document) => {
        const layer = document.createElementNS(namespace, 'g');
        targets.push(field(document, layer));
        return layer;
      },
      {},
      () => undefined,
    );
    let zoom: SVGGElement | undefined;
    stage.custom(
      'lens',
      (document) => {
        const lens = document.createElementNS(namespace, 'g');
        const defs = document.createElementNS(namespace, 'defs');
        const clip = document.createElementNS(namespace, 'clipPath');
        const id = `kimen-lens-${String(++nextLens)}`;
        clip.setAttribute('id', id);

        const circle = () => {
          const node = document.createElementNS(namespace, 'circle');
          node.setAttribute('cx', String(originX));
          node.setAttribute('cy', String(originY));
          node.setAttribute('r', String(radius));
          return node;
        };
        clip.append(circle());
        defs.append(clip);
        const inner = document.createElementNS(namespace, 'g');
        inner.setAttribute('clip-path', `url(#${id})`);
        const backing = circle();
        backing.style.fill = 'var(--_scene-surface)';
        zoom = document.createElementNS(namespace, 'g');
        targets.push(field(document, zoom));
        inner.append(backing, zoom);

        const ring = circle();
        ring.style.fill = 'none';
        ring.style.stroke = 'var(--_scene-accent)';
        ring.style.strokeWidth = 'calc(var(--ki-scene-stroke-connector) * 5 / 3)';
        const handle = document.createElementNS(namespace, 'path');
        const inset = radius * 0.72;
        handle.setAttribute('d', `M${String(originX + inset)} ${String(originY + inset)}l26 26`);
        handle.style.fill = 'none';
        handle.style.stroke = 'var(--_scene-accent)';
        handle.style.strokeWidth = 'calc(var(--ki-scene-stroke-connector) * 14 / 3)';
        handle.style.strokeLinecap = 'round';
        lens.append(defs, inner, ring, handle);
        return lens;
      },
      { opacity: 0 },
      (_write, frame) => {
        zoom?.setAttribute(
          'transform',
          `translate(${String(originX)} ${String(originY)}) scale(${String(magnification)}) translate(${String(-originX - frame.x)} ${String(-originY - frame.y)})`,
        );
        const emphasis = String(frame.emphasis * 100);
        for (const cell of targets) {
          cell.style.fill = `color-mix(in srgb, var(--_scene-accent) ${emphasis}%, var(--_scene-connector))`;
        }
      },
    );
    stage.callout({
      id: 'co',
      d: 'M486 213H516',
      x: 522,
      y: 218,
      width: 106,
      height: 55,
      lines: 3,
      size: 15,
      anchor: 'start',
      ink: 'ink-muted',
      text: data.finding,
      arrow: false,
    });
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
    stage.appear(2.1, 'lens', { duration: 0.5, rise: 0 });
    stage.move(2.8, 'lens', { x: 110, y: 40, duration: 1.2 });
    stage.move(4.3, 'lens', { x: 229, y: 103, duration: 1.8 });
    stage.highlight(5.65, 'lens', { duration: 0.45 });
    stage.point(6.5, 'co');
  },
};
