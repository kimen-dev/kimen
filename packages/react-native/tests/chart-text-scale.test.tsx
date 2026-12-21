// @native:ki-chart
// @spec:180-ki-chart
import { expect, it, jest } from '@jest/globals';
import { KiChart } from '@kimen/react-native/ki-chart';
import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { tokens as chart } from '@kimen/react-native/theme/onmars/ki-chart';
import { act, fireEvent } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { renderData } from './data-support.js';
import { first, hosts, paint, svgHost } from './support.js';

const input: KiChartProps = {
  heading: 'Revenue',
  description: 'Monthly revenue',
  type: 'bar',
  x: { field: 'month', type: 'nominal' },
  y: { field: 'revenue', type: 'quantitative' },
  data: {
    rows: [
      { month: 'April', revenue: 5200 },
      { month: 'May', revenue: 7100 },
    ],
  },
};

function plotMeasurements() {
  const dimension = svgHost().props as { bbWidth: string | number; bbHeight: string | number };
  const labels = hosts('RNSVGText').map(
    ({ props }) =>
      props as {
        x: readonly string[];
        y: readonly string[];
        font: { fontSize: string | number };
        matrix?: readonly number[];
      },
  );
  const lines = hosts('RNSVGLine');
  const [firstTick, secondTick] = lines;
  const firstLabel = first(labels);
  return {
    ...dimension,
    fontSize: Number(firstLabel.font.fontSize),
    textTransform: firstLabel.matrix?.[0] ?? 1,
    axisGutter: Number(firstTick?.props.x1),
    labelGutter: Number(firstLabel.x[0]),
    tickSpacing: Math.abs(Number(firstTick?.props.y1) - Number(secondTick?.props.y1)),
  };
}

it('S9 doubles SVG font size and physical label spacing on the same chart at 200%', async () => {
  const viewport = { width: 340, height: 640, scale: 2, fontScale: 1 };
  const previous = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
  Dimensions.set({ window: viewport, screen: viewport });
  const onKiSelect = jest.fn();
  const element = <KiChart {...input} onKiSelect={onKiSelect} />;
  const view = await renderData(element, [chart]);
  const normal = plotMeasurements();
  const large = { ...viewport, fontScale: 2 };
  await act(() => {
    Dimensions.set({ window: large, screen: large });
  });
  const enlarged = plotMeasurements();
  expect(enlarged.fontSize).toBe(normal.fontSize * 2);
  expect(Number(enlarged.bbHeight)).toBe(Number(normal.bbHeight) * 2);
  expect(Number(enlarged.bbWidth)).toBe(Number(normal.bbWidth) * 2);
  expect(enlarged.labelGutter).toBe(normal.labelGutter * 2);
  const ratio = Number(svgHost().props.bbWidth) / Number(svgHost().props.vbWidth);
  expect(enlarged.fontSize * enlarged.textTransform * ratio).toBe(normal.fontSize * 2);
  expect(enlarged.axisGutter * ratio).toBe(normal.axisGutter * 2);
  expect(enlarged.tickSpacing * ratio).toBe(normal.tickSpacing * 2);
  const hit = first(
    hosts('RNSVGRect').filter(({ props }) => paint(props.fill) === paint('#00000000')),
  );
  await fireEvent.press(hit, {
    nativeEvent: { locationX: (normal.axisGutter + 40) * 2, locationY: 72 * 2 },
  });
  expect(onKiSelect).toHaveBeenCalledWith(expect.objectContaining({ category: 'April' }));
  await view.unmount();
  Dimensions.set(previous);
});

it('S9 resolves SVG tick weight from the body weight token override', async () => {
  await renderData(<KiChart {...input} />, [chart], {
    tokens: { 'ki-typography-weight-body-normal': 700 },
  });
  const label = first(hosts('RNSVGText'));
  expect(label.props.font).toMatchObject({ fontWeight: 700 });
});

it('S9 reserves the complete localized horizontal end tick inside a scrollable plot', async () => {
  await renderData(
    <KiChart
      {...input}
      orientation="horizontal"
      lang="de-DE"
      y={{ field: 'revenue', type: 'quantitative', format: { notation: 'standard' } }}
      data={{ rows: [{ month: 'April', revenue: 3000 }] }}
    />,
    [chart],
  );
  const tick = first(
    hosts('RNSVGText').filter((node) =>
      node.children.some((child) => typeof child !== 'string' && child.props.content === '3.000'),
    ),
  );
  expect(
    Number(svgHost().props.vbWidth) - Number((tick.props.x as readonly (string | number)[])[0]),
  ).toBeGreaterThanOrEqual(17.5);
});

it('S9 gives typography overrides the same SVG geometry as system text scale', async () => {
  const { selectNativeTheme } = await import('@kimen/react-native/theme/onmars');
  const theme = selectNativeTheme();
  const caption = theme.typography['caption-1'];
  const heading = theme.typography['heading-1'];
  const view = await renderData(<KiChart {...input} />, [chart]);
  const normal = plotMeasurements();
  await view.unmount();
  await renderData(<KiChart {...input} />, [chart], {
    typography: {
      'caption-1': {
        ...caption,
        fontSize: caption.fontSize * 2,
        lineHeight: caption.lineHeight * 2,
      },
      'heading-1': {
        ...heading,
        fontSize: heading.fontSize * 2,
        lineHeight: heading.lineHeight * 2,
      },
    },
  });
  const enlarged = plotMeasurements();
  expect(enlarged.fontSize).toBe(normal.fontSize * 2);
  expect(Number(enlarged.bbWidth)).toBe(Number(normal.bbWidth) * 2);
  expect(Number(enlarged.bbHeight)).toBe(Number(normal.bbHeight) * 2);
  expect(enlarged.fontSize * enlarged.textTransform).toBe(normal.fontSize);
});
