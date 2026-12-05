import type { UiSpec, UiSpecNode } from '../../src/validate.js';

export const payVariant = 'primary';
export const payAction = {
  action: 'submit-order',
  data: { variant: payVariant },
  path: 'root.slots.[0]',
};
export const toggleAction = {
  action: 'pick',
  data: { checked: true, name: 'ok' },
  path: 'root',
};

export const payButton = (): UiSpec => ({
  version: 1,
  actions: ['submit-order'],
  root: {
    component: 'ki-card',
    slots: {
      '': [
        {
          component: 'ki-button',
          props: { variant: payVariant },
          action: 'submit-order',
          slots: { '': ['Pay now'] },
        },
      ],
    },
  },
});

export const toggleSpec = (component: string): unknown => ({
  version: 1,
  actions: ['pick'],
  root: { component, action: 'pick', props: { name: 'ok' }, slots: { '': ['OK'] } },
});

export const tabsSpec = (): unknown => ({
  version: 1,
  actions: ['pick'],
  root: {
    component: 'ki-tabs',
    action: 'pick',
    props: { label: 'T' },
    slots: {
      '': [
        { component: 'ki-tab', props: { value: 'a' }, slots: { '': ['A'] } },
        { component: 'ki-tab', props: { value: 'b' }, slots: { '': ['B'] } },
        { component: 'ki-tab-panel', props: { value: 'a' }, slots: { '': ['panel a'] } },
        { component: 'ki-tab-panel', props: { value: 'b' }, slots: { '': ['panel b'] } },
      ],
    },
  },
});

export const hostileMarkup = '<img src=x onerror=alert(1)>';
export const hostileTextSpec = {
  version: 1,
  root: { component: 'ki-alert', slots: { '': [hostileMarkup] } },
};
export const executableUrls = ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>'];
export const allowedUrlOrigins = ['https://cdn.example.com'];
export const internationalOrigin = 'https://xn--bcher-kva.example';
export const internationalAvatarUrls = [
  ['https://bücher.example?size=2', true],
  ['https://xn--bcher-kva.example?size=2', true],
  ['https://b%C3%BCcher.example?size=2', true],
  ['https://BÜCHER。example?size=2', true],
  ['https://bücher.example.other?size=2', false],
  ['https://xn--bcher-kva.example@other.example?size=2', false],
] as const;
export const avatar = (src: string): UiSpecNode => ({
  component: 'ki-avatar',
  props: { label: 'Avatar', src },
});
export const streamChunk = { component: 'ki-card', slots: { '': ['padding text for the chunk'] } };

export const chartSpec = (): UiSpec => ({
  version: 1,
  root: {
    component: 'ki-chart',
    props: {
      type: 'bar',
      heading: 'Monthly revenue',
      description: 'Revenue by month',
      x: JSON.stringify({ field: 'month', type: 'nominal' }),
      y: JSON.stringify({ field: 'revenue', type: 'quantitative' }),
      data: JSON.stringify({ rows: [{ month: 'April', revenue: 52 }] }),
    },
  },
});
