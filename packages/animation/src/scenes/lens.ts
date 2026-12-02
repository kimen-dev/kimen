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

function graphic<Tag extends keyof SVGElementTagNameMap>(
  document: Document,
  tag: Tag,
  attributes: Readonly<Record<string, string>> = {},
): SVGElementTagNameMap[Tag] {
  const node = document.createElementNS(namespace, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function field(document: Document, parent: SVGGElement): SVGRectElement | undefined {
  let seed = 7;
  let finding: SVGRectElement | undefined;
  for (let index = 0; index < 240; index += 1) {
    const cell = graphic(document, 'rect', {
      x: String(102 + (index % 20) * 22),
      y: String(50 + Math.floor(index / 20) * 22),
      width: '18',
      height: '18',
    });
    const target = index === 7 * 20 + 14;
    if (target) finding = cell;
    else seed = (seed * 16807) % 2147483647;
    if (target) {
      cell.style.stroke = 'none';
      cell.style.strokeWidth = 'var(--ki-scene-stroke-connector)';
    }
    cell.style.setProperty('rx', 'calc(var(--ki-scene-radius-mark, var(--ki-radius-xs)) * 0.75)');
    cell.style.fill =
      !target && seed / 2147483647 < 0.1 ? 'var(--_scene-series-3)' : 'var(--_scene-connector)';
    parent.append(cell);
  }
  return finding;
}

export const definition: SceneDefinition<LensData> = {
  descriptor: {
    id: 'lens',
    name: 'Lens',
    family: 'things-and-quantities',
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
    const id = `kimen-lens-${String(++nextLens)}`;
    let finding: SVGRectElement | undefined;
    stage.custom(
      'field',
      (document) => {
        const layer = graphic(document, 'g', { id });
        finding = field(document, layer);
        return layer;
      },
      {},
      () => undefined,
    );
    let zoom: SVGUseElement | undefined;
    stage.custom(
      'lens',
      (document) => {
        const lens = graphic(document, 'g');
        const defs = graphic(document, 'defs');
        const clip = graphic(document, 'clipPath', { id: `${id}-clip` });
        const circle = () =>
          graphic(document, 'circle', {
            cx: String(originX),
            cy: String(originY),
            r: String(radius),
          });
        clip.append(circle());
        defs.append(clip);
        const inner = graphic(document, 'g', { 'clip-path': `url(#${id}-clip)` });
        const backing = circle();
        backing.style.fill = 'var(--_scene-surface)';
        zoom = graphic(document, 'use', { href: `#${id}` });
        inner.append(backing, zoom);

        const inset = radius * 0.72;
        const handle = () =>
          graphic(document, 'path', {
            d: `M${String(originX + inset)} ${String(originY + inset)}l26 26`,
          });
        const stroke = (mark: SVGElement, role: 'surface' | 'accent', weight: number) => {
          mark.style.fill = 'none';
          mark.style.stroke = `var(--_scene-${role})`;
          mark.style.strokeWidth = `calc(var(--ki-scene-stroke-connector) * ${String(weight)} / 3)`;
          mark.style.strokeLinecap = 'round';
          return mark;
        };
        lens.append(
          defs,
          inner,
          stroke(circle(), 'surface', 13),
          stroke(handle(), 'surface', 22),
          stroke(circle(), 'accent', 5),
          stroke(handle(), 'accent', 14),
        );
        return lens;
      },
      { opacity: 0 },
      (_write, frame) => {
        zoom?.setAttribute(
          'transform',
          `translate(${String(originX)} ${String(originY)}) scale(${String(magnification)}) translate(${String(-originX - frame.x)} ${String(-originY - frame.y)})`,
        );
        if (finding) {
          finding.style.fill = frame.emphasis ? 'var(--_scene-accent)' : 'var(--_scene-connector)';
          finding.style.stroke = frame.emphasis ? 'var(--_scene-surface)' : 'none';
        }
      },
    );
    stage.box({
      id: 'co-ground',
      x: 482,
      y: 198,
      width: 152,
      height: 66,
      fill: 'surface',
      hidden: true,
    });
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
    stage.highlight(5.65, 'lens', { duration: 0 });
    stage.appear(6.4, 'co-ground', { duration: 0.1, rise: 0 });
    stage.point(6.5, 'co');
  },
};
