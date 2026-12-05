// @native:ki-chart
// @spec:180-ki-chart
import { expect, it, jest } from '@jest/globals';
import { KiChart } from '@kimen/react-native/ki-chart';
import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { tokens as chart } from '@kimen/react-native/theme/onmars/ki-chart';
import { Dimensions, I18nManager } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { first, hosts, svgHost } from './support.js';

const axes = ['Quality', 'Coverage', 'Cost', 'Speed', 'Size'];
const sankey: KiChartProps = {
  heading: 'Requests',
  description: 'Resolution flow',
  type: 'sankey',
  nodes: [
    { id: 'i', label: 'Intake', column: 0 },
    { id: 'r', label: 'Resolved', column: 1 },
  ],
  links: [{ source: 'i', target: 'r', value: 100 }],
};
const radar: KiChartProps = {
  heading: 'Quality',
  description: 'Model scores by axis',
  type: 'radar',
  axes,
  x: { field: 'axis', type: 'nominal' },
  y: { field: 'score', type: 'quantitative' },
  color: { field: 'model' },
  data: {
    rows: axes.flatMap((axis) => [
      { axis, score: 60, model: 'A' },
      { axis, score: 70, model: 'B' },
    ]),
  },
};

function bounds(name: string, verifyHalo = false) {
  interface LabelProps {
    x: readonly string[];
    y: readonly string[];
    matrix?: readonly number[];
    font: { fontSize: number; textAnchor: string };
  }
  const layers = hosts('RNSVGText').filter(
    (text) =>
      text.queryAll((span) => span.type === 'RNSVGTSpan' && span.props.content === name).length > 0,
  );
  const { props } = first(layers.filter((text) => text.props.testID === 'ki-chart-label-ink')) as {
    props: LabelProps;
  };
  if (verifyHalo) {
    const halo = first(layers.filter((text) => text.props.testID === 'ki-chart-label-halo'));
    expect(halo.props).toMatchObject({ x: props.x, y: props.y, font: props.font });
    expect(halo.props.matrix).toEqual(props.matrix);
  }
  const x = Number(props.x[0]);
  const { textAnchor, fontSize } = props.font;
  const advance = name.length * fontSize * 0.6;
  return {
    x,
    left: textAnchor === 'end' ? x - advance : x,
    right: textAnchor === 'start' ? x + advance : x,
  };
}

function setFontScale(fontScale: number) {
  const original = Dimensions.get.bind(Dimensions);
  jest
    .spyOn(Dimensions, 'get')
    .mockImplementation((window) => ({ ...original(window), fontScale }));
}

it.each([1, 2])('S9 S27 mirrors both Sankey label layers at %sx font scale', async (fontScale) => {
  setFontScale(fontScale);
  const direction = jest.replaceProperty(I18nManager, 'isRTL', false);
  const view = await renderData(<KiChart {...sankey} />, [chart]);
  const intake = bounds('Intake 100', true);
  const resolved = bounds('Resolved 100', true);
  const width = Number(svgHost().props.bbWidth);

  direction.replaceValue(true);
  await view.rerender(dataView(<KiChart {...sankey} />, [chart]));
  const rtlIntake = bounds('Intake 100', true);
  const rtlResolved = bounds('Resolved 100', true);
  expect(rtlIntake.right).toBeLessThanOrEqual(width);
  expect(rtlResolved.left).toBeGreaterThanOrEqual(0);
  expect(rtlIntake.left).toBeCloseTo(width - intake.right);
  expect(rtlResolved.right).toBeCloseTo(width - resolved.left);
});

it.each([
  ['S26 radar', radar],
  ['S28 Sankey', sankey],
] as const)('%s paints labels above the plot marks', async (_name, props) => {
  await renderData(<KiChart {...props} />, [chart]);
  const paint = svgHost().queryAll(({ type }) => type === 'RNSVGPath' || type === 'RNSVGText');
  const firstLabel = paint.findIndex(({ type }) => type === 'RNSVGText');
  expect(firstLabel).toBeGreaterThan(0);
  expect(paint.slice(firstLabel).every(({ type }) => type === 'RNSVGText')).toBe(true);
});

it.each([1, 2])('S9 mirrors both radar label layers at %sx font scale', async (fontScale) => {
  setFontScale(fontScale);
  const direction = jest.replaceProperty(I18nManager, 'isRTL', false);
  const view = await renderData(<KiChart {...radar} />, [chart]);
  const coverage = bounds('Coverage', true);
  const speed = bounds('Speed', true);
  const width = Number(svgHost().props.bbWidth);
  direction.replaceValue(true);
  await view.rerender(dataView(<KiChart {...radar} />, [chart]));
  expect(bounds('Coverage', true).left).toBeCloseTo(width - coverage.right);
  expect(bounds('Coverage', true).right).toBeCloseTo(width - coverage.left);
  expect(bounds('Speed', true).left).toBeCloseTo(width - speed.right);
  expect(bounds('Speed', true).right).toBeCloseTo(width - speed.left);
});

it('S9 keeps the tracker’s explicitly left-to-right anchors physical in RTL', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderData(
    <KiChart
      heading="Tracker"
      description="Service status"
      type="tracker"
      x={{ field: 'period', type: 'ordinal' }}
      y={{ field: 'service', type: 'nominal' }}
      color={{ field: 'status' }}
      statuses={{ up: { label: 'Operational', tone: 'success' } }}
      data={{ rows: [{ period: 'April', service: 'API', status: 'up' }] }}
    />,
    [chart],
  );
  const label = bounds('API');
  expect(label.right).toBe(Number(svgHost().props.bbWidth));
  expect(label.left).toBeLessThan(label.right);
});
