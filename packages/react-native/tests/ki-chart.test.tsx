// @native:ki-chart
// @spec:180-ki-chart
import { KiChart } from '@kimen/react-native/ki-chart';
import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { tokens as nativeTokenGroup } from '@kimen/react-native/theme/onmars/ki-chart';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { expect, it, jest } from '@jest/globals';
import { Dimensions, I18nManager } from 'react-native';
import { dataView, renderData } from './data-support.js';

import { first, hosts, paint, styles, svgHost } from './support.js';
import { themeGroups, themeSelector } from './theme-support.js';

const april = { month: 'April', revenue: 52 };
const props: KiChartProps = {
  type: 'bar',
  heading: 'Monthly revenue',
  description: 'Revenue by month',
  x: { field: 'month', type: 'nominal' },
  y: { field: 'revenue', type: 'quantitative' },
  data: { rows: [april] },
};

it('S5 S6 S12 exposes named data controls and selects only on activation', async () => {
  const onKiSelect = jest.fn();
  await renderData(<KiChart {...props} onKiSelect={onKiSelect} />, [nativeTokenGroup]);
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  const value = screen.getByRole('button', { name: /April.*revenue.*52/i });
  await fireEvent(value, 'focus');
  expect(onKiSelect).not.toHaveBeenCalled();
  await fireEvent.press(value);
  expect(onKiSelect).toHaveBeenCalledTimes(1);
  expect(onKiSelect).toHaveBeenCalledWith({
    datum: april,
    category: 'April',
    series: '',
    value: 52,
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Hide data' }));
  expect(screen.queryByLabelText('Monthly revenue')).toBeNull();
});

it('S7 resolves named data through the application', async () => {
  const resolveSource = jest.fn((source: string) => (source === 'sales' ? [april] : undefined));
  await renderData(
    <KiChart {...props} data={{ source: 'sales' }} resolveSource={resolveSource} />,
    [nativeTokenGroup],
  );
  expect(resolveSource).toHaveBeenCalledWith('sales');
  expect(screen.getByRole('button', { name: 'View data' })).toBeOnTheScreen();
});

it('S8 explains an unavailable dataset', async () => {
  await renderData(<KiChart {...props} data={{ source: 'unknown' }} />, [nativeTokenGroup]);
  expect(screen.getByText('Revenue by month')).toBeOnTheScreen();
  expect(screen.getByText('No data to display')).toBeOnTheScreen();
});

it('S4 S13 draws and activates a horizontally scrollable comparison', async () => {
  const onKiSelect = jest.fn();
  const data = {
    rows: Array.from({ length: 16 }, (_, index) => ({
      month: `Month ${String(index)}`,
      revenue: index + 10,
      series: 'Actual',
    })),
  };
  await renderData(<KiChart {...props} data={data} onKiSelect={onKiSelect} />, [nativeTokenGroup]);
  expect(hosts('RNSVGPath').length).toBeGreaterThanOrEqual(16);
  expect(svgHost().props.vbWidth).toBeGreaterThanOrEqual(16 * 44);
  const target = first(hosts('RNSVGRect').filter(({ props }) => props.responsible));
  await fireEvent.press(target, { nativeEvent: { locationX: 120, locationY: 72 } });
  expect(onKiSelect).toHaveBeenCalledTimes(1);
});

const aprilActual = { month: 'April', revenue: 20, series: 'Actual' };
const mayActual = { month: 'May', revenue: 60, series: 'Actual' };
const comparisonRows = [
  aprilActual,
  { month: 'April', revenue: 40, series: 'Forecast' },
  mayActual,
  { month: 'May', revenue: 20, series: 'Forecast' },
];

function coordinates(path: string) {
  return (path.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/giu) ?? []).map(Number);
}

function bars() {
  return hosts('RNSVGPath').map((path) => {
    const { d } = path.props as { d: string };
    const matrix = path.parent?.props.matrix as number[] | undefined;
    if (!matrix) throw new Error('Expected the bar placement matrix');
    const [a, b, c, dScale, x, y] = matrix;
    const length = -Math.min(...coordinates(d));
    // The final quadratic ends on the bar's far edge before it returns to zero.
    const tip = /Q([^Q]+)V0Z$/u.exec(d)?.[1];
    if (!tip) throw new Error('Expected the bar tip');
    const width = Number(coordinates(tip)[0]);
    return {
      axes: [a, b, c, dScale],
      x: Number(x),
      y: Number(y),
      length,
      width,
      horizontalLength: Math.abs(Number(c)) * length,
    };
  });
}

it('S1 positions single, grouped, stacked and horizontal bars on common baselines', async () => {
  const single = <KiChart {...props} data={{ rows: [aprilActual, mayActual] }} />;
  const series = { ...props, color: { field: 'series' }, data: { rows: comparisonRows } };
  const view = await renderData(single, [nativeTokenGroup]);
  const gap = 2;

  const singleBars = bars();
  const singleScale = measureScale('y');
  expect(singleBars).toHaveLength(2);
  [aprilActual, mayActual].forEach(({ month, revenue }, index) => {
    const bar = first(singleBars.slice(index));
    expect(bar.axes).toEqual([1, 0, 0, 1]);
    expect(bar.x + bar.width / 2).toBeCloseTo(labelCoordinate(month, 'x'));
    expect(bar.y).toBeCloseTo(singleScale(0));
    expect(bar.y - bar.length).toBeCloseTo(singleScale(revenue));
  });

  await view.rerender(dataView(<KiChart {...series} />, [nativeTokenGroup]));
  const grouped = bars();
  const groupedScale = measureScale('y');
  expect(grouped).toHaveLength(comparisonRows.length);
  for (const [index, { month, revenue }] of comparisonRows.entries()) {
    const bar = first(grouped.slice(index));
    const center = labelCoordinate(month, 'x');
    expect(bar.axes).toEqual([1, 0, 0, 1]);
    expect(bar.y).toBeCloseTo(groupedScale(0));
    expect(bar.y - bar.length).toBeCloseTo(groupedScale(revenue));
    const offset = (bar.width + gap) / 2;
    expect(bar.x + bar.width / 2).toBeCloseTo(center + (index % 2 === 0 ? -offset : offset));
  }

  await view.rerender(dataView(<KiChart {...series} stacked />, [nativeTokenGroup]));
  const stacked = bars();
  const stackedScale = measureScale('y');
  expect(stacked).toHaveLength(comparisonRows.length);
  let total = 0;
  comparisonRows.forEach(({ month, revenue }, index) => {
    const bar = first(stacked.slice(index));
    const upper = index % 2 === 1;
    const start = upper ? total : 0;
    total = start + revenue;
    const segmentGap = upper ? gap : 0;
    expect(bar.axes).toEqual([1, 0, 0, 1]);
    expect(bar.x + bar.width / 2).toBeCloseTo(labelCoordinate(month, 'x'));
    expect(bar.y).toBeCloseTo(stackedScale(start) - segmentGap);
    expect(bar.length + segmentGap).toBeCloseTo(stackedScale(start) - stackedScale(total));
    expect(bar.y - bar.length).toBeCloseTo(stackedScale(total));
  });

  await view.rerender(
    dataView(<KiChart {...series} orientation="horizontal" />, [nativeTokenGroup]),
  );
  const horizontal = bars();
  const horizontalScale = measureScale('x');
  expect(horizontal).toHaveLength(comparisonRows.length);
  comparisonRows.forEach(({ month, revenue }, index) => {
    const bar = first(horizontal.slice(index));
    const center = labelCoordinate(month, 'y');
    expect(bar.axes).toEqual([0, 1, -1, 0]);
    expect(bar.x).toBeCloseTo(horizontalScale(0));
    expect(bar.x + bar.horizontalLength).toBeCloseTo(horizontalScale(revenue));
    const offset = (bar.width + gap) / 2;
    expect(bar.y + bar.width / 2).toBeCloseTo(center + (index % 2 === 0 ? -offset : offset));
  });
});

const trendRows = [
  { month: 1, revenue: 20 },
  { month: 2, revenue: 80 },
  { month: 5, revenue: 40 },
];

const trend: KiChartProps = {
  ...props,
  x: { field: 'month', type: 'quantitative' },
  y: { field: 'revenue', type: 'quantitative', zero: true },
  data: { rows: trendRows },
};

function labelText(label: ReturnType<typeof chartLabel>) {
  return String(first(label.children.filter((child) => typeof child !== 'string')).props.content);
}

function scale(ticks: readonly { value: number; position: number }[]) {
  const start = first(ticks);
  const end = first(ticks.slice(-1));
  expect(end.value).not.toBe(start.value);
  return (value: number) =>
    start.position +
    ((value - start.value) / (end.value - start.value)) * (end.position - start.position);
}

function measureScale(axis: 'x' | 'y') {
  // Each measure tick and its grid line share a group. The standalone
  // zero-baseline line has no label and does not participate in the scale.
  return scale(
    hosts('RNSVGLine').flatMap((line) => {
      const label = line.parent?.children.find(
        (child) => typeof child !== 'string' && child.type === 'RNSVGText',
      );
      return label && typeof label !== 'string'
        ? [{ value: Number(labelText(label)), position: Number(line.props[`${axis}1`]) }]
        : [];
    }),
  );
}

it.each(['line', 'area', 'scatter'] as const)(
  'S2 places %s marks on proportional X and Y measure scales',
  async (type) => {
    await renderData(<KiChart {...trend} type={type} />, [nativeTokenGroup]);
    const yAt = measureScale('y');
    const xAt =
      type === 'scatter'
        ? scale(
            hosts('RNSVGText')
              .filter((label) => coordinateOf(label, 'y') === Number(svgHost().props.vbHeight) - 20)
              .map((label) => ({
                value: Number(labelText(label)),
                position: coordinateOf(label, 'x'),
              })),
          )
        : (value: number) => labelCoordinate(String(value), 'x');
    const expected = trendRows.flatMap(({ month, revenue }) => [
      expect.closeTo(xAt(month)),
      expect.closeTo(yAt(revenue)),
    ]);

    if (type === 'scatter') {
      expect(
        hosts('RNSVGCircle').flatMap(({ props }) => [Number(props.cx), Number(props.cy)]),
      ).toEqual(expected);
      return;
    }
    const paths = hosts('RNSVGPath').map(({ props }) => String(props.d));
    const line = first(paths.filter((path) => !path.endsWith('Z')));
    expect(coordinates(line)).toEqual(expected);
    if (type === 'area') {
      const area = first(paths.filter((path) => path.endsWith('Z')));
      const lineVertices = coordinates(line);
      const fillVertices = coordinates(area);
      expect(fillVertices).toHaveLength(lineVertices.length + 4);
      expect(fillVertices.slice(0, lineVertices.length)).toEqual(lineVertices);

      const [left, , , , right] = lineVertices;
      const [rightEdge, rightBase, leftEdge, leftBase] = fillVertices.slice(lineVertices.length);
      expect(rightEdge).toBeCloseTo(Number(right), 2);
      expect(leftEdge).toBeCloseTo(Number(left), 2);
      const zero = hosts('RNSVGLine').at(-1)?.props;
      expect(Number(zero?.y1)).toBeCloseTo(yAt(0));
      expect(rightBase).toBe(Number(zero?.y1));
      expect(leftBase).toBe(Number(zero?.y2));
      expect(rightBase).toBeGreaterThan(Math.max(...lineVertices.filter((_, index) => index % 2)));
    }
  },
);

function chartLabel(text: string) {
  return first(
    hosts('RNSVGText').filter((node) =>
      node.children.some((child) => typeof child !== 'string' && child.props.content === text),
    ),
  );
}

function labelCoordinate(label: string, axis: 'x' | 'y') {
  return coordinateOf(chartLabel(label), axis);
}

function coordinateOf(label: ReturnType<typeof chartLabel>, axis: 'x' | 'y') {
  const { props } = label;
  const geometry = props as { x: number[]; y: number[]; matrix?: number[] };
  const component = axis === 'x' ? 0 : 3;
  // react-native-svg passes the font-scaled coordinates and the inverse scale
  // separately to the native text host. Compare positions in viewBox units.
  return Number(geometry[axis][0]) * (geometry.matrix?.[component] ?? 1);
}

function outerArc(path: string, [cx, cy]: readonly [number, number]) {
  const match = /^M([^A]+)A([^L]+)L/u.exec(path);
  const move = match?.[1];
  const arc = match?.[2];
  if (!move || !arc) throw new Error('Expected the outer arc of a donut slice');
  const [startX, startY] = coordinates(move);
  const [, , , large, sweep, endX, endY] = coordinates(arc);
  const angle = (x: number | undefined, y: number | undefined) =>
    Math.atan2(Number(x) - cx, cy - Number(y));
  const turn = 2 * Math.PI;
  const span = (angle(endX, endY) - angle(startX, startY) + turn) % turn;
  expect(sweep).toBe(1);
  expect(large).toBe(Number(span > Math.PI));
  return { start: [startX, startY], end: [endX, endY], span };
}

it('S3 draws a ring, centers the total and names every donut share', async () => {
  await renderData(
    <KiChart
      {...props}
      centerLabel="Total revenue"
      type="donut"
      data={{
        rows: [
          { month: 'April', revenue: 75 },
          { month: 'May', revenue: 25 },
        ],
      }}
    />,
    [nativeTokenGroup],
  );
  const arcs = hosts('RNSVGPath').map(({ props }) => String(props.d));
  expect(arcs).toHaveLength(2);
  expect(new Set(arcs).size).toBe(2);
  const radii = arcs.map((arc) =>
    [...arc.matchAll(/A([\d.]+),/gu)].map((match) => Number(match[1])),
  );
  expect(radii[0]).toEqual(radii[1]);
  expect(radii[0]).toHaveLength(2);
  expect(radii[0]?.[0]).toBeGreaterThan(radii[0]?.[1] ?? 0);
  expect(radii[0]?.[1]).toBeGreaterThan(0);

  const center = labelCoordinate('100', 'x');
  expect(center).toBeCloseTo(Number(svgHost().props.vbWidth) / 2);
  const centerY = Number(svgHost().props.vbHeight) / 2;
  const [aprilArc, mayArc] = arcs.map((arc) => outerArc(arc, [center, centerY]));
  const radius = Number(radii[0]?.[0]);
  const top = [expect.closeTo(center), expect.closeTo(centerY - radius)];
  expect(aprilArc?.start).toEqual(top);
  expect(aprilArc?.span).toBeCloseTo(1.5 * Math.PI);
  expect(mayArc?.start).toEqual(
    aprilArc?.end.map((coordinate) => expect.closeTo(Number(coordinate))),
  );
  expect(mayArc?.span).toBeCloseTo(0.5 * Math.PI);
  expect(mayArc?.end).toEqual(top);
  expect(labelCoordinate('Total revenue', 'x')).toBe(center);
  expect(labelCoordinate('100', 'y')).toBeLessThan(labelCoordinate('Total revenue', 'y'));
  expect(screen.getByText('April · 75 · 75%')).toBeOnTheScreen();
  expect(screen.getByText('May · 25 · 25%')).toBeOnTheScreen();
});

it('S9 remeasures the mounted RTL plot and keeps April to the right of May', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const getDimensions = Dimensions.get.bind(Dimensions);
  jest.spyOn(Dimensions, 'get').mockImplementation((name) => ({
    ...getDimensions(name),
    fontScale: 1,
  }));
  await renderData(<KiChart {...props} data={{ rows: [april, { month: 'May', revenue: 48 }] }} />, [
    nativeTokenGroup,
  ]);
  const frame = first(hosts('View').filter(({ props }) => typeof props.onLayout === 'function'));
  const resize = (width: number) =>
    fireEvent(frame, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width, height: 200 } },
    });
  const labelX = (text: string) => labelCoordinate(text, 'x');

  const expectViewportFit = (width: number) => {
    expect(svgHost().props.vbWidth).toBe(width);
    expect(Number(svgHost().props.bbWidth)).toBe(width);
    expect(first(hosts('RCTScrollView')).props.scrollEnabled).toBe(false);
    const yAt = measureScale('y');
    const marks = bars();
    expect(marks).toHaveLength(2);
    [april, { month: 'May', revenue: 48 }].forEach(({ month, revenue }, index) => {
      const bar = first(marks.slice(index));
      expect(bar.axes).toEqual([1, 0, 0, 1]);
      expect(bar.x + bar.width / 2).toBeCloseTo(labelX(month));
      expect(bar.y).toBeCloseTo(yAt(0));
      expect(bar.y - bar.length).toBeCloseTo(yAt(revenue));
    });
  };

  await resize(320);
  expectViewportFit(320);
  const wide = labelX('April') - labelX('May');
  expect(wide).toBeGreaterThan(0);

  await resize(180);
  expectViewportFit(180);
  const [right, left] = [labelX('April'), labelX('May')];
  expect(left).toBeGreaterThan(0);
  expect(right).toBeLessThan(180);
  expect(right - left).toBeGreaterThan(0);
  expect(right - left).toBeLessThan(wide);
});

