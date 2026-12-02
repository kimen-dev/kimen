import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface Snapshot {
  readonly line: number;
  readonly values: readonly string[];
}

interface TraceData {
  readonly code: readonly string[];
  readonly varsTitle: string;
  readonly vars: readonly string[];
  readonly outTitle: string;
  readonly output: string;
  readonly snapshots?: readonly Snapshot[];
}

const text = { kind: 'text', required: true, nonblank: true, max: 60 } as const;
const lines = { kind: 'list', min: 2, max: 6, required: true, item: text } as const;
const variableIds = ['vt', 'vp', 'v2', 'v3', 'v4', 'v5'];
const valueId = (step: number, variable: number) => `v${String(variable)}s${String(step)}`;

export const definition: SceneDefinition<TraceData> = {
  descriptor: {
    id: 'trace',
    name: 'Execution trace',
    family: 'code-and-ai',
    question: 'What does the code do, line by line?',
    use: 'To follow the active line, recorded variable values and output of one execution.',
    avoid: 'For call structure (call-stack) or a diff (code-morph).',
    fields: {
      code: { ...lines, item: { ...text, target: { pattern: 'lc{i}', slot: 'text' } } },
      varsTitle: { ...text, target: { pattern: 'vh', slot: 'text' } },
      vars: lines,
      outTitle: { ...text, target: { pattern: 'oh', slot: 'text' } },
      output: { ...text, target: { pattern: 'out', slot: 'text' } },
      snapshots: {
        kind: 'list',
        min: 4,
        max: 4,
        item: {
          kind: 'object',
          fields: {
            line: { kind: 'integer', min: 0, required: true },
            values: {
              kind: 'list',
              required: true,
              min: 2,
              max: 6,
              item: { kind: 'text', max: 60 },
            },
          },
        },
      },
    },
    rules: [
      {
        kind: 'row-index',
        path: 'snapshots',
        source: 'code',
        field: 'line',
        code: 'code-line',
        message: 'must index a supplied code line',
      },
      {
        kind: 'row-length',
        path: 'snapshots',
        source: 'vars',
        field: 'values',
        code: 'variable-count',
        message: 'needs one value per variable',
      },
    ],
    parts: [
      ...['code', 'cur', 'vars', 'vh', 'outb', 'oh', 'out', ...variableIds].map((pattern) => ({
        pattern,
      })),
      { pattern: 'ln{i}', list: 'code' },
      { pattern: 'lc{i}', list: 'code' },
      ...Array.from({ length: 4 }, (_, step) => ({
        pattern: `v{i}s${String(step)}`,
        list: 'vars',
      })),
    ],
    schedule: {
      profile: {
        duration: 9.8,
        steps: [
          [0, 'It starts: total is 0.'],
          [1.8, 'First pass: p is 5 and total becomes 5.'],
          [4, 'Second: p is 10 and total, 15.'],
          [6, 'Third: p is 20 and total, 35.'],
          [8, 'It leaves the loop and prints 35.'],
        ],
      },
    },
  },
  build(stage, data, schedule) {
    const codeGap = Math.min(36, 150 / (data.code.length - 1));
    const varGap = Math.min(36, 134 / (data.vars.length - 1));
    const lineY = (index: number) => 82 + index * codeGap;
    const variableY = (index: number) => 104 + index * varGap;
    const outputY = variableY(data.vars.length - 1) + 38;
    stage.box({
      id: 'code',
      x: 24,
      y: 42,
      width: 344,
      height: 214,
      radius: 12,
      fill: 'node-muted',
    });
    stage.box({ id: 'cur', x: 32, y: 61, width: 328, height: 30, radius: 6, hidden: true });
    data.code.forEach((code, index) => {
      const suffix = String(index);
      const y = lineY(index);
      const indentation = Math.min(4, code.length - code.trimStart().length) * 9;
      stage.text({
        id: `ln${suffix}`,
        x: 44,
        y,
        width: 20,
        text: stage.numberLabel(index + 1),
        family: 'mono',
        size: 13,
        weight: 500,
        ink: 'ink-subtle',
        anchor: 'start',
      });
      stage.text({
        id: `lc${suffix}`,
        x: 70 + indentation,
        y,
        width: 281 - indentation,
        text: code.trimStart(),
        family: 'mono',
        size: 14.5,
        weight: 500,
        anchor: 'start',
      });
    });
    stage.box({ id: 'vars', x: 388, y: 42, width: 228, height: outputY - 58, radius: 12 });
    stage.box({
      id: 'outb',
      x: 388,
      y: outputY,
      width: 228,
      radius: 12,
      height: 62 + Math.min(16, 280 - outputY),
    });
    const panelTitle = {
      x: 404,
      width: 196,
      size: 13,
      weight: 600,
      ink: 'ink-muted',
      anchor: 'start',
    } as const;
    stage.text({ ...panelTitle, id: 'vh', y: 68, text: data.varsTitle });
    stage.text({ ...panelTitle, id: 'oh', y: outputY + 26, text: data.outTitle });
    stage.text({
      id: 'out',
      x: 404,
      y: Math.min(outputY + 58, 342),
      width: 196,
      text: data.output,
      family: 'mono',
      size: 18,
      anchor: 'start',
      hidden: true,
    });

    data.vars.forEach((text, index) => {
      const id = variableIds.at(index) ?? 'vt';
      const firstValue =
        data.snapshots?.findIndex((snapshot) => snapshot.values[index]?.trim()) ?? -1;
      stage.text({
        id,
        ...(captureTextLayout ? { sourcePath: `data.vars[${String(index)}]` } : {}),
        x: 404,
        y: variableY(index),
        width: 92,
        text,
        family: 'mono',
        size: 15,
        weight: 500,
        anchor: 'start',
        hidden: true,
      });
      const firstCue = schedule.steps[Math.max(0, firstValue)]?.[0] ?? 0;
      stage.appear(firstCue + (firstValue > 0 ? 0.1 : 0.2), id, { duration: 0, rise: 0 });
    });

    stage.appear(0.2, 'cur', { rise: 0 });
    stage.highlight(0.2, 'cur');
    const moveCursor = (time: number, line: number) =>
      stage.move(time, 'cur', { x: 0, y: lineY(line) - 82, duration: 0.35 });
    schedule.steps.slice(0, -1).forEach(([time], step) => {
      const snapshot = data.snapshots?.[step];
      const line = snapshot?.line ?? Math.min(step, data.code.length - 1);
      const cue = time + (step === 0 ? 0.2 : 0.1);
      if (snapshot) stage.move(cue, 'cur', { x: 0, y: lineY(line) - 82, duration: 0 });
      else moveCursor(cue, line);
      snapshot?.values.forEach((text, index) => {
        const id = valueId(step, index);
        const previous = data.snapshots?.[step - 1]?.values[index];
        stage.text({
          id,
          ...(captureTextLayout
            ? { sourcePath: `data.snapshots[${String(step)}].values[${String(index)}]` }
            : {}),
          x: 600,
          y: variableY(index),
          width: 94,
          text,
          family: 'mono',
          size: 15,
          anchor: 'end',
          hidden: true,
        });
        if (previous !== undefined) stage.exit(cue, valueId(step - 1, index), { duration: 0 });
        if (text.trim()) {
          stage.appear(cue, id, { rise: 0, duration: 0 });
          if (step > 0 && text !== previous) stage.flash(cue, id);
        }
      });
    });
    moveCursor(8.1, data.code.length - 1);
    stage.exit(8.5, 'cur');
    stage.appear(8.5, 'out', { rise: 0 });
    stage.highlight(8.5, 'outb');
  },
};
