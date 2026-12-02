import type { SceneDefinition } from '../engine/stage.js';

interface CausalChainData {
  readonly causes: readonly string[];
  readonly links: readonly string[];
  readonly feedback: string;
  readonly loop: string;
  readonly loopLabel: string;
}

const label = { kind: 'text', min: 1, max: 60, nonblank: true, required: true } as const;
const causeId = (index: number) => `n${String(index)}`;
const arrowId = (index: number) => `a${String(index)}`;
const signId = (index: number) => `p${String(index)}`;
const particles = Array.from({ length: 5 }, (_, index) => `feedback-${String(index)}`);

export const definition: SceneDefinition<CausalChainData> = {
  descriptor: {
    id: 'causal-chain',
    name: 'Cause and effect',
    family: 'mechanisms',
    question: 'Why does it happen?',
    use: 'To explain signed causal relationships and reinforcing or balancing feedback.',
    avoid: 'For an ordered procedure or a ring of repeated stages.',
    fields: {
      causes: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...label, target: { pattern: 'n{i}', slot: 'label' } },
      },
      links: {
        kind: 'list',
        min: 1,
        max: 5,
        required: true,
        item: { kind: 'text', enum: ['+', '−'], target: { pattern: 'p{i}', slot: 'text' } },
      },
      feedback: { ...label, target: { pattern: 'rt', slot: 'label' } },
      loop: {
        kind: 'text',
        required: true,
        enum: ['R', 'B'],
        target: { pattern: 'r', slot: 'label' },
      },
      loopLabel: { ...label, target: { pattern: 'rt-label', slot: 'text' } },
    },
    parts: [
      { pattern: 'n{i}', list: 'causes' },
      { pattern: 'a{i}', list: 'causes', offset: -1 },
      { pattern: 'p{i}', list: 'links' },
      ...['rt', 'l1', 'l2', 'r', 'rt-label', 'lp', ...particles].map((pattern) => ({ pattern })),
    ],
    rules: [
      {
        kind: 'list-length-offset',
        path: 'links',
        source: 'causes',
        offset: -1,
        code: 'link-count',
        message: 'needs one sign between each pair of causes',
      },
    ],
    schedule: {
      profile: {
        duration: 10.4,
        steps: [
          [0, 'A chain of causes.'],
          [2.2, 'More users make more requests, which fill the queue...'],
          [5, '...and latency goes up.'],
          [7.4, 'If users retry, the effect feeds itself: it is a loop.'],
        ],
      },
    },
  },
  build(stage, data) {
    const count = data.causes.length;
    const gap = 26;
    const width = Math.min(128, (590 - gap * (count - 1)) / count);
    const left = 315 - (width * count + gap * (count - 1)) / 2;
    const centers: number[] = [];
    data.causes.forEach((text, index) => {
      const x = left + index * (width + gap);
      stage.box({
        id: causeId(index),
        x,
        y: 108,
        width,
        height: 56,
        label: text,
        labelScale: 15 / 16,
        hidden: true,
      });
      centers.push(x + width / 2);
    });
    data.links.forEach((sign, index) => {
      const from = (centers[index] ?? 0) + width / 2;
      const to = from + gap;
      stage.line({
        id: arrowId(index),
        d: `M${String(from)} 136H${String(to)}`,
        arrow: true,
        hidden: true,
      });
      stage.text({
        id: signId(index),
        x: (from + to) / 2,
        y: 124,
        text: sign,
        width: gap,
        size: 15,
        ink: 'ink-muted',
        hidden: true,
      });
    });
    const last = centers.at(-1) ?? 0;
    const target = count === 2 ? 0 : 1;
    const first = centers[target] ?? 0;
    const middle = (last + first) / 2;
    const boxWidth = Math.min(128, last - first - 40);
    stage.box({
      id: 'rt',
      x: middle - boxWidth / 2,
      y: 246,
      width: boxWidth,
      height: 46,
      label: data.feedback,
      labelScale: 15 / 16,
      hidden: true,
    });
    stage.line({
      id: 'l1',
      d: `M${String(last)} 164V269H${String(middle + boxWidth / 2)}`,
      arrow: true,
      hidden: true,
    });
    stage.line({
      id: 'l2',
      d: `M${String(middle - boxWidth / 2)} 269H${String(first)}V164`,
      arrow: true,
      hidden: true,
    });
    stage.box({
      id: 'r',
      x: middle - 20,
      y: 190,
      width: 40,
      height: 34,
      radius: 17,
      label: data.loop,
      labelScale: 15 / 16,
      hidden: true,
    });
    stage.text({
      id: 'rt-label',
      x: middle,
      y: 238,
      text: data.loopLabel,
      width: 152,
      size: 12,
      weight: 500,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.path({ id: 'lp', d: `M${String(last)} 164V269H${String(first)}V164` });
    particles.forEach((id) => {
      stage.token({ id, radius: 4.5 });
    });

    stage.appear(
      0.2,
      data.causes.map((_, index) => causeId(index)),
      { stagger: 0.14 },
    );
    stage.draw(
      0.9,
      data.links.map((_, index) => arrowId(index)),
      { stagger: 0.14, duration: 0.4 },
    );
    stage.appear(
      1.2,
      data.links.map((_, index) => signId(index)),
      { rise: 0 },
    );
    const beat = count === 4 ? 0.75 : Math.min(0.75, 2.45 / (count - 1));
    data.causes.forEach((_, index) => {
      const time = 2.3 + index * beat;
      stage.highlight(time, causeId(index), { duration: 0.25 });
      if (index < count - 1) {
        stage.highlight(time + beat * 0.46, arrowId(index), { duration: 0.2 });
        stage.unhl(time + beat, [causeId(index), arrowId(index)], { duration: 0.25 });
      }
    });
    stage.appear(7.5, 'rt');
    stage.draw(7.6, ['l1', 'l2'], { stagger: 0.3, duration: 0.6 });
    stage.appear(8.2, ['r', 'rt-label'], { rise: 0 });
    stage.unhl(8.2, causeId(count - 1));
    stage.highlight(8.2, ['l1', 'l2', 'rt', causeId(target)]);
    particles.forEach((id, index) => {
      stage.travel(8.3 + index * 0.14, id, 'lp', { duration: 1.4, fade: true });
    });
  },
};