const matrix: KiChartProps = {
  ...props,
  type: 'heatmap',
  x: { field: 'hour', type: 'ordinal' },
  y: { field: 'day', type: 'nominal' },
  color: { field: 'runs', type: 'quantitative' },
  data: {
    rows: [
      { hour: '09', day: 'Mon', runs: 0 },
      { hour: '10', day: 'Tue', runs: 8 },
    ],
  },
};

it('S15 S16 S20 keeps zero and missing cells separate and repaints the highest color', async () => {
  await renderData(
    <KiChart {...matrix} lowLabel="Few runs" highLabel="Many runs" />,
    [nativeTokenGroup],
    { tokens: { 'ki-chart-seq-6': '#112244' } },
  );
  expect(screen.getByText('Few runs')).toBeOnTheScreen();
  expect(screen.getByText('Many runs')).toBeOnTheScreen();
  expect(hosts('RNSVGRect').map(({ props }) => paint(props.fill))).toContain(paint('#112244'));
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  expect(screen.getByRole('button', { name: /Mon.*09.*0/ })).toBeOnTheScreen();
  expect(screen.getAllByText(/No data/).length).toBeGreaterThan(1);
});

it('S17 S18 retains long ranking labels and opens destinations using host routing', async () => {
  const onNavigate = jest.fn();
  await renderData(
    <KiChart
      {...props}
      type="bar-list"
      hrefField={{ field: 'href' }}
      data={{
        rows: [
          april,
          { month: 'May with a very long full month label', revenue: 80, href: '/may' },
        ],
      }}
    />,
    [nativeTokenGroup],
    { onNavigate },
  );
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(1);
  const link = screen.getByRole('link', { name: /May with a very long full month label.*80/ });
  await fireEvent.press(link);
  expect(onNavigate).toHaveBeenCalledTimes(1);
  expect(onNavigate).toHaveBeenCalledWith('/may');
});

