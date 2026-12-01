import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface TimelineData {
  readonly ticks: readonly string[];
  readonly era: string;
  readonly events: readonly { readonly year: string; readonly label: string }[];
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;

function timing(duration: number, starts: readonly number[]): Schedule {
  return {
    duration,
    steps: starts.map((start, index) => [
      start,
      index === 0
        ? 'Read from the beginning of the timeline.'
        : 'The playhead reaches the next milestones.',
    ]),
  };
}

const batches: Readonly<Record<number, readonly number[]>> = {
  2: [1, 1],
  3: [1, 2],
  4: [1, 2, 1],
  5: [2, 2, 1],
  6: [2, 2, 2],
};
const cardCues = [2.2, 3.25, 5.55, 5.95, 7.9];

/** Keep the authored positions until labels would compete for the same space. */
function labelPositions(positions: readonly number[], gap: number, limit: number): number[] {
  return positions.reduce<number[]>((result, x, index) => {
    const right = limit - (positions.length - index - 1) * gap;
    result.push(Math.max((result.at(-1) ?? gap / 2 - gap) + gap, Math.min(right, x)));
    return result;
  }, []);
}

export const definition: SceneDefinition<TimelineData> = {
  descriptor: {
    id: 'timeline',
    name: 'Timeline',
    family: 'time-and-change',
    question: 'When did it happen?',
    use: 'To explain dated events on a linear axis with a moving playhead and a named era.',
    avoid: 'For steps without dates or for values measured over time.',
    fields: {
      ticks: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...text, target: { pattern: 'y{i}', slot: 'text' } },
      },
      era: { ...text, target: { pattern: 'era-t', slot: 'text' } },
      events: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            year: { ...text, target: { pattern: 'date{i}', slot: 'text' } },
            label: { ...text, target: { pattern: 'event{i}', slot: 'text' } },
          },
        },
      },
    },
    quantityRules: [
      {
        kind: 'increasing-years',
        path: 'ticks',
        code: 'tick-order',
        message: 'must be later than the previous tick year',
      },
      {
        kind: 'increasing-years',
        path: 'events',
        field: 'year',
        code: 'event-order',
        message: 'must be later than the previous event year',
      },
    ],
    parts: [
      ...['y{i}', 'tick{i}'].map((pattern) => ({ pattern, list: 'ticks' })),
      ...['m{i}', 'k{i}', 'date{i}', 'event{i}'].map((pattern) => ({ pattern, list: 'events' })),
      ...['ax', 'era', 'era-t', 'era-leader', 'ph'].map((pattern) => ({ pattern })),
    ],
    schedule: {
      list: 'events',
      profiles: {
        2: timing(6.6, [0, 2, 4.3]),
        3: timing(7.4, [0, 2, 4.5]),
        4: timing(9, [0, 2, 4.4, 6.8]),
        5: {
          duration: 9.2,
          steps: [
            [0, 'A timeline: the playhead moves year by year.'],
            [2, '1991: the first website. 1995: JavaScript arrives.'],
            [4.4, '2005: Ajax. 2007: the iPhone opens the mobile web.'],
            [6.8, '2014: HTML5 becomes a W3C recommendation.'],
          ],
        },
        6: timing(9.4, [0, 2, 4.4, 6.8]),
      },
    },
  },
  build(stage, data, schedule) {
    const years = data.events.map(({ year }) => Number(year));
    const ticks = data.ticks.map(Number);
    const first = Math.min(...years, ...ticks);
    const span = Math.max(...years, ...ticks) - first;
    const padding = Math.max(2, span / 12);
    const x = (year: number) => 50 + (year - first) * (550 / (span + padding));
    const count = years.length;
    const eventXs = years.map(x);
    const tickAnchors = ticks.map(x);
    const tickXs = labelPositions(tickAnchors, 76, 596);
    const above = labelPositions(
      eventXs.filter((_, index) => index % 2 === 0),
      120,
      578,
    );
    const below = labelPositions(
      eventXs.filter((_, index) => index % 2 !== 0),
      120,
      578,
    );
    const eraX = x(years[count - 2] ?? first);
    const shortEra = 600 - eraX < 76;

    stage.line({ id: 'ax', d: 'M50 190H600', weight: 1.5, hidden: true });
    const tickIds = data.ticks.map((tick, index) => {
      const id = `y${String(index)}`;
      const anchor = tickAnchors[index] ?? 50;
      const labelX = tickXs[index] ?? anchor;
      if (anchor !== labelX) {
        const leader = `tick${String(index)}`;
        stage.line({
          id: leader,
          d: `M${String(anchor)} 190L${String(labelX)} 206`,
          hidden: true,
        });
        stage.draw(0.6 + index * 0.1, leader, { duration: 0.4 });
      }
      stage.text({
        id,
        x: labelX,
        y: 218,
        text: tick,
        size: 13,
        width: 70,
        font: 'mono',
        ink: 'ink-subtle',
        hidden: true,
      });
      return id;
    });
    stage.rect({
      id: 'era',
      x: eraX,
      y: 280,
      width: 600 - eraX,
      height: 20,
      markRadius: 1.25,
      ink: 'series-4',
      origin: 'left',
      hidden: true,
    });
    stage.text({
      id: 'era-t',
      x: shortEra ? 600 : eraX + 10,
      y: shortEra ? 326 : 295,
      text: data.era,
      width: shortEra ? 540 : 585 - eraX,
      size: 13,
      ink: shortEra ? 'ink-muted' : 'on-ink',
      anchor: shortEra ? 'end' : 'start',
      hidden: true,
    });
    if (shortEra) {
      stage.line({
        id: 'era-leader',
        d: `M${String((eraX + 600) / 2)} 300L600 310`,
        hidden: true,
      });
    }

    data.events.forEach(({ year, label }, index) => {
      const suffix = String(index);
      const markX = eventXs[index] ?? 50;
      const up = index % 2 === 0;
      const labelX = (up ? above : below)[Math.floor(index / 2)] ?? markX;
      const atStart = index === 0 && markX < 85;
      const tx = atStart ? markX - 8 : labelX;
      const labelWidth = atStart ? Math.min(160, (above[1] ?? 610) - tx - 64) : 116;
      const height = up ? 164 : 222;
      stage.dot({ id: `m${suffix}`, x: markX, y: 190, radius: 6, hidden: true });
      stage.line({
        id: `k${suffix}`,
        d:
          tx === markX || atStart
            ? `M${String(markX)} ${up ? '182' : '198'}V${String(height)}`
            : `M${String(markX)} ${up ? '182' : '198'}L${String(tx)} ${String(height)}`,
        weight: 1.25,
        hidden: true,
      });
      stage.text({
        id: `date${suffix}`,
        x: tx,
        y: up ? 132 : 244,
        text: year,
        size: 14,
        width: labelWidth,
        font: 'mono',
        anchor: atStart ? 'start' : 'middle',
        hidden: true,
      });
      stage.text({
        id: `event${suffix}`,
        x: tx,
        y: up ? 152 : 262,
        text: label,
        size: 14,
        width: labelWidth,
        weight: 400,
        ink: 'ink-muted',
        anchor: atStart ? 'start' : 'middle',
        hidden: true,
      });
    });
    stage.rect({
      id: 'ph',
      x: 48.5,
      y: 174,
      width: 3,
      height: 32,
      markRadius: 0.375,
      ink: 'accent',
    });
    stage.draw(0.2, 'ax', { duration: 0.8 }).appear(0.6, tickIds, { stagger: 0.1, rise: 0 });

    let revealed = 0;
    (batches[count] ?? []).forEach((size, index) => {
      const start = schedule.steps[index + 1]?.[0] ?? 2;
      const last = revealed + size - 1;
      const year = years[last] ?? first;
      const next = years[last + 1] ?? year + padding;
      const target = x(year) + Math.min(1, (next - year) / 2) * (550 / (span + padding));
      stage.move(start + 0.1, 'ph', {
        x: target - 50,
        y: 0,
        duration: count === 5 ? ([1.6, 1.8, 1.4][index] ?? 1.4) : 1.4,
      });
      for (let item = revealed; item <= last; item++) {
        const suffix = String(item);
        const t = count === 5 ? (cardCues[item] ?? start) : start + 0.2 + (item - revealed) * 0.75;
        stage.appear(t, [`m${suffix}`, `date${suffix}`, `event${suffix}`], { rise: 4 });
        stage.draw(t, `k${suffix}`, { duration: 0.3 });
        if (item === count - 2) {
          stage.grow(t, 'era', { axis: 'x', duration: 0.8 });
          stage.appear(t + 0.35, 'era-t', { duration: 0.4, rise: 0 });
          if (shortEra) stage.draw(t + 0.35, 'era-leader', { duration: 0.4 });
        }
      }
      revealed += size;
    });
  },
};
