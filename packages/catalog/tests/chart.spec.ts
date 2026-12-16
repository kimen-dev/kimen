// @spec:180-ki-chart
// @spec:301-catalog-host-options
import { describe, expect, it, vi } from 'vitest';
import {
  type Catalog,
  catalogData,
  preflightUiSpec,
  renderUiSpec,
  validateUiSpec,
  type ActionEvent,
} from '../src/index.js';

const props = {
  type: 'bar',
  heading: 'Daily runs',
  description: 'Thursday led.',
  data: { rows: [{ day: 'Thu', runs: 2104 }] },
  x: { field: 'day', type: 'ordinal' },
  y: { field: 'runs', type: 'quantitative' },
};
const spec = (props: Record<string, unknown>, component = 'ki-chart') => ({
  version: 1,
  root: { component, props },
});

describe('chart catalog profiles', () => {
  it('validates named data and publishes the semantic channel profiles', () => {
    expect(validateUiSpec(spec({ ...props, data: { source: 'daily' } })).ok).toBe(true);
    expect(catalogData.components['ki-chart'].props.x.structured).toBe('chart-channel');
    expect(catalogData.components['ki-chart'].props.description.required).toBe(true);
  });

  it.each([
    { x: { field: 'day', type: 'symbolic' } },
    { y: { field: 'runs', type: 'quantitative', aggregate: 'eval' } },
    { y: { field: 'runs', type: 'quantitative', format: { style: 'unsafe' } } },
    { color: { field: 'day', expression: 'value' } },
    { data: { source: 'x', rows: [] } },
    { data: { rows: [{ day: { unexpected: 'object' } }] } },
    { resolveSource: 'daily' },
    { heading: '' },
  ])('rejects props outside the closed chart contract (%j)', (invalid) => {
    expect(validateUiSpec(spec({ ...props, ...invalid })).ok).toBe(false);
  });

  it('requires a subject and finding for authored sparklines', () => {
    expect(
      validateUiSpec(
        spec(
          { values: [1, 2, 4], heading: 'Daily runs', description: 'Runs rose.' },
          'ki-sparkline',
        ),
      ).ok,
    ).toBe(true);
    expect(
      validateUiSpec(spec({ values: [1, 2, 4], description: 'Runs rose.' }, 'ki-sparkline')).ok,
    ).toBe(false);
  });

  it('accepts a compound unit and rejects an unknown denominator', () => {
    const withUnit = (unit: string) => ({
      ...props,
      y: { ...props.y, format: { style: 'unit', unit } },
    });
    expect(validateUiSpec(spec(withUnit('kilometer-per-hour'))).ok).toBe(true);
    expect(validateUiSpec(spec(withUnit('kilometer-per-unknown'))).ok).toBe(false);
  });

  it('accepts a finite decimal list and rejects a nondecimal number form', () => {
    const withValues = (values: string) =>
      spec({ heading: 'Daily runs', description: 'Runs rose.', values }, 'ki-sparkline');
    expect(validateUiSpec(withValues(' +.5, 2., -1e-2 ')).ok).toBe(true);
    expect(validateUiSpec(withValues('0x10, 2')).ok).toBe(false);
  });

  it('passes validated data to the component property without mutating the input', () => {
    const surface = document.createElement('div');
    expect(renderUiSpec(spec(props), { surface }).ok).toBe(true);
    expect(Reflect.get(surface.firstElementChild ?? {}, 'data')).toEqual(props.data);
    expect(props.x).toEqual({ field: 'day', type: 'ordinal' });
  });
});

it.each([
  { type: 'scatter' },
  { type: 'bar', x: { field: 'day', type: 'quantitative' } },
  { type: 'donut', x: { field: 'day', type: 'temporal' } },
  { type: 'line', stacked: true },
  { type: 'area', orientation: 'horizontal' },
  { type: 'bar', size: { field: 'runs' } },
  { type: 'donut', color: { field: 'day' } },
  {
    type: 'bar',
    y: { field: 'runs', type: 'quantitative', format: { style: 'unit', unit: 'invalid' } },
  },
  { type: 'bar', y: { field: 'runs', type: 'quantitative', format: { style: 'currency' } } },
  {
    type: 'bar',
    y: {
      field: 'runs',
      type: 'quantitative',
      format: { minimumFractionDigits: 4, maximumFractionDigits: 2 },
    },
  },
])('S11 rejects channels, options, and formats the selected plot cannot use (%j)', (invalid) => {
  expect(validateUiSpec(spec({ ...props, ...invalid })).ok).toBe(false);
});