it.each([
  ['onmars', '#a24120'],
  ['material3', '#a24120'],
] as const)('S17 S21 uses the %s ranking ink without a highlight', async (theme, expected) => {
  await renderData(<KiChart {...props} type="bar-list" />, themeGroups(theme, 'ki-chart'), {
    theme: themeSelector(theme),
    tokens: { 'ki-chart-1': '#a24120', 'ki-chart-neutral': '#526074' },
  });
  const marks = hosts('View').filter((view) => styles(view).height === 2);
  const fills = marks.map((mark) => styles(mark).backgroundColor);
  expect(fills.filter((fill) => fill === '#a24120' || fill === '#526074')).toEqual([expected]);
});

it('S19 presents tracker status words in the legend, inspection and data rows', async () => {
  await renderData(
    <KiChart
      {...matrix}
      type="tracker"
      color={{ field: 'status' }}
      statuses={{
        down: { label: 'Outage', tone: 'danger' },
        up: { label: 'Operational', tone: 'success' },
      }}
      data={{
        rows: [
          { day: 'API', hour: 'May', status: 'down' },
          { day: 'Web', hour: 'June', status: 'up' },
        ],
      }}
    />,
    [nativeTokenGroup],
  );
  expect(screen.getByText('Outage')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  await fireEvent.press(screen.getByRole('button', { name: /API.*May.*Outage/ }));
  expect(screen.getAllByText(/API.*May.*Outage/).length).toBeGreaterThan(1);
});

it('S23 announces conversion and drop-off between consecutive stages', async () => {
  await renderData(
    <KiChart
      {...props}
      type="funnel"
      data={{
        rows: [
          { month: 'Visits', revenue: 100 },
          { month: 'Activations', revenue: 40 },
        ],
      }}
    />,
    [nativeTokenGroup],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  expect(
    screen.getByRole('button', { name: /Activations.*Continue 40%.*Drop-off 60%/ }),
  ).toBeOnTheScreen();
});

it('S24 S30 lists reference measurements and repaints histogram bins', async () => {
  await renderData(
    <KiChart
      {...props}
      type="histogram"
      domain={[0, 30]}
      binWidth={10}
      x={{ field: 'revenue', type: 'quantitative' }}
      markers={[{ label: 'Reference', value: 15 }]}
      data={{ rows: [0, 10, 20, 30].map((revenue) => ({ revenue })) }}
    />,
    [nativeTokenGroup],
    { tokens: { 'ki-chart-1': '#112244' } },
  );
  expect(hosts('RNSVGPath').map(({ props }) => paint(props.fill))).toContain(paint('#112244'));
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  const rows = screen.getAllByRole('button', { name: /^\d+–\d+, value \d+$/u });
  expect(rows).toHaveLength(3);
  expect(rows[0]).toHaveAccessibleName('0–10, value 1');
  expect(rows[1]).toHaveAccessibleName('10–20, value 1');
  expect(rows[2]).toHaveAccessibleName('20–30, value 2');
  expect(screen.getByText('Range Reference, Count —, Reference value 15')).toBeOnTheScreen();
});

it('S32 restores the configured count when the histogram width is cleared', async () => {
  const data = { rows: [0, 10, 20, 30].map((revenue) => ({ revenue })) };
  const histogram = (
    <KiChart
      {...props}
      type="histogram"
      domain={[0, 30]}
      bins={2}
      x={{ field: 'revenue', type: 'quantitative' }}
      data={data}
    />
  );
  const view = await renderData(<KiChart {...histogram.props} binWidth={10} />, [nativeTokenGroup]);
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  const counts = () => screen.getAllByRole('button', { name: /^\d+–\d+, value \d+$/u });
  expect(counts()).toHaveLength(3);
  await view.rerender(dataView(histogram, [nativeTokenGroup]));
  expect(counts()).toHaveLength(2);
});

it('S25 gives the bar and overlay value for one category', async () => {
  await renderData(
    <KiChart
      {...props}
      type="combo"
      line={{ field: 'average', label: 'Average' }}
      data={{
        rows: [
          { ...april, average: 60 },
          { month: 'May', revenue: 60, average: 55 },
        ],
      }}
    />,
    [nativeTokenGroup],
  );
  await fireEvent.press(screen.getByRole('button', { name: /View data/ }));
  await fireEvent.press(screen.getByRole('button', { name: /April.*Average 60/ }));
  expect(screen.getByText(/April.*52.*Average 60/)).toBeOnTheScreen();
});

it('S26 S31 exposes declared radar axes and explains incomplete scores', async () => {
  const axes = ['Quality', 'Coverage', 'Cost', 'Speed', 'Size'];
  const radar: KiChartProps = {
    ...props,
    type: 'radar',
    axes,
    color: { field: 'model' },
    data: {
      rows: axes.flatMap((month) => [
        { month, revenue: 52, model: 'A' },
        { month, revenue: 71, model: 'B' },
      ]),
    },
  };
  const view = await renderData(<KiChart {...radar} />, [nativeTokenGroup]);
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  const actions = screen.getAllByRole('button');
  expect(actions[1]).toHaveTextContent('Quality, A 52');
  expect(actions[2]).toHaveTextContent('Quality, B 71');
  await view.rerender(
    dataView(<KiChart {...radar} data={{ rows: [april] }} />, [nativeTokenGroup]),
  );
  expect(screen.getByText('No data to display')).toBeOnTheScreen();
});

it('S27 S28 exposes source and destination nodes and names each flow and value', async () => {
  await renderData(
    <KiChart
      {...props}
      type="sankey"
      nodes={[
        { id: 'i', label: 'Intake', column: 0 },
        { id: 'r', label: 'Resolved', column: 1 },
        { id: 'e', label: 'Escalated', column: 1 },
      ]}
      links={[
        { source: 'i', target: 'r', value: 100 },
        { source: 'i', target: 'e', value: 20 },
      ]}
    />,
    [nativeTokenGroup],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  expect(screen.getByRole('button', { name: /Intake.*Resolved.*100/ })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Intake.*Escalated.*20/ })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Resolved.*100/ })).toBeOnTheScreen();
});

