import type { SceneDefinition } from '../engine/stage.js';

interface AgentsData {
  readonly chart: string;
  readonly legend: readonly string[];
  readonly note?: string;
}

interface Agent {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  contactTime: number;
}

const namespace = 'http://www.w3.org/2000/svg';
const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const statePaint = ['series-1', 'negative', 'series-4'] as const;
const stateGlyph = ['', 'M-2.5 0H2.5', 'M-2 -2L2 2M-2 2L2 -2'] as const;
const xMin = 44;
const xMax = 376;
const yMin = 44;
const yMax = 316;
const radius = 5;
const modelDuration = 9.8;
const finalCue = 6.2;
const recovery = 2.6;
const dt = 1 / 30;

/** Reflect a moving point at both walls, including after several bounces. */
function reflect(value: number, min: number, max: number): number {
  const width = max - min;
  const period = 2 * width;
  const offset = (((value - min) % period) + period) % period;
  return min + Math.min(offset, period - offset);
}

function position(agent: Agent, time: number) {
  return {
    x: reflect(agent.x + agent.vx * time, xMin + radius, xMax - radius),
    y: reflect(agent.y + agent.vy * time, yMin + radius, yMax - radius),
  };
}

function state(agent: Agent, time: number): 0 | 1 | 2 {
  if (time >= agent.contactTime + recovery) return 2;
  return time >= agent.contactTime ? 1 : 0;
}

function agentMark(document: Document) {
  const group = document.createElementNS(namespace, 'g');
  const dot = document.createElementNS(namespace, 'circle');
  dot.setAttribute('r', String(radius));
  const glyph = document.createElementNS(namespace, 'path');
  glyph.style.fill = 'none';
  glyph.style.stroke = 'var(--_scene-on-ink)';
  glyph.style.strokeWidth = 'var(--_scene-stroke-connector)';
  group.append(dot, glyph);
  return { group, dot, glyph };
}

function paintAgent(
  { dot, glyph }: ReturnType<typeof agentMark>,
  x: number,
  y: number,
  status: number,
): void {
  const cx = x.toFixed(1);
  const cy = y.toFixed(1);
  dot.setAttribute('cx', cx);
  dot.setAttribute('cy', cy);
  dot.style.fill = `var(--_scene-${statePaint[status] ?? statePaint[0]})`;
  glyph.setAttribute('d', stateGlyph[status] ?? '');
  glyph.setAttribute('transform', `translate(${cx} ${cy})`);
}

function simulate() {
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const agents: Agent[] = Array.from({ length: 50 }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const speed = 34 + random() * 30;
    return {
      x: xMin + 8 + random() * (xMax - xMin - 16),
      y: yMin + 8 + random() * (yMax - yMin - 16),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      contactTime: index === 0 ? 1.9 : Infinity,
    };
  });
  const samples: number[] = [];
  for (let time = 0; time <= modelDuration; time += dt) {
    const positions = agents.map((agent) => position(agent, time));
    let active = 0;
    for (const [index, agent] of agents.entries()) {
      if (state(agent, time) !== 1) continue;
      active += 1;
      const origin = positions[index];
      if (!origin) continue;
      for (const [otherIndex, other] of agents.entries()) {
        const target = positions[otherIndex];
        if (!target || other.contactTime !== Infinity) continue;
        if ((origin.x - target.x) ** 2 + (origin.y - target.y) ** 2 < 144) {
          other.contactTime = time + dt;
        }
      }
    }
    samples.push(active);
  }
  const smoothed = samples.map((_, index) => {
    const window = samples.slice(Math.max(0, index - 6), index + 7);
    return window.reduce((total, count) => total + count, 0) / window.length;
  });
  const max = Math.max(...smoothed, 1);
  const segments = smoothed.flatMap((count, index) => {
    if (index % 3 !== 0) return [];
    const x = 410 + ((index * dt) / modelDuration) * 200;
    const y = 290 - (count / max) * 210;
    return [`${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`];
  });
  return { agents, segments };
}

