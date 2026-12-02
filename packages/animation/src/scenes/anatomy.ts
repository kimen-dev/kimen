import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneField } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface AnatomyData {
  readonly parts: readonly [string, string, string, string];
  readonly chips: readonly [string, string];
  readonly block: readonly string[];
  readonly body: readonly string[];
}

const zoneIds = ['m', 'r', 'h', 'b'] as const;
const calloutIds = ['cm', 'cr', 'ch', 'cb'] as const;
const text = { kind: 'text', min: 1, max: 60, nonblank: true } as const;
const list = (min: number, max: number): SceneField => ({
  kind: 'list',
  min,
  max,
  required: true,
  item: text,
});

export const definition: SceneDefinition<AnatomyData> = {
  descriptor: {
    id: 'anatomy',
    name: 'Anatomy',
    family: 'things-and-quantities',
    question: 'What is it made of, part by part?',
    use: 'To name the visible regions of an object such as a request, card or document.',
    avoid: 'For steps in time (Process) or dependent layers (Stack).',
    fields: {
      parts: list(4, 4),
      chips: list(2, 2),
      block: list(2, 6),
      body: list(2, 6),
    },
    parts: [
      ...['card', ...zoneIds].map((pattern) => ({ pattern })),
      ...calloutIds.flatMap((id) => [{ pattern: id }, { pattern: `${id}-line` }]),
      ...Array.from({ length: 6 }, (_, index) => {
        const suffix = String(index + 1);
        return [{ pattern: `h${suffix}` }, { pattern: `b${suffix}` }];
      }).flat(),
    ],
    schedule: {
      profile: {
        duration: 10.8,
        steps: [
          [0, 'An HTTP request has four parts.'],
          [1.8, 'The method says what you want to do.'],
          [3.6, 'The path, which resource it acts on.'],
          [5.4, 'Headers carry context: who you are and how you talk.'],
          [7.2, 'The body carries the data.'],
          [9, 'Together they make the whole request.'],
        ],
      },
    },
  },
  build(stage, data) {
    const blockHeight = Math.max(62, data.block.length * 12 + 12);
    const bodyHeight = Math.max(82, data.body.length * 12 + 12);
    const bodyTop = 132 + blockHeight;
    const cardHeight = Math.max(238, bodyTop + bodyHeight + 10 - 56);
    stage.box({
      id: 'card',
      x: 196,
      y: 56,
      width: 248,
      height: cardHeight,
      radius: 14,
      hidden: true,
    });
    stage.box({
      id: 'm',
      x: 214,
      y: 74,
      width: 70,
      height: 34,
      label: data.chips[0],
      ...(captureTextLayout ? { sourcePath: 'data.chips[0]' } : {}),
      labelFamily: 'mono',
      labelSize: 14,
      fill: 'surface',
      hidden: true,
    });
    stage.box({
      id: 'r',
      x: 292,
      y: 74,
      width: 134,
      height: 34,
      label: data.chips[1],
      ...(captureTextLayout ? { sourcePath: 'data.chips[1]' } : {}),
      labelFamily: 'mono',
      labelSize: 13,
      labelWeight: 450,
      fill: 'surface',
      hidden: true,
    });

    const reveal = ['m', 'r'];
    for (const [prefix, lines, top, height] of [
      ['h', data.block, 120, blockHeight],
      ['b', data.body, bodyTop, bodyHeight],
    ] as const) {
      stage.box({ id: prefix, x: 214, y: top, width: 212, height, fill: 'surface', hidden: true });
      reveal.push(prefix);
      const middle = prefix === 'h';
      const cardRows = middle ? [146, 166] : [22, 40, 57, 74].map((offset) => bodyTop + offset);
      const rowHeight = (height - 10) / lines.length;
      lines.forEach((text, index) => {
        const id = `${prefix}${String(index + 1)}`;
        const indented = !middle && index > 0 && index < lines.length - 1;
        const x = indented ? 242 : 226;
        stage.text({
          id,
          x,
          text,
          ...(captureTextLayout
            ? { sourcePath: `data.${middle ? 'block' : 'body'}[${String(index)}]` }
            : {}),
          y:
            (lines.length === cardRows.length ? cardRows[index] : undefined) ??
            top + 5 + rowHeight * (index + 0.8),
          width: 416 - x,
          height: rowHeight,
          size: Math.min(middle ? 12 : 13, rowHeight / 1.15),
          weight: 450,
          anchor: 'start',
          family: 'mono',
          ink: middle ? 'ink-muted' : 'ink',
          hidden: true,
        });
        reveal.push(id);
      });
    }

    const blockCenter = 120 + blockHeight / 2;
    const bodyCenter = bodyTop + bodyHeight / 2;
    const tracks = [
      ['M210 91H180', 174, 96, 'end', 106],
      ['M430 91H460', 466, 96, 'start', 106],
      [`M210 ${String(blockCenter)}H180`, 174, blockCenter + 5, 'end', 106],
      [`M430 ${String(bodyCenter)}H460`, 466, bodyCenter + 5, 'start', 106],
    ] as const;
    calloutIds.forEach((id, index) => {
      const [d, x, y, anchor, width] = tracks[index] ?? tracks[0];
      stage.callout({
        id,
        x,
        y,
        d,
        anchor,
        width,
        text: data.parts[index] ?? '',
        ...(captureTextLayout ? { sourcePath: `data.parts[${String(index)}]` } : {}),
        height: 36,
        lines: 2,
        size: 15,
        ink: 'ink-muted',
        arrow: false,
      });
    });
    stage.camera(0, { x: 320, y: 180, zoom: 1.2, duration: 0 });
    stage.appear(0.2, 'card', { duration: 0.6 });
    stage.appear(0.5, reveal, { stagger: 0.05, rise: 4 });
    for (const [index, time] of [1.8, 3.6, 5.4, 7.2].entries()) {
      const zone = zoneIds[index];
      const callout = calloutIds[index];
      if (!zone || !callout) continue;
      stage.highlight(time + 0.1, zone).point(time + 0.1, callout);
      stage.unhl(time + 1.8, zone).unpoint(time + 1.8, callout);
    }
  },
};