it('S5 S6 S12 discloses a separate named action for each series in a category', async () => {
  const actual = { ...april, series: 'Actual' };
  const forecast = { ...april, series: 'Forecast', revenue: 71 };
  const onKiSelect = jest.fn();
  await renderData(
    <KiChart
      {...props}
      color={{ field: 'series' }}
      data={{ rows: [actual, forecast] }}
      onKiSelect={onKiSelect}
    />,
    [nativeTokenGroup],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  const actualAction = screen.getByRole('button', { name: 'April, Actual 52' });
  const forecastAction = screen.getByRole('button', { name: 'April, Forecast 71' });
  await fireEvent.press(forecastAction);
  await fireEvent.press(actualAction);
  expect(onKiSelect.mock.calls).toEqual([
    [{ datum: forecast, category: 'April', series: 'Forecast', value: 71 }],
    [{ datum: actual, category: 'April', series: 'Actual', value: 52 }],
  ]);
});

it('S4 previews a category independently of selection and clears the preview on pointer exit', async () => {
  const onKiSelect = jest.fn();
  await renderData(<KiChart {...props} onKiSelect={onKiSelect} />, [nativeTokenGroup]);
  const plot = svgHost();
  await fireEvent(plot, 'pointerMove', {
    nativeEvent: { pointerType: 'touch', offsetX: 120, offsetY: 72 },
  });
  expect(screen.queryByText(/April.*revenue.*52/i, { includeHiddenElements: true })).toBeNull();
  await fireEvent(plot, 'pointerMove', {
    nativeEvent: { pointerType: 'mouse', offsetX: 120, offsetY: 72 },
  });
  expect(
    screen.getByText(/April.*revenue.*52/i, { includeHiddenElements: true }),
  ).toBeOnTheScreen();
  expect(screen.container.queryAll(({ type }) => type === 'Modal')).toHaveLength(0);
  expect(onKiSelect).not.toHaveBeenCalled();
  await fireEvent(plot, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(screen.queryByText(/April.*revenue.*52/i, { includeHiddenElements: true })).toBeNull();
  const target = first(hosts('RNSVGRect').filter(({ props }) => props.responsible));
  await fireEvent.press(target, { nativeEvent: { locationX: 120, locationY: 72 } });
  expect(onKiSelect).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/April.*revenue.*52/i)).toBeOnTheScreen();
});

