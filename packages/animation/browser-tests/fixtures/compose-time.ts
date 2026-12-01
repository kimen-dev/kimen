import exponential from './references/exponential/six-days/spec.json';
import partWhole from './references/part-whole/four-parts/spec.json';
import states from './references/states/four-states/spec.json';
import timeline from './references/timeline/five-events/spec.json';
import trend from './references/trend/launch/spec.json';
import waterfall from './references/waterfall/six-bars/spec.json';

const long = 'A long scene label that needs to fit inside its own space';

export const examples = {
  'part-whole': {
    card: partWhole,
    min: {
      ...partWhole,
      data: {
        ...partWhole.data,
        parts: [
          { label: 'Edge', share: '0.1%' },
          { label: 'Rest', share: '99.9%' },
        ],
      },
    },
    max: {
      ...partWhole,
      data: {
        ...partWhole.data,
        parts: Array.from({ length: 5 }, () => ({ label: long, share: '20%' })),
      },
    },
    invalid: {
      ...partWhole,
      data: {
        ...partWhole.data,
        parts: [
          { label: 'A', share: '0%' },
          { label: 'B', share: '99%' },
        ],
      },
      say: [],
    },
  },
  waterfall: {
    card: waterfall,
    min: {
      ...waterfall,
      data: {
        bars: [
          { label: 'Start', value: '0.1' },
          { label: 'Take out', value: '−0.4' },
          { label: 'End', value: '−0.3' },
        ],
        note: long,
      },
      say: ['First total.', 'The value drops.', 'The final total.'],
    },
    max: {
      ...waterfall,
      data: {
        ...waterfall.data,
        bars: waterfall.data.bars.map(({ value }) => ({ label: long, value })),
      },
    },
    invalid: {
      ...waterfall,
      data: {
        ...waterfall.data,
        bars: [
          { label: 'Start', value: '0.1' },
          { label: 'Add', value: '0.2' },
          { label: 'End', value: '0.31' },
        ],
      },
      say: [],
    },
  },
  timeline: {
    card: timeline,
    min: {
      ...timeline,
      data: {
        ticks: ['2000', '2005'],
        era: 'One short era',
        events: [
          { year: '2000', label: 'Start' },
          { year: '2010', label: 'Finish' },
        ],
      },
      say: ['The period begins.', 'The first milestone.', 'The final milestone.'],
    },
    max: {
      ...timeline,
      data: {
        ticks: ['1900', '1901', '1902', '1903', '1904', '1905'],
        era: long,
        events: ['1910', '1911', '1912', '2007', '2009', '2010'].map((year) => ({
          year,
          label: long,
        })),
      },
    },
    invalid: {
      ...timeline,
      data: {
        ...timeline.data,
        ticks: ['1990', 'later'],
        events: [
          { year: '2024', label: 'First' },
          { year: '2023', label: 'Second' },
        ],
      },
      say: [],
    },
  },
  trend: {
    card: trend,
    min: { ...trend, data: { x: 'X', y: 'Y', event: 'A', gap: 'B' } },
    max: { ...trend, data: { x: long, y: long, event: long, gap: long, note: long } },
    invalid: { ...trend, data: { ...trend.data, x: long.repeat(2), series: [] }, say: [] },
  },
  exponential: {
    card: exponential,
    min: { ...exponential, data: { linear: 'A', compound: 'B', day: '{n}' } },
    max: {
      ...exponential,
      data: { linear: long, compound: long, day: `${long.slice(0, 52)} {n}` },
    },
    invalid: { ...exponential, data: { ...exponential.data, linear: 2, day: 'Day' }, say: [] },
  },
  states: {
    card: states,
    min: {
      ...states,
      data: {
        states: ['Open', 'Done'],
        events: ['close'],
        exit: 'Discarded',
        exitEvent: 'discard',
      },
      say: ['The item is open.', 'Closing finishes it.', 'It can be discarded.'],
    },
    max: {
      ...states,
      data: {
        states: Array.from({ length: 6 }, (_, index) => `${String(index + 1)} ${long}`),
        events: Array.from({ length: 5 }, (_, index) => `${String(index + 1)} ${long}`),
        exit: long,
        exitEvent: long,
      },
      say: [
        'The item starts here.',
        'The first transition.',
        'The second transition.',
        'The third transition.',
        'The last two transitions.',
        'One state stays active.',
      ],
    },
    invalid: { ...states, data: { ...states.data, states: ['Open'] }, say: [] },
  },
};
