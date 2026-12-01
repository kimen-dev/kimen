import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface StatesData {
  readonly states: readonly string[];
  readonly events: readonly string[];
  readonly exit: string;
  readonly exitEvent: string;
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;

function timing(duration: number, starts: readonly number[]): Schedule {
  return {
    duration,
    steps: starts.map((start, index) => [
      start,
      index === 0
        ? 'Start in the first state.'
        : index === starts.length - 1
          ? 'One state stays active.'
          : 'An event changes the active state.',
    ]),
  };
}

const horizontal = (from: number, to: number) => `M${String(from)} 145H${String(to)}`;

export const definition: SceneDefinition<StatesData> = {
  descriptor: {
    id: 'states',
    name: 'States',
    family: 'time-and-change',
    question: 'What states can it be in, and what moves it?',
    use: 'To explain named states, the events that change the active state and one possible exit.',
    avoid: 'For steps that always happen in order or for branching decisions.',
    fields: {
      states: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...text, target: { pattern: 's{i}', slot: 'label' } },
      },
      events: {
        kind: 'list',
        min: 1,
        max: 5,
        required: true,
        item: { ...text, target: { pattern: 'e{i}', slot: 'text' } },
      },
      exit: { ...text, target: { pattern: 'sc', slot: 'label' } },
      exitEvent: { ...text, target: { pattern: 'ec', slot: 'text' } },
    },
    rules: [
      {
        kind: 'list-length-offset',
        path: 'events',
        source: 'states',
        offset: -1,
        code: 'event-count',
        message: 'needs one event per adjacent pair of states',
      },
    ],
    parts: [
      { pattern: 's{i}', list: 'states' },
      { pattern: 'e{i}', list: 'events' },
      { pattern: 'a{i}', list: 'events' },
      ...['sc', 'c0', 'c1', 'ec', 'tk'].map((pattern) => ({ pattern })),
    ],
    schedule: {
      list: 'states',
      profiles: {
        2: timing(6, [0, 2.2, 4.1]),
        3: timing(7.8, [0, 2.2, 4, 5.8]),
        4: {
          duration: 9.6,
          steps: [
            [0, 'An order goes through several states.'],
            [2.2, 'On payment, it moves from Created to Paid.'],
            [4, 'Leaving the warehouse, to Shipped.'],
            [5.8, 'And on arrival, to Delivered.'],
            [7.6, 'Only one state is active at a time.'],
          ],
        },
        5: timing(10.7, [0, 2, 3.7, 5.4, 7.1, 8.8]),
        6: timing(11, [0, 2, 3.7, 5.4, 7.1, 9.1]),
      },
    },
  },
  build(stage, data, schedule) {
    const count = data.states.length;
    const gap = count <= 4 ? 37 : 22;
    const width = count <= 4 ? 118 : (583 - (count - 1) * gap) / count;
    const stride = width + gap;
    const x = (index: number) => (643 - width - (count - 1) * stride) / 2 + index * stride;
    const center = (index: number) => x(index) + width / 2;
    const nodeIds = data.states.map((label, index) => {
      const id = `s${String(index)}`;
      stage.box({
        id,
        x: x(index),
        y: 120,
        width,
        height: 50,
        label,
        labelSize: 15,
        outline: 'connector',
        hidden: true,
      });
      return id;
    });
    const branchX = center(0) + 61;
    stage.box({
      id: 'sc',
      x: branchX,
      y: 250,
      width: 118,
      height: 46,
      label: data.exit,
      labelSize: 15,
      outline: 'connector',
      hidden: true,
    });
    stage.token({ id: 'tk', ink: 'mark' });
    const arrows: string[] = [];
    const eventIds: string[] = [];
    data.events.forEach((text, index) => {
      const arrow = `a${String(index)}`;
      const event = `e${String(index)}`;
      const start = x(index) + width;
      const end = x(index + 1);
      stage.line({ id: arrow, d: horizontal(start, end), arrow: true, hidden: true });
      stage.text({
        id: event,
        x: (start + end) / 2,
        y: 108,
        text,
        width: stride - 12,
        size: 13,
        ink: 'ink-muted',
        hidden: true,
      });
      arrows.push(arrow);
      eventIds.push(event);
      const cue = count === 6 && index === 4 ? 4 : index + 1;
      const t = (schedule.steps[cue]?.[0] ?? 0) + (count === 6 && index === 4 ? 0.85 : 0.1);
      stage.travel(t, 'tk', arrow, { duration: 0.7, fade: true });
      stage.unhl(t + 0.6, `s${String(index)}`, { duration: 0 });
      stage.highlight(t + 0.6, `s${String(index + 1)}`, { duration: 0 });
    });
    stage.line({
      id: 'c0',
      d: `M${String(center(0))} 170V273H${String(branchX)}`,
      arrow: true,
      dashed: true,
      hidden: true,
    });
    stage.line({
      id: 'c1',
      d: `M${String(center(1))} 170V250`,
      arrow: true,
      dashed: true,
      hidden: true,
    });
    stage.text({
      id: 'ec',
      x: center(0) + 9,
      y: 236,
      text: data.exitEvent,
      width: stride - 22,
      size: 13,
      ink: 'ink-muted',
      anchor: 'start',
      hidden: true,
    });
    stage.appear(0.2, [...nodeIds, 'sc'], { stagger: 0.12 });
    stage.draw(0.8, [...arrows, 'c0', 'c1'], { stagger: 0.1, duration: 0.5 });
    stage.appear(1.2, [...eventIds, 'ec'], { stagger: 0.06, duration: 0.45, rise: 0 });
    stage.highlight(1.4, 's0');
    stage.focus((schedule.steps.at(-1)?.[0] ?? 0) + 0.1, `s${String(count - 1)}`);
  },
};