it.each(['bar', 'line', 'area'] as const)(
  'S35 reduces the compact %s plot height and keeps the end-aligned data action',
  async (type) => {
    await renderData(<KiChart {...props} type={type} compact />, [nativeTokenGroup]);
    expect(screen.getByRole('header', { name: 'Monthly revenue' })).toBeVisible();
    expect(screen.getByText('Revenue by month')).toBeVisible();
    expect(svgHost().props.vbHeight).toBe(150);
    const disclosure = screen.getByRole('button', { name: 'View data' });
    expect(styles(disclosure).alignSelf).toBe('flex-end');
    await fireEvent.press(disclosure);
    expect(screen.getByRole('button', { name: /April.*revenue.*52/i })).toBeOnTheScreen();
  },
);

it('S34 retains the highlighted ranking and end-aligned disclosure in compact mode', async () => {
  await renderData(
    <KiChart {...props} type="bar-list" compact highlight="April" />,
    [nativeTokenGroup],
    { tokens: { 'ki-chart-1': '#a24120' } },
  );
  const marks = hosts('View').filter((view) => styles(view).opacity !== undefined);
  expect(marks.map((mark) => styles(mark).backgroundColor)).toContain('#a24120');
  const disclosure = screen.getByRole('button', { name: 'View data' });
  expect(styles(disclosure).alignSelf).toBe('flex-end');
  await fireEvent.press(disclosure);
  // The list groups individually accessible readings without taking their focus.
  const readings = screen.getByLabelText('Monthly revenue');
  expect(readings).toBeVisible();
  expect(readings).toHaveProp('role', 'list');
  expect(readings).not.toHaveProp('accessible', true);
  expect(within(readings).getByRole('button', { name: /April.*revenue.*52/i })).toBeVisible();
});

