import { captureTextLayout } from '../engine/text-layout.js';
import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface ExchangeData {
  readonly actors: readonly { readonly label: string; readonly note?: string }[];
  readonly messages: readonly string[];
}

const label = { kind: 'text', min: 1, max: 60, nonblank: true, required: true } as const;
const pathId = (index: number) => `m${String(index + 1)}`;
const actorId = (index: number) => `a${String(index)}`;
const lifelineId = (index: number) => `v${String(index)}`;
const routes = [
  [1, 2],
  [0, 2],
  [2, 1],
] as const;

function timing(duration: number, starts: readonly number[]): Schedule {
  return {
    duration,
    steps: starts.map((time, index) => [
      time,
      index === 0
        ? 'Introduce the actors.'
        : index === 5 && starts.length === 6
          ? 'The exchange closes with its final messages.'
          : 'Follow the next message.',
    ]),
  };
}

export const definition: SceneDefinition<ExchangeData> = {
  descriptor: {
    id: 'exchange',
    name: 'Exchange',
    family: 'mechanisms',
    question: 'Who sends what to whom, and in what order?',
    use: 'To narrate messages between two or three actors along fixed lifelines.',
    avoid: 'For a single actor progressing through steps or an exchange with arbitrary routes.',
    fields: {
      actors: {
        kind: 'list',
        min: 2,
        max: 3,
        required: true,
        item: {
          kind: 'object',
          fields: {
            label: { ...label, target: { pattern: 'a{i}', slot: 'label' } },
            note: { kind: 'text', max: 60, target: { pattern: 'a{i}', slot: 'note' } },
          },
        },
      },
      messages: { kind: 'list', min: 2, max: 6, required: true, item: label },
    },
    parts: [
      { pattern: 'a{i}', list: 'actors' },
      { pattern: 'v{i}', list: 'actors' },
      ...Array.from({ length: 6 }, (_, index) => [
        { pattern: pathId(index) },
        { pattern: `${pathId(index)}t` },
      ]).flat(),
      { pattern: 'tk' },
    ],
    schedule: {
      list: 'messages',
      profiles: {
        2: timing(6.4, [0, 2.2, 4.4]),
        3: {
          duration: 8.8,
          steps: [
            [0, 'Three actors: you, the app and the authorization server.'],
            [2.2, 'The app never asks for your password: it sends you to the server.'],
            [4.4, 'Only there do you sign in.'],
            [6.4, 'In the end, the app gets a token with limited permissions.'],
          ],
        },
        4: timing(9.4, [0, 2.2, 4, 5.8, 7.6]),
        5: timing(10.2, [0, 1.9, 3.5, 5.1, 6.7, 8.3]),
        6: timing(10.8, [0, 1.9, 3.5, 5.1, 6.7, 8.3]),
      },
    },
  },
  build(stage, data, schedule) {
    const count = data.messages.length;
    const centers = data.actors.length === 2 ? [180, 460] : [110, 320, 530];
    const actors: string[] = [];
    const lifelines: string[] = [];
    for (const [index, actor] of data.actors.entries()) {
      const x = centers[index] ?? 320;
      const id = actorId(index);
      const lifeline = lifelineId(index);
      stage.box({
        id,
        x: x - 80,
        y: 22,
        width: 160,
        height: 50,
        label: actor.label,
        ...(actor.note?.trim() ? { note: actor.note } : {}),
        hidden: true,
      });
      stage.line({
        id: lifeline,
        d: `M${String(x)} 72V336`,
        dashed: true,
        weight: 1.25,
        hidden: true,
      });
      actors.push(id);
      lifelines.push(lifeline);
    }
    const stride = count <= 4 ? 62 : 42;
    const top = count <= 4 ? 130 : 112;
    const receivers: string[] = [];
    data.messages.forEach((text, index) => {
      const [from, to] =
        centers.length === 2 ? [index % 2, 1 - (index % 2)] : (routes[index % 3] ?? routes[0]);
      const first = centers[from] ?? 0;
      const second = centers[to] ?? 0;
      const y = top + index * stride;
      const id = pathId(index);
      const shifted = Math.abs(to - from) === 2;
      stage.line({
        id,
        d: `M${String(first)} ${String(y)}H${String(second)}`,
        arrow: true,
        weight: 1.75,
        hidden: true,
      });
      stage.text({
        id: `${id}t`,
        ...(captureTextLayout ? { sourcePath: `data.messages[${String(index)}]` } : {}),
        x: (first + second) / 2 + (shifted ? 60 : 0),
        y: y - 10,
        text,
        width: shifted ? 118 : Math.abs(second - first) - 24,
        height: 25,
        size: 14,
        hidden: true,
      });
      receivers.push(actorId(to));
    });
    stage.token({ id: 'tk' });
    stage.appear(0.2, actors, { stagger: 0.15 });
    stage.draw(0.7, lifelines, { stagger: 0.1 });
    data.messages.forEach((_, index) => {
      const grouped = count === 6 && index >= 4;
      const cue = schedule.steps[Math.min(index + 1, schedule.steps.length - 1)]?.[0] ?? 0;
      const time = cue + (grouped && index === 5 ? 1.15 : 0.1);
      const id = pathId(index);
      const text = `${id}t`;
      const receiver = receivers[index] ?? '';
      const duration = grouped ? 0.75 : 1;
      stage.draw(time, id, { duration });
      stage.travel(time, 'tk', id, { duration, fade: true });
      stage.appear(time + 0.4, text, { rise: 0 });
      stage.highlight(time, [id, text], { duration: 0.2 });
      stage.unhl(time + (count === 3 ? 1.8 : 0.94), [id, text], {
        duration: count === 3 ? 0.4 : 0.18,
      });
      if (index >= count - 2) {
        stage.highlight(time + duration - (count === 3 && index === 2 ? 0.1 : 0.2), receiver);
        if (index < count - 1 && receiver !== receivers[index + 1])
          stage.unhl(
            grouped ? cue + 1.15 : (schedule.steps.at(-1)?.[0] ?? schedule.duration),
            receiver,
          );
      }
    });
  },
};