it('S12 dispatches the selected chart scalars through the guarded action', () => {
  const surface = document.createElement('div');
  const received = vi.fn<(action: ActionEvent) => void>();
  expect(
    renderUiSpec(
      { ...spec(props), actions: ['inspect'], root: { ...spec(props).root, action: 'inspect' } },
      { surface, onAction: received },
    ).ok,
  ).toBe(true);
  const chart = surface.firstElementChild;
  for (const [category, value] of [
    ['Mon', 1250],
    ['Thu', 2104],
  ] as const) {
    chart?.dispatchEvent(
      new CustomEvent('ki-select', {
        detail: {
          datum: { day: category, runs: value },
          category,
          series: 'Platform',
          value,
          extra: { nested: true },
        },
      }),
    );
  }
  expect(received.mock.calls.map(([action]) => action.data)).toEqual([
    expect.objectContaining({ category: 'Mon', series: 'Platform', value: 1250 }),
    expect.objectContaining({ category: 'Thu', series: 'Platform', value: 2104 }),
  ]);
  chart?.dispatchEvent(
    new CustomEvent('ki-select', {
      detail: { category: { nested: true }, series: 'Platform', value: Infinity },
    }),
  );
  chart?.dispatchEvent(new Event('ki-select'));
  expect(received).toHaveBeenCalledTimes(2);
});

it('S14 accepts structured chart data under the no-URL host policy', () => {
  expect(preflightUiSpec(spec(props), { allowedUrlOrigins: [] }).diagnostics).toEqual([]);
});

it('S12 reserves the selected value fields for the chart action', () => {
  const result = validateUiSpec({
    version: 1,
    actions: ['inspect'],
    root: {
      component: 'ki-stack',
      slots: {
        '': [
          { component: 'ki-input', id: 'notes', props: { label: 'Notes' } },
          { ...spec(props).root, action: 'inspect', collect: { value: 'notes' } },
        ],
      },
    },
  });
  expect(result.issues).toContainEqual(expect.objectContaining({ code: 'collect-key-conflict' }));
});

it('S21 renders the new structured chart forms and rejects incompatible channels and tones', () => {
  const surface = document.createElement('div');
  const grid = {
    ...props,
    x: { field: 'day', type: 'ordinal' },
    y: { field: 'service', type: 'nominal' },
    data: { rows: [{ day: 'Thu', service: 'API', status: 'down', runs: 15 }] },
  };
  const statuses = { down: { label: 'Outage', tone: 'danger' } };
  const tracker = { ...grid, type: 'tracker', color: { field: 'status' }, statuses };
  const heat = { ...grid, type: 'heatmap', color: { field: 'runs', type: 'quantitative' } };
  expect(renderUiSpec(spec(tracker), { surface }).ok).toBe(true);
  expect(Reflect.get(surface.firstElementChild ?? {}, 'statuses')).toEqual(statuses);
  expect(renderUiSpec(spec(heat), { surface }).ok).toBe(true);
  expect(Reflect.get(surface.firstElementChild ?? {}, 'color')).toEqual(heat.color);
  expect(
    validateUiSpec(spec({ ...tracker, statuses: { down: { ...statuses.down, tone: 'info' } } })).ok,
  ).toBe(false);
  expect(validateUiSpec(spec({ ...tracker, y: props.y })).ok).toBe(false);
  expect(validateUiSpec(spec({ ...heat, color: tracker.color })).ok).toBe(false);
  expect(
    validateUiSpec(spec({ ...tracker, statuses: { down: { ...statuses.down, extra: true } } })).ok,
  ).toBe(false);
  expect(validateUiSpec(spec({ ...tracker, statuses: [statuses.down] })).ok).toBe(false);
  expect(validateUiSpec(spec({ ...tracker, statuses: {} })).ok).toBe(false);
  expect(validateUiSpec(spec({ ...tracker, statuses: { ' ': statuses.down } })).ok).toBe(false);
  expect(validateUiSpec(spec({ ...tracker, statuses: JSON.stringify(statuses) })).ok).toBe(true);
  expect(validateUiSpec(spec({ ...heat, 'dense-label': 'Too many cells' })).ok).toBe(true);
  expect(validateUiSpec(spec({ ...tracker, 'dense-label': 'Too many cells' })).ok).toBe(true);
});