it('S8 paints the chart hairline and subdued description and empty text', async () => {
  await renderData(<KiChart {...props} testID="chart" data={{ rows: [] }} />, [nativeTokenGroup]);
  expect(styles(screen.getByTestId('chart'))).toMatchObject({
    borderWidth: 1,
    borderColor: 'rgba(24, 22, 19, 0.1)',
  });
  expect(styles(screen.getByText('Revenue by month')).color).toBe('#5e5953');
  expect(styles(screen.getByText('No data to display')).color).toBe('#5e5953');
});

it('S6 S13 paints a Material 3 xs disclosure inside a touch target and preserves its expanded state', async () => {
  const select = themeSelector('material3');
  const groups = themeGroups('material3', 'ki-chart');
  const view = await render(
    <KimenThemeProvider theme={select} groups={groups} scheme="light">
      <KiChart {...props} />
    </KimenThemeProvider>,
  );
  const action = screen.getByRole('button', { name: 'View data' });
  expect(styles(action).minHeight).toBeGreaterThanOrEqual(44);
  const surface = first(action.children.filter((child) => typeof child !== 'string'));
  expect(styles(surface)).toMatchObject({
    borderColor: '#b69df8',
    borderWidth: 1,
    borderRadius: 9999,
  });
  expect(styles(screen.getByText('View data'))).toMatchObject({ color: '#4f378b', fontSize: 12 });
  await fireEvent(action, 'pressIn');
  expect(styles(first(action.children.filter((child) => typeof child !== 'string')))).toMatchObject(
    { backgroundColor: '#eaddff', transform: [{ scale: 0.98 }] },
  );
  await fireEvent(action, 'pressOut');
  await view.rerender(
    <KimenThemeProvider
      theme={(settings) => select({ ...settings, reducedMotion: true })}
      groups={groups}
      scheme="light"
    >
      <KiChart {...props} />
    </KimenThemeProvider>,
  );
  const reduced = screen.getByRole('button', { name: 'View data' });
  await fireEvent(reduced, 'pressIn');
  expect(
    styles(first(reduced.children.filter((child) => typeof child !== 'string'))),
  ).toMatchObject({ backgroundColor: '#eaddff' });
  expect(
    styles(first(reduced.children.filter((child) => typeof child !== 'string'))).transform,
  ).toBeUndefined();
  await fireEvent(reduced, 'pressOut');
  await fireEvent.press(reduced);
  expect(screen.getByRole('button', { name: 'Hide data', expanded: true })).toBeVisible();
});

