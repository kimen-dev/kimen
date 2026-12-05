// @native:ki-chart
// @spec:180-ki-chart
import { KiChart } from '@kimen/react-native/ki-chart';
import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { tokens as nativeTokenGroup } from '@kimen/react-native/theme/onmars/ki-chart';
import { fireEvent, screen } from '@testing-library/react-native';
import { expect, it, jest } from '@jest/globals';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { dataView, renderData } from './data-support.js';

import { first, hosts, paint, svgHost } from './support.js';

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

it('S1 S4 S9 S13 draws and activates a measured, horizontally scrollable comparison', async () => {
  const onKiSelect = jest.fn();
  const data = {
    rows: Array.from({ length: 16 }, (_, index) => ({
      month: `Month ${String(index)}`,
      revenue: index + 10,
      series: 'Actual',
    })),
  };
  const rendered = await renderData(<KiChart {...props} data={data} onKiSelect={onKiSelect} />, [
    nativeTokenGroup,
  ]);
  expect(hosts('RNSVGPath').length).toBeGreaterThanOrEqual(16);
  expect(svgHost().props.vbWidth).toBeGreaterThanOrEqual(16 * 44);
  const target = first(hosts('RNSVGRect').filter(({ props }) => props.responsible));
  await fireEvent.press(target, { nativeEvent: { locationX: 120, locationY: 72 } });
  expect(onKiSelect).toHaveBeenCalledTimes(1);
  const before = first(hosts('RNSVGPath')).props.d;
  await rendered.rerender(
    dataView(
      <KiChart
        {...props}
        orientation="horizontal"
        stacked
        color={{ field: 'series' }}
        data={data}
      />,
      [nativeTokenGroup],
    ),
  );
  expect(first(hosts('RNSVGPath')).props.d).not.toBe(before);
});

it('S2 draws trend, area and scatter marks on the same pair of measures', async () => {
  const points: KiChartProps = {
    ...props,
    x: { field: 'month', type: 'quantitative' },
    data: {
      rows: [
        { month: 1, revenue: 52 },
        { month: 2, revenue: 80 },
      ],
    },
  };
  const view = await renderData(<KiChart {...points} type="line" />, [nativeTokenGroup]);
  expect(hosts('RNSVGPath').length).toBeGreaterThan(0);
  await view.rerender(dataView(<KiChart {...points} type="area" />, [nativeTokenGroup]));
  expect(hosts('RNSVGPath').length).toBeGreaterThan(1);
  await view.rerender(dataView(<KiChart {...points} type="scatter" />, [nativeTokenGroup]));
  expect(hosts('RNSVGCircle')).toHaveLength(2);
});

it('S3 identifies donut parts and exposes their shares', async () => {
  await renderData(
    <KiChart
      {...props}
      centerLabel="Total revenue"
      type="donut"
      data={{ rows: [april, { month: 'May', revenue: 48 }] }}
    />,
    [nativeTokenGroup],
  );
  expect(hosts('RNSVGPath')).toHaveLength(2);
  expect(screen.getByText('April · 52 · 52%')).toBeOnTheScreen();
});

it('S10 uses stronger grid and baseline inks in increased contrast', async () => {
  const graphic = <KiChart {...props} />;
  const view = await renderData(graphic, [nativeTokenGroup], { scheme: 'light' });
  const before = first(hosts('RNSVGLine')).props.stroke;
  await view.rerender(
    dataView(graphic, [nativeTokenGroup], {
      scheme: 'light',
      theme: (options) => selectNativeTheme({ ...options, increasedContrast: true }),
    }),
  );
  expect(first(hosts('RNSVGLine')).props.stroke).not.toEqual(before);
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
  expect(screen.getByRole('button', { name: /20.*30.*2/ })).toBeOnTheScreen();
  expect(screen.getByText(/Reference.*15/)).toBeOnTheScreen();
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