it.each(['bar', 'line', 'area', 'scatter', 'donut', 'bar-list'])(
  'S21 rejects dense-label outside the matrix profiles (%s)',
  (type) => {
    const x = type === 'scatter' ? { field: 'latency', type: 'quantitative' } : props.x;
    const plot = { ...props, type, x };
    expect(validateUiSpec(spec(plot)).ok).toBe(true);
    expect(validateUiSpec(spec({ ...plot, 'dense-label': 'Too many cells' })).ok).toBe(false);
  },
);

it('S22 checks every ranked destination against the standard URL policy', () => {
  const ranking = (url: string) =>
    spec({
      ...props,
      type: 'bar-list',
      'href-field': { field: 'url' },
      data: { rows: [{ day: 'Thu', runs: 2104, url }] },
    });
  const allowedUrlOrigins = ['https://docs.example'];
  const surface = document.createElement('div');
  expect(
    renderUiSpec(ranking('https://docs.example/runs'), { surface, allowedUrlOrigins }).ok,
  ).toBe(true);
  expect(Reflect.get(surface.firstElementChild ?? {}, 'hrefField')).toEqual({ field: 'url' });
  expect(Reflect.get(surface.firstElementChild ?? {}, 'allowedUrlOrigins')).toEqual(
    allowedUrlOrigins,
  );
  expect(validateUiSpec(ranking('/runs')).ok).toBe(true);
  expect(validateUiSpec(ranking('/runs'), { allowedUrlOrigins }).issues[0]?.code).toBe(
    'url-origin',
  );
  expect(
    validateUiSpec(ranking('https://outside.example'), { allowedUrlOrigins }).issues[0]?.code,
  ).toBe('url-origin');
  expect(validateUiSpec(ranking('javascript:void(0)')).issues[0]?.code).toBe('url-scheme');
});

const advancedProps = { heading: 'Agent activity', description: 'Activity increased.' };

const radarAxes = ['Reasoning', 'Coding', 'Writing', 'Retrieval', 'Tool use'];
const radarProps = {
  ...props,
  type: 'radar',
  color: { field: 'model' },
  axes: radarAxes,
  data: {
    rows: [...radarAxes].reverse().flatMap((day) => [
      { day, model: 'A', runs: 40 },
      { day, model: 'B', runs: 70 },
    ]),
  },
};

it.each([
  { ...props, type: 'funnel', highlight: 'Thu' },
  { ...props, type: 'combo', line: { field: 'average', label: 'Moving average' } },
  { ...radarProps, max: 100 },
  {
    ...advancedProps,
    type: 'histogram',
    data: props.data,
    x: { field: 'runs', type: 'quantitative' },
    domain: [0, 3000],
    'bin-width': 1000,
    markers: [{ label: 'Median', value: 1500 }],
  },
  {
    ...advancedProps,
    type: 'sankey',
    nodes: [
      { id: 'a', label: 'Intake', column: 0 },
      { id: 'b', label: 'Resolved', column: 1 },
    ],
    links: [{ source: 'a', target: 'b', value: 12 }],
  },
])('renders a valid %j chart and assigns its structured properties', (options) => {
  const surface = document.createElement('div');
  expect(renderUiSpec(spec(options), { surface }).ok).toBe(true);
  for (const [name, value] of Object.entries(options)) {
    if (typeof value !== 'object') continue;
    expect(Reflect.get(surface.firstElementChild ?? {}, name)).toEqual(value);
  }
});

it.each([
  { ...props, type: 'combo' },
  { ...props, type: 'combo', line: { field: 'time', label: 'Time', unit: 'second' } },
  { ...props, type: 'combo', line: { field: 'avg', label: 'Average' }, 'second-axis': true },
  { ...radarProps, max: 0 },
  { ...radarProps, axes: undefined },
  { ...props, axes: radarAxes },
  { ...props, type: 'funnel', bins: 10 },
  { ...advancedProps, type: 'histogram', data: props.data, x: props.x },
  {
    ...advancedProps,
    type: 'histogram',
    data: props.data,
    x: { field: 'runs', type: 'quantitative' },
    domain: [3, 0],
  },
  {
    ...advancedProps,
    type: 'sankey',
    nodes: [
      { id: 'a', label: 'Intake', column: 0 },
      { id: 'b', label: 'Resolved', column: 1 },
    ],
    links: [{ source: 'a', target: 'b', value: -1 }],
  },
])('S29 rejects an advanced chart outside its plot contract (%j)', (invalid) => {
  expect(validateUiSpec(spec(invalid)).ok).toBe(false);
});