it('S17 S18 paints separate ranked readings and a thin uninterrupted track beneath the link', async () => {
  await renderData(
    <KiChart
      {...props}
      type="bar-list"
      hrefField={{ field: 'href' }}
      data={{
        rows: [
          { ...april, href: '/april' },
          { month: 'May', revenue: 26 },
        ],
      }}
    />,
    [nativeTokenGroup],
  );
  const link = screen.getByRole('link', { name: /April.*52/ });
  expect(styles(within(link).getByText('April')).textDecorationLine).toBe('underline');
  expect(within(link).getByText('52')).toBeVisible();
  const fills = hosts('View').filter(
    (view) => styles(view).backgroundColor === '#bc4c26' && styles(view).height === 2,
  );
  expect(fills.map((view) => styles(view).width)).toEqual(['100%', '50%']);
});

it('S25 uses a line swatch for the combo line and a square swatch for the bars', async () => {
  await renderData(
    <KiChart
      {...props}
      type="combo"
      line={{ field: 'moving', label: 'Moving average' }}
      data={{ rows: [{ ...april, moving: 40 }] }}
    />,
    [nativeTokenGroup],
  );
  const legend = screen.getByLabelText('Legend');
  expect(legend).toHaveProp('role', 'list');
  expect(legend).not.toHaveProp('accessible', true);
  const swatches = legend.queryAll((node) => node.type === 'View' && styles(node).minWidth === 10);
  expect(swatches.map((node) => styles(node).minHeight)).toEqual([10, 2]);
});

