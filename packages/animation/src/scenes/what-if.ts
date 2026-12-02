import { captureTextLayout } from '../engine/text-layout.js';
import { type SceneField, statedPercent } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface Output {
  readonly label: string;
  readonly limit: string;
  readonly value: number;
}

export interface WhatIfData {
  readonly input: string;
  readonly ticks: readonly string[];
  readonly outputs: readonly Output[];
  readonly note?: string;
}

const label = {
  kind: 'text',
  required: true,
  min: 1,
  max: 60,
  nonblank: true,
} satisfies SceneField;
const panels = ['pl', 'tr', 'bar', 'lim', 'nv', 'll'] as const;

export const definition: SceneDefinition<WhatIfData> = {
  descriptor: {
    id: 'what-if',
    name: 'What if',
    family: 'mechanisms',
    question: 'What would happen if...?',
    use: 'To model an input change that crosses a limit, followed by an intervention.',
    avoid: 'For measured history or a qualitative cause chain.',
    fields: {
      input: { ...label, target: { pattern: 'tl', slot: 'text' } },
      ticks: {
        kind: 'list',
        min: 3,
        max: 3,
        required: true,
        item: { ...label, target: { pattern: 'k{i}', slot: 'text' } },
      },
      outputs: {
        kind: 'list',
        min: 2,
        max: 2,
        required: true,
        item: {
          kind: 'object',
          fields: {
            label,
            limit: label,
            value: { kind: 'number', required: true, min: 0, max: 100 },
          },
        },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      ...['tl', 'tv', 'trk', 'kn', 'note', 'tr1-outline', 'warning'].map((pattern) => ({
        pattern,
      })),
      { pattern: 'k{i}', list: 'ticks' },
      ...[1, 2].flatMap((i) => panels.map((part) => ({ pattern: `${part}${String(i)}` }))),
    ],
    rules: [
      {
        kind: 'percent-crossing',
        source: 'outputs',
        path: 'outputs',
        code: 'percent-crossing',
        message: 'must start at or below its limit when halved and finish above it',
      },
    ],
    schedule: {
      profile: {
        duration: 9.4,
        steps: [
          [0, 'A simple model: traffic sets CPU use.'],
          [2.6, 'If traffic doubles...'],
          [4.8, '...use goes over the limit.'],
          [6.6, 'With one more server, it is back to 60%.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.text({
      id: 'tl',
      x: 40,
      y: 104,
      width: 68,
      height: 18,
      anchor: 'start',
      size: 15,
      text: data.input,
      hidden: true,
    });
    stage.num({
      id: 'tv',
      x: 112,
      y: 104,
      width: 168,
      height: 18,
      size: 15,
      weight: 600,
      anchor: 'start',
      value: 1,
      digits: 1,
      template: '×{n}',
      hidden: true,
    });
    stage.line({ id: 'trk', d: 'M40 140H280', weight: 3, hidden: true });
    data.ticks.forEach((text, i) => {
      stage.text({
        id: `k${String(i)}`,
        x: 40 + i * 120,
        y: 170,
        width: i === 0 ? 72 : 106,
        height: 18,
        size: 13,
        weight: 400,
        ink: 'ink-subtle',
        text,
        hidden: true,
      });
    });
    stage.dot({ id: 'kn', x: 40, y: 140, radius: 10, hidden: true });

    data.outputs.forEach((output, i) => {
      const suffix = String(i + 1);
      const y = 92 + i * 130;
      const limitX = 340 + (260 * (statedPercent(output.limit) ?? 0)) / 100;
      stage.text({
        id: `pl${suffix}`,
        x: 340,
        y,
        width: 276,
        height: 18,
        anchor: 'start',
        size: 14,
        weight: 400,
        ink: 'ink-muted',
        text: output.label,
        ...(captureTextLayout ? { sourcePath: `data.outputs[${String(i)}].label` } : {}),
        hidden: true,
      });
      stage.rect({
        id: `tr${suffix}`,
        x: 340,
        y: y + 14,
        width: 260,
        height: 30,
        radius: 6,
        ink: 'node-muted',
        hidden: true,
      });
      stage.rect({ id: `bar${suffix}`, x: 340, y: y + 14, width: 0, height: 30, radius: 6 });
      stage.line({
        id: `lim${suffix}`,
        d: `M${String(limitX)} ${String(y + 8)}V${String(y + 50)}`,
        dashed: true,
        backing: true,
        hidden: true,
      });
      stage.num({
        id: `nv${suffix}`,
        x: 340,
        y: y + 82,
        width: 120,
        height: 36,
        value: 0,
        percent: true,
        digits: 2,
        family: 'display',
        size: 30,
        weight: 500,
        anchor: 'start',
        hidden: true,
      });
      stage.text({
        id: `ll${suffix}`,
        x: Math.max(490, Math.min(558, limitX)),
        y: y + 66,
        width: 124,
        height: 18,
        size: 12,
        weight: 400,
        ink: 'ink-muted',
        text: output.limit,
        ...(captureTextLayout ? { sourcePath: `data.outputs[${String(i)}].limit` } : {}),
        hidden: true,
      });
    });
    stage.text({
      id: 'warning',
      x: 468,
      y: 174,
      width: 16,
      height: 18,
      size: 15,
      text: '↑',
      hidden: true,
    });
    if (data.note)
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          width: 450,
          height: 18,
          size: 12,
          weight: 400,
          anchor: 'end',
          ink: 'ink-subtle',
          text: data.note ?? '',
        });
      });

    stage.appear(0.2, ['tl', 'tv', 'k0', 'k1', 'k2', 'pl1', 'tr1', 'll1'], {
      stagger: 0.05,
      rise: 0,
    });
    stage.draw(0.2, ['trk', 'lim1'], { duration: 0.6 });
    stage.appear(0.5, 'kn', { rise: 0 }).highlight(0.5, ['kn', 'tv']);
    const first = data.outputs[0]?.value ?? 0;
    const second = data.outputs[1]?.value ?? 0;
    const initial = Math.round(Math.round(first * 100) / 2) / 100;
    stage.morph(0.8, 'bar1', { width: (260 * initial) / 100 }, { duration: 0.9 });
    stage.count(0.8, 'nv1', initial, { duration: 0.9 });
    stage.move(2.7, 'kn', { x: 120, y: 0, duration: 1.4 });
    stage.count(2.7, 'tv', 2, { duration: 1.4 });
    stage.morph(2.7, 'bar1', { width: (260 * first) / 100 }, { duration: 1.4 });
    stage.count(2.7, 'nv1', first, { duration: 1.4 });
    stage.bad(4.1, ['bar1', 'warning'], { duration: 0.4 });
    stage.appear(4.1, 'warning', { duration: 0.4, rise: 0 });
    stage.unhl(4.8, ['kn', 'tv']);
    stage.circumscribe(4.9, 'tr1');
    stage.highlight(4.9, 'll1');
    stage.appear(6.7, ['pl2', 'tr2', 'll2'], { stagger: 0.08, rise: 0 });
    stage.draw(6.7, 'lim2', { duration: 0.4 });
    stage.morph(7, 'bar2', { width: (260 * second) / 100 }, { duration: 1 });
    stage.count(7, 'nv2', second, { duration: 1 });
    stage.exit(6.7, 'tr1-outline');
    stage.unhl(6.7, 'll1');
    stage.highlight(8, 'nv2');
  },
};
