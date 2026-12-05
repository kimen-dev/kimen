// @native:ki-chart
// @spec:180-ki-chart
import { expect, it, jest } from '@jest/globals';
import { KiChart } from '@kimen/react-native/ki-chart';
import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { tokens as chart } from '@kimen/react-native/theme/onmars/ki-chart';
import { I18nManager } from 'react-native';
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

function bounds(name: string) {
  interface LabelProps {
    x: readonly string[];
    font: { fontSize: number; textAnchor: string };
  }
  const label = first(
    hosts('RNSVGText').filter(
      (text) =>
        text.queryAll((span) => span.type === 'RNSVGTSpan' && span.props.content === name).length >
        0,
    ),
  );
  const props = label.props as LabelProps;
  const x = Number(props.x[0]);
  const { textAnchor, fontSize } = props.font;
  const advance = name.length * fontSize * 0.6;
  return {
    x,
    left: textAnchor === 'end' ? x - advance : x,
    right: textAnchor === 'start' ? x + advance : x,
  };
}

it('S9 S27 mirrors inward Sankey endpoint label bounds', async () => {
  const direction = jest.replaceProperty(I18nManager, 'isRTL', false);
  const view = await renderData(<KiChart {...sankey} />, [chart]);
  const intake = bounds('Intake 100');
  const resolved = bounds('Resolved 100');
  const width = Number(svgHost().props.bbWidth);

  direction.replaceValue(true);
  await view.rerender(dataView(<KiChart {...sankey} />, [chart]));
  const rtlIntake = bounds('Intake 100');
  const rtlResolved = bounds('Resolved 100');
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

it('S9 mirrors the radar axis label bounds with its spoke', async () => {
  const direction = jest.replaceProperty(I18nManager, 'isRTL', false);
  const view = await renderData(<KiChart {...radar} />, [chart]);
  const coverage = bounds('Coverage');
  const speed = bounds('Speed');
  const width = Number(svgHost().props.bbWidth);
  direction.replaceValue(true);
  await view.rerender(dataView(<KiChart {...radar} />, [chart]));
  expect(bounds('Coverage').left).toBeCloseTo(width - coverage.right);
  expect(bounds('Coverage').right).toBeCloseTo(width - coverage.left);
  expect(bounds('Speed').left).toBeCloseTo(width - speed.right);
  expect(bounds('Speed').right).toBeCloseTo(width - speed.left);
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
