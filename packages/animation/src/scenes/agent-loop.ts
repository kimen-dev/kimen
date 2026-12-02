import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface AgentLoopData {
  readonly ask: string;
  readonly model: string;
  readonly tool: string;
  readonly callTitle: string;
  readonly call: string;
  readonly resultTitle: string;
  readonly result: string;
  readonly answer: string;
  readonly verbs: readonly [string, string];
  readonly note?: string;
}

const text = { kind: 'text', required: true, nonblank: true, max: 60 } as const;

export const definition: SceneDefinition<AgentLoopData> = {
  descriptor: {
    id: 'agent-loop',
    name: 'Agent loop',
    family: 'code-and-ai',
    question: 'How does an agent use tools?',
    use: 'To explain one request, tool call, result and answer grounded in that result.',
    avoid: 'For next-token selection (token-stream) or a two-party exchange (exchange).',
    fields: {
      ask: { ...text, target: { pattern: 'u', slot: 'label' } },
      model: { ...text, target: { pattern: 'mo', slot: 'label' } },
      tool: { ...text, target: { pattern: 'to', slot: 'label' } },
      callTitle: { ...text, target: { pattern: 'cl', slot: 'text' } },
      call: { ...text, target: { pattern: 'call', slot: 'label' } },
      resultTitle: { ...text, target: { pattern: 'rl', slot: 'text' } },
      result: { ...text, target: { pattern: 'res', slot: 'label' } },
      answer: { ...text, target: { pattern: 'anst', slot: 'text' } },
      verbs: { kind: 'list', min: 2, max: 2, item: text, required: true },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      'u',
      'cl',
      'call',
      'rl',
      'res',
      'ans',
      'anst',
      'mo',
      'to',
      'dn',
      'up',
      'cl2',
      'rl2',
      'tk',
      'note',
    ].map((pattern) => ({ pattern })),
    schedule: {
      profile: {
        duration: 8.6,
        steps: [
          [0, 'You ask the agent for something.'],
          [1.8, 'The model decides it needs a fact and calls a tool.'],
          [4, 'The tool returns the result...'],
          [6, '...and the model answers with it.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.box({
      id: 'u',
      x: 104,
      y: 30,
      width: 290,
      height: 42,
      radius: 16,
      label: data.ask,
      labelSize: 13.5,
      labelWeight: 500,
      fill: 'mark',
      hidden: true,
    });
    const title = {
      x: 40,
      width: 280,
      size: 12,
      weight: 600,
      ink: 'ink-muted',
      anchor: 'start',
      hidden: true,
    } as const;
    const payload = {
      x: 40,
      width: 280,
      height: 40,
      family: 'mono',
      weight: 450,
      fill: 'node-muted',
      hidden: true,
    } as const;
    stage.text({ ...title, id: 'cl', y: 104, text: data.callTitle });
    stage.box({ ...payload, id: 'call', y: 112, label: data.call, labelSize: 13 });
    stage.text({ ...title, id: 'rl', y: 182, text: data.resultTitle });
    stage.box({ ...payload, id: 'res', y: 190, label: data.result, labelSize: 12 });
    stage.box({ id: 'ans', x: 40, y: 254, width: 310, height: 42, radius: 16, hidden: true });
    stage.text({
      id: 'anst',
      x: 58,
      y: 280,
      width: 274,
      size: 13.5,
      weight: 500,
      text: data.answer,
      anchor: 'start',
      words: true,
      hidden: true,
    });
    stage.box({
      id: 'mo',
      x: 450,
      y: 74,
      width: 140,
      height: 46,
      label: data.model,
      labelSize: 15,
      hidden: true,
    });
    stage.box({
      id: 'to',
      x: 450,
      y: 206,
      width: 140,
      height: 46,
      label: data.tool,
      labelSize: 15,
      hidden: true,
    });
    stage.line({ id: 'dn', d: 'M490 120V206', arrow: true, hidden: true });
    stage.line({ id: 'up', d: 'M550 206V120', arrow: true, hidden: true });
    stage.text({
      id: 'cl2',
      x: 482,
      y: 168,
      width: 142,
      size: 12,
      text: data.verbs[0],
      ...(captureTextLayout ? { sourcePath: 'data.verbs[0]' } : {}),
      anchor: 'end',
      ink: 'ink-muted',
    });
    stage.text({
      id: 'rl2',
      x: 558,
      y: 168,
      width: 66,
      size: 12,
      text: data.verbs[1],
      ...(captureTextLayout ? { sourcePath: 'data.verbs[1]' } : {}),
      anchor: 'start',
      ink: 'ink-muted',
    });
    stage.token({ id: 'tk' });
    stage.onHud(() => {
      stage.text({
        id: 'note',
        x: 626,
        y: 348,
        width: 360,
        text: data.note ?? '',
        anchor: 'end',
        size: 12,
        weight: 450,
        ink: 'ink-subtle',
      });
    });
    stage.appear(0.2, 'u');
    stage.appear(0.5, ['mo', 'to'], { stagger: 0.1, rise: 0 });
    stage.draw(0.7, ['dn', 'up'], { duration: 0.5 });
    stage.highlight(1.9, 'mo');
    stage.appear(2.3, ['cl', 'call'], { stagger: 0.1 });
    stage.travel(2.5, 'tk', 'dn', { duration: 0.9, fade: true });
    stage.unhl(3.2, 'mo');
    stage.highlight(3.3, 'to');
    stage.appear(4.1, ['rl', 'res'], { stagger: 0.1 });
    stage.travel(4.2, 'tk', 'up', { duration: 0.9, fade: true });
    stage.unhl(5, 'to');
    stage.highlight(5.1, 'mo');
    stage.appear(6.1, 'ans', { rise: 0 });
    stage.write(6.2, 'anst', { duration: 1.4 });
  },
};