const sankeyNodes = [
  { id: 'A', label: 'Intake', column: 0 },
  { id: 'B', label: 'Resolved', column: 1 },
];

it.each([
  {
    links: [
      { source: 'A', target: 'B', value: 1 },
      { source: 'B', target: 'A', value: 1 },
    ],
  },
  { links: [{ source: 'A', target: 'unknown', value: 1 }] },
])('reports invalid Sankey endpoints or column direction on links (%j)', ({ links }) => {
  const result = validateUiSpec(
    spec({ ...advancedProps, type: 'sankey', nodes: sankeyNodes, links }),
  );
  expect(result.issues).toContainEqual(
    expect.objectContaining({ code: 'invalid-prop-type', path: 'root.props.links' }),
  );
});

it('reports a histogram width requiring more than 100 bins', () => {
  const result = validateUiSpec(
    spec({
      ...advancedProps,
      type: 'histogram',
      data: props.data,
      x: props.y,
      domain: [0, 1000],
      'bin-width': 1,
    }),
  );
  expect(result.issues).toContainEqual(
    expect.objectContaining({ code: 'invalid-prop-type', path: 'root.props.bin-width' }),
  );
});

it('accepts and assigns ordered radar axes for inline or named datasets', () => {
  const surface = document.createElement('div');
  expect(renderUiSpec(spec(radarProps), { surface }).ok).toBe(true);
  expect(Reflect.get(surface.firstElementChild ?? {}, 'axes')).toEqual(radarAxes);
  expect(validateUiSpec(spec({ ...radarProps, data: { source: 'scores' } })).ok).toBe(true);
});

it.each([
  { axes: [...radarAxes.slice(0, -1), 'Unknown'] },
  { axes: [...radarAxes.slice(0, -1), radarAxes[0]] },
])('reports radar axes that fail to name each inline category once (%j)', ({ axes }) => {
  const result = validateUiSpec(spec({ ...radarProps, axes }));
  expect(result.issues).toContainEqual(
    expect.objectContaining({ code: 'invalid-prop-type', path: 'root.props.axes' }),
  );
});

it('S4 rejects a chart whose filtered catalog provides no eligible plot type', () => {
  const entry = catalogData.components['ki-chart'];
  const catalog: Catalog = {
    ...catalogData,
    components: {
      'ki-card': catalogData.components['ki-card'],
      'ki-chart': {
        ...entry,
        props: Object.fromEntries(Object.entries(entry.props).filter(([name]) => name !== 'type')),
      },
    },
  };
  const surface = document.createElement('div');
  const input = spec({ heading: 'Demand', description: 'Last quarter' });
  expect(renderUiSpec(input, { catalog, surface })).toMatchObject({
    ok: false,
    diagnostics: [{ path: 'root.props.type', rule: 'missing-required-prop' }],
  });
  expect(surface.childElementCount).toBe(0);
});

it('S33 passes the quantitative bubble size and its format through the guarded renderer', () => {
  const surface = document.createElement('div');
  const size = {
    field: 'runs',
    type: 'quantitative',
    format: { style: 'decimal', minimumFractionDigits: 1 },
  };
  const scatter = {
    ...props,
    type: 'scatter',
    data: { rows: [{ seconds: 5, runs: 12 }] },
    x: { field: 'seconds', type: 'quantitative' },
    size,
  };
  const result = renderUiSpec(spec(scatter), { surface });
  expect(result.ok, JSON.stringify(result)).toBe(true);
  expect(Reflect.get(surface.firstElementChild ?? {}, 'size')).toEqual(size);
  expect(validateUiSpec(spec({ ...scatter, size: { ...size, type: 'nominal' } })).ok).toBe(false);
  expect(
    validateUiSpec(
      spec({
        ...scatter,
        size: { field: 'runs', format: { minimumFractionDigits: 2, maximumFractionDigits: 1 } },
      }),
    ).ok,
  ).toBe(false);
  expect(validateUiSpec(spec({ ...scatter, size: { ...size, code: 'unsafe' } })).ok).toBe(false);
});
