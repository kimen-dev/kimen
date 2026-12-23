import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneField } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface CodeMorphData {
  readonly before: string;
  readonly after: string;
  readonly tokens: readonly string[];
  readonly added: readonly string[];
}

interface Position {
  x: number;
  y: number;
  width: number;
}

const text = { kind: 'text', required: true, nonblank: true, max: 60 } as const;
const fragments = { kind: 'list', required: true, min: 2, max: 6, item: text } as const;
const originals = ['a', 'b', 'c', 'd', 'e', 'f'];
const additions = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];

function row(column: number, y: number, columns: number): Position {
  return { x: 70 + 10.8 * column, y, width: 10.8 * columns };
}

const sampleBefore = [
  row(0, 125, 46),
  row(2, 159, 11),
  row(13, 159, 4),
  row(17, 159, 29),
  row(0, 193, 46),
];
const sampleAfter = [
  row(0, 142, 46),
  row(2, 176, 11),
  row(12, 108, 4),
  row(16, 176, 30),
  row(0, 210, 46),
];
const sampleAdded = [row(0, 108, 12), row(16, 108, 30), row(13, 176, 3)];

function grid(index: number, y: number): Position {
  return { x: 70 + (index % 2) * 260, y: y + Math.floor(index / 2) * 26, width: 246 };
}

export const definition: SceneDefinition<CodeMorphData> = {
  descriptor: {
    id: 'code-morph',
    name: 'Code and formula',
    family: 'ideas-and-language',
    question: 'What changed in the code, and why?',
    use: 'To show a code change where shared fragments move and additions appear.',
    avoid: 'For unrelated snippets (versus) or execution (trace).',
    fields: {
      before: { ...text, target: { pattern: 'ta', slot: 'label' } },
      after: { ...text, target: { pattern: 'tb', slot: 'label' } },
      tokens: fragments,
      added: fragments,
    } satisfies Record<string, SceneField>,
    parts: ['ta', 'tb', 'pn', ...originals, ...additions].map((pattern) => ({ pattern })),
    schedule: {
      profile: {
        duration: 8.6,
        steps: [
          [0, 'Before: the 1.21 is hidden inside the function.'],
          [2.4, 'What is shared moves to its new place...'],
          [4.4, '...and the new part comes in: a named constant.'],
          [6.4, 'Same result, easier to read and to change.'],
        ],
      },
    },
  },
  build(stage, data) {
    // A monospace character takes 7.2 units at 12, the smallest legible size.
    const all = [...data.tokens, ...data.added];
    // The authored syntax positions apply only to fragments their slots can hold.
    const sample =
      data.tokens.length === 5 &&
      data.added.length === 3 &&
      [...sampleBefore, ...sampleAdded].every(
        ({ width }, i) => (all[i]?.length ?? 0) * 7.2 <= width,
      );
    // Up to three fragments that a column would cut take whole lines.
    const wide = data.tokens.length < 4 && data.added.length < 4 && all.some((v) => v.length > 34);
    const place = (index: number, y: number): Position =>
      wide ? { x: 70, y: y + index * 26, width: 506 } : grid(index, y);
    const tokenIds = originals.slice(0, data.tokens.length);
    const addedIds = additions.slice(0, data.added.length);
    const font = { family: 'mono', size: sample ? 18 : 16, weight: 600 } as const;
    const advance = sample ? stage.textWidth('M', { ...font, width: 100 }) : 0;
    const textStyle = {
      ...font,
      size: advance > 10.8 ? (font.size * 10.8) / advance : font.size,
      anchor: 'start',
      hidden: true,
      ...((sample || wide) && { fit: 'shrink' as const }),
    } as const;
    for (const [id, label] of [
      ['ta', data.before],
      ['tb', data.after],
    ] as const) {
      stage.box({
        id,
        label,
        x: 40,
        y: 26,
        width: 96,
        height: 32,
        labelSize: 14,
        fill: 'node-muted',
        hidden: true,
      });
    }
    stage.box({
      id: 'pn',
      x: 40,
      y: 72,
      width: 560,
      height: 176,
      radius: 12,
      fill: 'node-muted',
      hidden: true,
    });
    tokenIds.forEach((id, index) => {
      const from = (sample ? sampleBefore[index] : undefined) ?? place(index, 125);
      const to = (sample ? sampleAfter[index] : undefined) ?? place(index, 175);
      stage.text({
        id,
        text: data.tokens[index] ?? '',
        ...(captureTextLayout ? { sourcePath: `data.tokens[${String(index)}]` } : {}),
        ...from,
        width: Math.min(from.width, to.width),
        ...textStyle,
      });
      stage.move(2.5 + index * 0.05, id, {
        x: to.x - from.x,
        y: to.y - from.y,
        duration: id === 'c' ? 1.2 : 0.9,
      });
    });
    addedIds.forEach((id, index) => {
      const position = (sample ? sampleAdded[index] : undefined) ?? place(index, 97);
      stage.text({
        id,
        text: data.added[index] ?? '',
        ...(captureTextLayout ? { sourcePath: `data.added[${String(index)}]` } : {}),
        ...position,
        ...textStyle,
      });
    });
    const moved = tokenIds[Math.min(2, tokenIds.length - 1)] ?? 'a';
    const inserted = sample ? ['n1', 'n3'] : addedIds;
    // The stage is one image to assistive technology: describe what the slots cut.
    stage.describe(0, Object.values(data).flat().join('; '));
    stage.appear(0.1, ['ta', 'pn'], { rise: 0 });
    stage.appear(0.3, tokenIds, { stagger: 0.1, rise: 0 });
    stage.highlight(1.2, moved);
    stage.exit(2.5, 'ta', { duration: 0.2 });
    stage.appear(2.55, 'tb', { rise: 0 });
    stage.unhl(4.5, moved);
    stage.appear(4.5, addedIds, { stagger: 0.18, rise: 0 });
    stage.highlight(4.9, inserted);
    stage.unhl(6.5, inserted);
    stage.highlight(6.6, 'tb');
  },
};
