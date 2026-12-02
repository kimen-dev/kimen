import { type SceneField, statedRate } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

export interface StockFlowData {
  readonly inflow: string;
  readonly outflow: string;
  readonly outflowAfter: string;
  readonly level: string;
}

const label = {
  kind: 'text',
  required: true,
  min: 1,
  max: 60,
  nonblank: true,
} satisfies SceneField;

export const definition: SceneDefinition<StockFlowData> = {
  descriptor: {
    id: 'stock-flow',
    name: 'Stock and flow',
    family: 'mechanisms',
    question: 'Why does it pile up or drain?',
    use: 'To explain a stock that rises and then drains as its inflow and outflow change.',
    avoid: 'For an ordered process or an amount with no rates.',
    fields: {
      inflow: { ...label, target: { pattern: 'il', slot: 'text' } },
      outflow: { ...label, target: { pattern: 'ol', slot: 'text' } },
      outflowAfter: { ...label, target: { pattern: 'ol2', slot: 'text' } },
      level: { ...label, template: '{n}', target: { pattern: 'q', slot: 'number' } },
    },
    rules: [
      {
        kind: 'stock-balance',
        source: 'inflow',
        before: 'outflow',
        path: 'outflowAfter',
        code: 'stock-balance',
        message: 'must exceed the inflow, with the initial outflow below the inflow',
      },
    ],
    parts: ['in', 'out', 'tank', 'lvl', 'il', 'ol', 'ol2', 'q', 'increase', 'decrease'].map(
      (pattern) => ({ pattern }),
    ),
    schedule: {
      profile: {
        duration: 8.2,
        steps: [
          [0, 'A queue is a stock: requests come in and leave served.'],
          [2.4, 'If more come in than go out, the queue grows.'],
          [5.2, 'With more capacity going out, it drains.'],
        ],
      },
    },
  },
  build(stage, data) {
    const incoming = statedRate(data.inflow)?.value ?? 0;
    const outgoing = statedRate(data.outflow)?.value ?? 0;
    const increased = statedRate(data.outflowAfter)?.value ?? 0;
    const start = 0.4 * incoming;
    const peak = start + (incoming - outgoing) * 3.5;
    const end = Math.max(0, peak - (increased - incoming) * 3.25);
    const height = (value: number) => (184 * 0.75 * value) / peak;
    const fill = (t: number, value: number, duration: number) =>
      stage.morph(t, 'lvl', { y: 283 - height(value), height: height(value) }, { duration });
    stage.line({ id: 'in', d: 'M70 70H320V96', weight: 10, hidden: true });
    stage.line({ id: 'out', d: 'M392 268H590', weight: 10, hidden: true });
    stage.box({ id: 'tank', x: 250, y: 96, width: 140, height: 190 });
    stage.rect({ id: 'lvl', x: 253, y: 283, width: 134, height: 0, radius: 7, ink: 'series-4' });
    stage.text({
      id: 'il',
      x: 70,
      y: 52,
      width: 250,
      height: 21,
      size: 14,
      anchor: 'start',
      text: data.inflow,
      hidden: true,
    });
    stage.text({
      id: 'ol',
      x: 590,
      y: 250,
      width: 194,
      height: 21,
      size: 14,
      anchor: 'end',
      text: data.outflow,
      hidden: true,
    });
    stage.text({
      id: 'ol2',
      x: 590,
      y: 250,
      width: 194,
      height: 21,
      size: 14,
      anchor: 'end',
      ink: 'accent-text',
      text: data.outflowAfter,
      hidden: true,
    });
    stage.num({
      id: 'q',
      x: 410,
      y: 160,
      width: 216,
      height: 24,
      size: 15,
      weight: 600,
      anchor: 'start',
      value: start,
      template: data.level,
      trimLabel: true,
      hidden: true,
    });
    stage.text({
      id: 'increase',
      x: 419,
      y: 184,
      width: 18,
      height: 22,
      size: 16,
      text: '+',
      hidden: true,
    });
    stage.text({
      id: 'decrease',
      x: 419,
      y: 184,
      width: 18,
      height: 22,
      size: 16,
      text: '−',
      hidden: true,
    });

    const particles = (rate: number) => Math.min(16, Math.max(1, Math.round(rate * 0.65)));
    stage.draw(0.1, ['in', 'out'], { duration: 0.6 });
    stage.appear(0.4, ['il', 'ol', 'q'], { stagger: 0.1, rise: 0 });
    fill(0.3, start, 0.5);
    stage.stream(0.6, 'in', {
      duration: 7.6,
      count: particles(incoming),
      period: 1.4,
      radius: 4,
      continuous: true,
    });
    if (outgoing > 0)
      stage.stream(0.6, 'out', {
        duration: 4.6,
        count: particles(outgoing),
        period: 1.4,
        radius: 4,
        continuous: true,
      });
    fill(2.5, peak, 2.4);
    stage.count(2.5, 'q', peak, { duration: 2.4 });
    stage.highlight(3.5, 'q');
    stage.appear(3.5, 'increase', { duration: 0.4, rise: 0 });
    stage.exit(5.2, ['ol', 'increase'], { duration: 0.2 });
    stage.appear(5.3, ['ol2', 'decrease'], { rise: 0 });
    stage.stream(5.3, 'out', {
      duration: 2.9,
      count: particles(increased),
      period: 1.4,
      radius: 4,
      continuous: true,
    });
    stage.unhl(5.3, 'q');
    fill(5.4, end, 2.6);
    stage.count(5.4, 'q', end, { duration: 2.6 });
    stage.good(7.8, ['q', 'decrease']);
  },
};