export const definition: SceneDefinition<AgentsData> = {
  descriptor: {
    id: 'agents',
    name: 'Agent simulation',
    family: 'systems-and-chance',
    question: 'What comes out of many simple rules?',
    use: 'To show a population changing state through local interactions and the curve that emerges.',
    avoid: 'For a known formula, use Exponential. For dated events, use Timeline.',
    fields: {
      chart: { ...text, target: { pattern: 'ylab', slot: 'text' } },
      legend: {
        kind: 'list',
        min: 3,
        max: 3,
        required: true,
        item: { ...text, target: { pattern: 'lg{i}', slot: 'text' } },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      ...['enclosure', 'sim', 'axes', 'curve', 'ylab', 'note'].map((pattern) => ({ pattern })),
      { pattern: 'lg{i}', list: 'legend' },
      { pattern: 'lgd{i}', list: 'legend' },
    ],
    schedule: {
      profile: {
        duration: 9.2,
        steps: [
          [0, 'Fifty people move at random.'],
          [1.8, 'One gets infected...'],
          [3.4, '...every contact passes it on and the curve shoots up...'],
          [finalCue, '...until few people are left to infect.'],
        ],
      },
    },
  },
  build(stage, data, schedule) {
    const { agents, segments } = simulate();
    const modelTime = (time: number) =>
      time <= finalCue
        ? time
        : finalCue +
          ((time - finalCue) / (schedule.duration - finalCue)) * (modelDuration - finalCue);
    stage.box({ id: 'enclosure', x: xMin, y: yMin, width: xMax - xMin, height: yMax - yMin });
    const marks: ReturnType<typeof agentMark>[] = [];
    stage.custom(
      'sim',
      (document) => {
        const group = document.createElementNS(namespace, 'g');
        agents.forEach(() => {
          const mark = agentMark(document);
          group.append(mark.group);
          marks.push(mark);
        });
        return group;
      },
      {},
      (_write, _frame, seconds) => {
        const time = modelTime(seconds);
        marks.forEach((mark, index) => {
          const agent = agents[index];
          if (!agent) return;
          const { x, y } = position(agent, time);
          paintAgent(mark, x, y, state(agent, time));
        });
      },
    );
    stage.line({ id: 'axes', d: 'M410 60V300H610', weight: 1.25 });
    stage.custom(
      'curve',
      (document) => {
        const path = document.createElementNS(namespace, 'path');
        path.style.fill = 'none';
        path.style.stroke = 'var(--_scene-negative)';
        path.style.strokeWidth = 'calc(var(--_scene-stroke-connector) * 1.666667)';
        path.style.strokeLinejoin = 'round';
        return path;
      },
      {},
      (write, _frame, seconds) => {
        const last = Math.floor(modelTime(seconds) / (3 * dt));
        write('d', segments.slice(0, last + 1).join(''));
      },
    );
    stage.text({
      id: 'ylab',
      x: 420,
      y: 54,
      width: 190,
      height: 24,
      text: data.chart,
      size: 13,
      weight: 500,
      ink: 'ink-muted',
      anchor: 'start',
    });
    const legendX = [52, 130, 238];
    data.legend.forEach((label, index) => {
      const x = legendX[index] ?? 52;
      stage.custom(
        `lgd${String(index)}`,
        (document) => {
          const mark = agentMark(document);
          paintAgent(mark, x, 334, index);
          return mark.group;
        },
        {},
        () => undefined,
      );
      stage.text({
        id: `lg${String(index)}`,
        x: x + 10,
        y: 339,
        width: (legendX[index + 1] ?? xMax) - x - 16,
        height: 17,
        text: label,
        size: 12.5,
        weight: 500,
        ink: 'ink-muted',
        anchor: 'start',
      });
    });
    const note = data.note;
    if (note?.trim()) {
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          width: 234,
          height: 16,
          text: note,
          size: 12,
          weight: 450,
          ink: 'ink-subtle',
          anchor: 'end',
        });
      });
    }
  },
};