it('S2 paints a contrasting scatter dot with a two-unit surface ring', async () => {
  await renderData(<KiChart {...trend} type="scatter" />, [nativeTokenGroup]);
  const dot = first(hosts('RNSVGCircle'));
  expect(dot.props.strokeWidth).toBe(2);
  expect(paint(dot.props.stroke)).toBe(paint('#ffffff'));
});

it('S3 paints a surface separator between contrasting donut slices', async () => {
  await renderData(
    <KiChart {...props} type="donut" data={{ rows: [april, { month: 'May', revenue: 30 }] }} />,
    [nativeTokenGroup],
  );
  const slice = first(hosts('RNSVGPath'));
  expect(slice.props.strokeWidth).toBe(2);
  expect(paint(slice.props.stroke)).toBe(paint('#ffffff'));
});

it.each([1, 2])(
  'S13 selects a scatter point when a touch lands 20 dp away from its center at font scale %s',
  async (fontScale) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale });
    const select = jest.fn();
    await renderData(<KiChart {...trend} type="scatter" onKiSelect={select} />, [nativeTokenGroup]);
    const dot = first(hosts('RNSVGCircle'));
    const surface = first(hosts('RNSVGRect').filter(({ props }) => props.responsible));
    const svg = svgHost().props;
    // Marks use viewBox coordinates, while native touches arrive in physical dp.
    const xScale = Number(svg.bbWidth) / Number(svg.vbWidth);
    const yScale = Number(svg.bbHeight) / Number(svg.vbHeight);
    await fireEvent.press(surface, {
      nativeEvent: {
        locationX: Number(dot.props.cx) * xScale,
        locationY: Number(dot.props.cy) * yScale - 20,
      },
    });
    expect(select).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith(expect.objectContaining({ category: trendRows[0]?.month }));
  },
);

it('S3 retains a contrast edge and a surface separator for a low-contrast custom slice', async () => {
  await renderData(
    <KiChart {...props} type="donut" data={{ rows: [april, { month: 'May', revenue: 30 }] }} />,
    [nativeTokenGroup],
    { tokens: { 'ki-chart-1': '#ffffff' } },
  );
  const marks = hosts('RNSVGPath');
  const outline = first(marks);
  const separator = first(marks.slice(1));
  expect(outline.props.d).toBe(separator.props.d);
  expect(outline.props.strokeWidth).toBe(4);
  expect(paint(outline.props.stroke)).not.toBe(paint('#ffffff'));
  expect(separator.props.strokeWidth).toBe(2);
  expect(paint(separator.props.stroke)).toBe(paint('#ffffff'));
});

it('[180 S38] shows no donut part as all or as nothing', async () => {
  await renderData(
    <KiChart
      {...props}
      type="donut"
      data={{
        rows: [
          { month: 'April', revenue: 997 },
          { month: 'May', revenue: 2 },
          { month: 'June', revenue: 1 },
        ],
      }}
    />,
    [nativeTokenGroup],
  );
  expect(screen.getByText('April · 997 · >99%')).toBeOnTheScreen();
  expect(screen.getByText('May · 2 · <1%')).toBeOnTheScreen();
});

it.each([
  [
    '[180 S36]',
    'keeps the end date labels inside a narrow drawing',
    'line',
    {
      x: { field: 'day', type: 'temporal' },
      y: { field: 'runs', type: 'quantitative' },
      data: {
        rows: ['01', '02', '03', '04', '05', '06'].map((day, index) => ({
          day: `2026-11-${day}`,
          runs: index + 1,
        })),
      },
    },
  ],
  [
    '[180 S37]',
    'fits a funnel in a narrow card without scrolling',
    'funnel',
    {
      x: { field: 'stage', type: 'nominal' },
      y: { field: 'runs', type: 'quantitative' },
      data: {
        rows: [
          { stage: 'Visits', runs: 12480 },
          { stage: 'Activated', runs: 4992 },
        ],
      },
    },
  ],
] as const)('%s %s', async (_, __, type, data) => {
  const getDimensions = Dimensions.get.bind(Dimensions);
  jest.spyOn(Dimensions, 'get').mockImplementation((name) => ({
    ...getDimensions(name),
    fontScale: 1,
  }));
  await renderData(<KiChart {...props} {...data} type={type} />, [nativeTokenGroup]);
  const frame = first(hosts('View').filter((host) => typeof host.props.onLayout === 'function'));
  await fireEvent(frame, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 280, height: 200 } },
  });
  expect(svgHost().props.vbWidth).toBe(280);
  expect(first(hosts('RCTScrollView')).props.scrollEnabled).toBe(false);
  if (type === 'line') {
    // The first date is set against the edge of the drawing, which holds it whole.
    expect(labelCoordinate('Nov 1, 2026', 'x')).toBe(1);
  }
});
