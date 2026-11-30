import type { ChartChannel, ChartDatum, ChartType } from './chart-types';

const comparisons = [
  { period: 'Mon', team: 'Platform', value: 1250 },
  { period: 'Tue', team: 'Platform', value: 1710 },
  { period: 'Wed', team: 'Platform', value: 1580 },
  { period: 'Thu', team: 'Platform', value: 2104 },
  { period: 'Mon', team: 'Research', value: 620 },
  { period: 'Tue', team: 'Research', value: 800 },
  { period: 'Wed', team: 'Research', value: 1020 },
  { period: 'Thu', team: 'Research', value: 960 },
] satisfies ChartDatum[];

const scatter = [
  { duration: 230, value: 81, team: 'Hosted', name: 'Hosted S' },
  { duration: 310, value: 86, team: 'Hosted', name: 'Hosted L' },
  { duration: 140, value: 72, team: 'Open weights', name: 'Open 8B' },
  { duration: 190, value: 83, team: 'Fine-tuned', name: 'Router FT' },
] satisfies ChartDatum[];

const x = { field: 'period', type: 'ordinal' } as const satisfies ChartChannel;
const y = { field: 'value', type: 'quantitative' } as const satisfies ChartChannel;

const scores = ['Reasoning', 'Coding', 'Tool use', 'Retrieval', 'Writing'] as const;

export const advancedCharts = {
  funnel: {
    heading: 'Workspace activation',
    description: 'Sixty percent of visitors leave before activation.',
    data: {
      rows: [
        { stage: 'Visits', value: 100 },
        { stage: 'Activated', value: 40 },
        { stage: 'Retained', value: 25 },
      ],
    },
    x: { field: 'stage', type: 'ordinal' } as const,
    y,
    highlight: 'Activated',
  },
  histogram: {
    heading: 'Response times',
    description: 'Half of the responses took between 20 and 30 milliseconds.',
    data: { rows: [0, 10, 20, 30].map((ms) => ({ ms })) },
    x: { field: 'ms', type: 'quantitative' } as const,
    binWidth: 10,
    domain: [0, 30] as const,
    markers: [{ label: 'Median', value: 15 }],
  },
  combo: {
    heading: 'Daily runs and moving average',
    description: 'Runs reach their moving average on Wednesday.',
    data: {
      rows: [
        { period: 'Mon', value: 10, average: null },
        { period: 'Tue', value: 35, average: 20 },
        { period: 'Wed', value: 30, average: 30 },
      ],
    },
    x,
    y: { ...y, title: 'Daily runs' },
    line: { field: 'average', label: 'Moving average' },
  },
  radar: {
    heading: 'Model evaluation',
    description: 'Model B leads on four of the five scores.',
    data: {
      rows: scores.flatMap((score, index) => [
        { score, item: 'Model A', value: 90 - index * 6 },
        { score, item: 'Model B', value: 85 - index * 2 },
      ]),
    },
    axes: scores,
    x: { field: 'score', type: 'ordinal' } as const,
    y,
    color: { field: 'item' },
  },
  sankey: {
    heading: 'Request outcomes',
    description: 'Three quarters of requests are resolved.',
    nodes: [
      { id: 'intake', label: 'Intake', column: 0 },
      { id: 'resolved', label: 'Resolved', column: 1 },
      { id: 'escalated', label: 'Escalated', column: 1 },
    ],
    links: [
      { source: 'intake', target: 'resolved', value: 75 },
      { source: 'intake', target: 'escalated', value: 25 },
    ],
    highlight: 'escalated',
  },
};

type ChartExampleName = ChartType | 'single' | 'stacked' | 'horizontal';

export const chartExamples = {
  ...advancedCharts,
  single: { x, y, data: { rows: comparisons.slice(0, 4) }, highlight: 'Thu' },
  bar: { x, y, data: { rows: comparisons }, color: { field: 'team' } },
  stacked: { x, y, data: { rows: comparisons }, color: { field: 'team' }, stacked: true },
  horizontal: {
    x,
    y,
    data: { rows: comparisons },
    color: { field: 'team' },
    orientation: 'horizontal',
  },
  line: { x, y, data: { rows: comparisons }, color: { field: 'team' } },
  area: { x, y, data: { rows: comparisons.slice(0, 4) } },
  scatter: {
    x: { field: 'duration', type: 'quantitative', title: 'Latency (ms)' },
    y: { field: 'value', type: 'quantitative', title: 'Score', zero: false },
    data: { rows: scatter },
    color: { field: 'team' },
    label: { field: 'name' },
  },
  donut: {
    x: { field: 'team', type: 'nominal' },
    y: { field: 'value', type: 'quantitative' },
    data: { rows: comparisons },
    centerLabel: 'This week',
  },
} satisfies Record<ChartExampleName, Partial<HTMLKiChartElement>>;

export const chartExampleType = (example: keyof typeof chartExamples): ChartType =>
  example === 'single' || example === 'stacked' || example === 'horizontal' ? 'bar' : example;
