// @native:ki-chart
// @spec:180-ki-chart
import { expect, it } from '@jest/globals';
import { KiChart } from '@kimen/react-native/ki-chart';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { formContrast } from '../src/form-contrast.js';
import { first, hosts, paint, svgHost } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

const onmars = themeSelector('onmars');
const onmarsChart = first(themeGroups('onmars', 'ki-chart'));

const base = {
  heading: 'Revenue',
  description: 'Monthly revenue',
  x: { field: 'month', type: 'nominal' },
  y: { field: 'revenue', type: 'quantitative' },
} as const;

function area(count: number) {
  return Array.from({ length: count }, (_, index) => [
    { month: 'April', revenue: 52, series: `Series ${String(index + 1)}` },
    { month: 'May', revenue: 80, series: `Series ${String(index + 1)}` },
  ]).flat();
}

function css(brush: unknown, opacity = 1): string {
  const color = paint(brush);
  if (typeof color !== 'number') throw new Error('Expected native paint');
  const rgb = (color & 0xffffff).toString(16).padStart(6, '0');
  return `#${rgb}${Math.round((color >>> 24) * opacity)
    .toString(16)
    .padStart(2, '0')}`;
}

function blend(over: string, under: string): string {
  const alpha = parseInt(over.slice(7, 9), 16) / 255;
  const composite = [1, 3, 5].map((start) =>
    Math.round(
      parseInt(over.slice(start, start + 2), 16) * alpha +
        parseInt(under.slice(start, start + 2), 16) * (1 - alpha),
    )
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${composite.join('')}`;
}

function expectLabelHalo(name: string | number, surface: string) {
  const marks = svgHost().queryAll(({ type }) =>
    ['RNSVGPath', 'RNSVGRect', 'RNSVGLine', 'RNSVGCircle', 'RNSVGText'].includes(type),
  );
  const label = marks.filter(
    (label) =>
      label.type === 'RNSVGText' &&
      label.queryAll((node) => node.type === 'RNSVGTSpan' && node.props.content === name).length >
        0,
  );
  expect(label).toHaveLength(2);
  const [halo, ink] = label;
  if (!halo || !ink) throw new Error('Expected two layers of label paint');
  expect(marks.slice(0, marks.indexOf(halo)).some(({ type }) => type !== 'RNSVGText')).toBe(true);
  expect(marks.slice(marks.indexOf(halo)).every(({ type }) => type === 'RNSVGText')).toBe(true);
  expect(halo.props.x).toEqual(ink.props.x);
  expect(halo.props.y).toEqual(ink.props.y);
  expect(Number(halo.props.strokeWidth)).toBeGreaterThan(0);
  const inkColor = css(ink.props.fill);
  expect(formContrast(inkColor, css(halo.props.stroke), surface)).toBeGreaterThanOrEqual(4.5);
  return inkColor;
}

it('S28 keeps Sankey endpoint labels readable over the inactive and active flow', async () => {
  const surface = onmarsChart.select({ scheme: 'light' })['ki-chart-bg'];
  if (!surface) throw new Error('Expected chart background');
  await render(
    <KimenThemeProvider theme={onmars} scheme="light" groups={[onmarsChart]}>
      <KiChart
        {...base}
        type="sankey"
        nodes={[
          { id: 'i', label: 'Intake', column: 0 },
          { id: 'r', label: 'Resolved', column: 1 },
        ]}
        links={[{ source: 'i', target: 'r', value: 100 }]}
      />
    </KimenThemeProvider>,
  );
  const flow = () =>
    first(
      hosts('RNSVGPath').filter(
        ({ props }) => typeof props.d === 'string' && props.d.endsWith('Z'),
      ),
    );
  expect(Number(flow().props.fillOpacity)).toBeLessThan(1);
  expectLabelHalo('Intake 100', surface);
  expectLabelHalo('Resolved 100', surface);
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  await fireEvent.press(screen.getByRole('button', { name: /Intake.*Resolved.*100/u }));
  expect(Number(flow().props.fillOpacity)).toBe(1);
  const ink = expectLabelHalo('Intake 100', surface);
  expectLabelHalo('Resolved 100', surface);
  expect(formContrast(ink, css(flow().props.fill), surface)).toBeLessThan(4.5);
});

it('S26 paints a readable radar label above the plot marks', async () => {
  const surface = onmarsChart.select({ scheme: 'light' })['ki-chart-bg'];
  if (!surface) throw new Error('Expected chart background');
  const axes = ['Quality', 'Coverage', 'Cost', 'Speed', 'Size'];
  await render(
    <KimenThemeProvider theme={onmars} scheme="light" groups={[onmarsChart]}>
      <KiChart
        {...base}
        type="radar"
        axes={axes}
        color={{ field: 'series' }}
        data={{
          rows: axes.flatMap((month) => [
            { month, revenue: 52, series: 'A' },
            { month, revenue: 61, series: 'B' },
          ]),
        }}
      />
    </KimenThemeProvider>,
  );
  expectLabelHalo('Quality', surface);
});

it.each(themeProfiles)(
  'S4 keeps both guide bands distinct across area fills in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const theme = themeSelector(name);
    const group = first(themeGroups(name, 'ki-chart'));
    const mode = { scheme, increasedContrast };
    const surface = group.select(mode)['ki-chart-bg'];
    if (surface === undefined) throw new Error('Expected chart background');
    const chart = (count: number) => (
      <KimenThemeProvider theme={(options) => theme({ ...options, ...mode })} groups={[group]}>
        <KiChart {...base} type="area" color={{ field: 'series' }} data={{ rows: area(count) }} />
      </KimenThemeProvider>
    );
    const view = await render(chart(3));
    await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
    await fireEvent.press(screen.getByRole('button', { name: /April.*Series 1.*52/ }));
    const verify = (count: number) => {
      const areaFills = hosts('RNSVGPath')
        .map(({ props }) => props as { opacity: number; fill?: unknown })
        .filter(({ opacity, fill }) => opacity < 1 && fill != null);
      expect(areaFills).toHaveLength(count);
      const guides = hosts('RNSVGLine')
        .map(
          ({ props }) =>
            props as {
              stroke: unknown;
              strokeWidth: string | number;
              strokeDasharray?: unknown;
            },
        )
        .filter(({ strokeDasharray }) => Array.isArray(strokeDasharray));
      expect(guides).toHaveLength(2);
      const [halo, ink] = guides;
      if (!halo || !ink) throw new Error('Expected guide bands');
      expect(Number(halo.strokeWidth)).toBeGreaterThan(Number(ink.strokeWidth));
      expect(formContrast(css(ink.stroke), css(halo.stroke), surface)).toBeGreaterThanOrEqual(3);
      let fill = surface;
      for (const layer of areaFills) {
        fill = blend(css(layer.fill, layer.opacity), fill);
        expect(
          Math.max(
            formContrast(css(ink.stroke), fill, surface),
            formContrast(css(halo.stroke), fill, surface),
          ),
        ).toBeGreaterThanOrEqual(3);
      }
    };
    verify(3);
    await view.rerender(chart(8));
    await fireEvent.press(screen.getByRole('button', { name: /April.*Series 1.*52/ }));
    verify(8);
  },
);

it.each(themeProfiles)(
  'S15 S19 paints readable tracker cell codes in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const select = themeSelector(name);
    const chart = first(themeGroups(name, 'ki-chart'));
    const preferences = { scheme, increasedContrast };
    await render(
      <KimenThemeProvider
        theme={(settings) => select({ ...settings, ...preferences })}
        groups={[chart]}
      >
        <KiChart
          {...base}
          type="tracker"
          x={{ field: 'when', type: 'ordinal' }}
          y={{ field: 'service', type: 'nominal' }}
          color={{ field: 'status' }}
          statuses={{
            down: { label: 'Outage', tone: 'danger' },
            up: { label: 'Operational', tone: 'success' },
          }}
          data={{
            rows: [
              { when: 'May', service: 'API', status: 'down' },
              { when: 'June', service: 'Web', status: 'up' },
            ],
          }}
        />
      </KimenThemeProvider>,
    );
    expect(screen.getByText('Outage')).toBeOnTheScreen();
    expect(screen.getByText('Operational')).toBeOnTheScreen();
    expect(screen.getAllByText(/^(1|2)$/)).toHaveLength(2);
    const surface = chart.select(preferences)['ki-chart-bg'];
    const ink = select(preferences).tokens['ki-text-danger-high-em'];
    if (surface === undefined) throw new Error('Expected chart background');
    const code = first(
      hosts('RNSVGText').filter(
        (label) =>
          label.queryAll((span) => span.type === 'RNSVGTSpan' && span.props.content === '1')
            .length > 0,
      ),
    );
    expect(formContrast(css(code.props.fill), ink, surface)).toBeGreaterThanOrEqual(4.5);
  },
);
