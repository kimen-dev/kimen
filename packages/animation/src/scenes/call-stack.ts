import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface CallStackData {
  readonly code: readonly string[];
  readonly frames: readonly string[];
  readonly stackTitle: string;
  readonly returns: readonly string[];
  readonly returnsLabel?: string;
  readonly result: string;
}

const defaultReturnsLabel = 'Returns';

const text = { kind: 'text', required: true, nonblank: true, max: 60 } as const;
const lines = { kind: 'list', min: 2, max: 6, required: true, item: text } as const;

export const definition: SceneDefinition<CallStackData> = {
  descriptor: {
    id: 'call-stack',
    name: 'Call stack',
    family: 'code-and-ai',
    question: 'Who calls whom, and how does it unwind?',
    use: 'To follow nested calls as frames are pushed and values collect beneath the Returns heading.',
    avoid: 'For one function executing (trace) or a static hierarchy (tree).',
    fields: {
      code: { ...lines, item: { ...text, target: { pattern: 'c{i}', slot: 'text' } } },
      frames: { ...lines, item: { ...text, target: { pattern: 'f{i}', slot: 'label' } } },
      stackTitle: { ...text, target: { pattern: 'sh', slot: 'text' } },
      returns: { kind: 'list', min: 1, max: 5, required: true, item: text },
      returnsLabel: {
        kind: 'text',
        nonblank: true,
        max: 60,
        target: { pattern: 'returns-heading', slot: 'text' },
      },
      result: { ...text, target: { pattern: 'res', slot: 'text' } },
    },
    rules: [
      {
        kind: 'list-length-offset',
        path: 'returns',
        source: 'frames',
        offset: -1,
        code: 'return-count',
        message: 'needs one return per non-root frame',
      },
    ],
    parts: [
      { pattern: 'code' },
      { pattern: 'sh' },
      { pattern: 'res' },
      { pattern: 'returns-heading' },
      { pattern: 'c{i}', list: 'code' },
      { pattern: 'f{i}', list: 'frames' },
      { pattern: 'r{i}', list: 'returns' },
      ...[1, 2, 3, 4, 5].flatMap((depth) => [
        { pattern: `p${String(depth)}` },
        { pattern: `k${String(depth)}` },
      ]),
    ],
    schedule: {
      profile: {
        duration: 9,
        steps: [
          [0, 'main calls factorial(3): a frame is pushed.'],
          [2, 'factorial(3) needs factorial(2), which needs factorial(1).'],
          [4.2, 'factorial(1) is the base case: it returns 1.'],
          [6, 'Each return pops a frame and multiplies: 2, then 6.'],
        ],
      },
    },
  },
  build(stage, data) {
    const top = data.frames.length - 1;
    const frameGap = Math.min(56, Math.floor(252 / data.frames.length));
    const frameHeight = frameGap - 10;
    const y = (index: number) => 310 - (index + 1) * frameGap;
    const frameId = (index: number) => `f${String(index)}`;
    const codeGap = Math.min(32, 96 / (data.code.length - 1));
    stage.box({
      id: 'code',
      x: 20,
      y: 60,
      width: 300,
      height: 160,
      radius: 12,
      fill: 'node-muted',
    });
    data.code.forEach((code, index) => {
      const indent = Math.min(4, code.length - code.trimStart().length) * 8;
      stage.text({
        id: `c${String(index)}`,
        x: 36 + indent,
        y: 98 + index * codeGap,
        width: 270 - indent,
        text: code.trimStart(),
        family: 'mono',
        size: 12.5,
        weight: 500,
        anchor: 'start',
      });
    });
    data.frames.forEach((label, index) => {
      stage.box({
        id: frameId(index),
        x: 350,
        y: y(index),
        width: 250,
        height: frameHeight,
        label,
        labelFamily: 'mono',
        labelSize: 15,
        hidden: true,
      });
    });
    stage.text({
      id: 'sh',
      x: 475,
      y: 330,
      width: 250,
      size: 13,
      weight: 500,
      ink: 'ink-muted',
      text: data.stackTitle,
    });
    stage.text({
      id: 'res',
      x: 475,
      y: 40,
      width: 250,
      size: 16,
      ink: 'accent-text',
      text: data.result,
      hidden: true,
    });
    stage.appear(0.2, 'f0');
    stage.appear(1, 'f1');
    const recursiveLine = `c${String(Math.min(2, data.code.length - 1))}`;
    stage.highlight(1, recursiveLine, { duration: 0.3 });
    data.frames.slice(2).forEach((_, index) => {
      const delay = Math.min(0.8, 1.4 / Math.max(1, top - 2));
      stage.appear(2.2 + index * delay, frameId(index + 2));
    });
    stage.unhl(3.8, recursiveLine);
    const baseLine = 'c1';
    stage.highlight(4.3, [frameId(top), baseLine]);
    stage.unhl(5.6, baseLine);

    const cadence = top <= 3 ? 1.2 : 2.35 / (top - 1);
    const travel = top <= 3 ? 0.7 : 0.42;
    const pop = top <= 3 ? 0.4 : 0.24;
    stage.text({
      id: 'returns-heading',
      text: data.returnsLabel ?? defaultReturnsLabel,
      x: 36,
      y: 242,
      width: 268,
      size: 13,
      weight: 500,
      ink: 'ink-muted',
      anchor: 'start',
      fit: 'shrink',
      hidden: true,
    });
    data.returns.forEach((label, index) => {
      const depth = top - index;
      const t = index === 0 ? 4.8 : 6.1 + (index - 1) * cadence;
      const id = `k${String(depth)}`;
      const path = `p${String(depth)}`;
      stage.path({
        id: path,
        d: `M560 ${String(y(depth) + frameHeight / 2)}V${String(y(depth - 1) + frameHeight / 2)}`,
      });
      const field = captureTextLayout ? { sourcePath: `data.returns[${String(index)}]` } : {};
      stage.token({ id, label, ...field });
      stage.travel(t, id, path, { duration: index === 0 ? 0.7 : travel, fade: true });
      const exit = t + (index === 0 ? 0.7 : travel);
      const receipt = `r${String(index)}`;
      stage.text({
        id: receipt,
        text: label,
        ...field,
        x: 36,
        y: 262 + index * 19,
        width: 268,
        family: 'mono',
        size: 13,
        anchor: 'start',
        hidden: true,
      });
      stage.appear(exit, index === 0 ? ['returns-heading', receipt] : receipt, {
        rise: 0,
        duration: 0,
      });
      stage.move(exit, frameId(depth), { x: 0, y: -16, duration: index === 0 ? 0.4 : pop });
      stage.exit(exit, frameId(depth), { duration: index === 0 ? 0.4 : pop });
    });

    const reveal = top === 4 || top === 5 ? 8.44 : top === 3 ? 8.3 : top === 2 ? 7.15 : 6.3;
    stage.highlight(reveal, 'f0');
    stage.appear(reveal, 'res', { rise: 0 });
  },
};
