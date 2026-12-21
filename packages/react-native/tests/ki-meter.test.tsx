// @native:ki-meter
// @spec:244-ki-meter
import { expect, it, jest } from '@jest/globals';
import { KiMeter } from '@kimen/react-native/ki-meter';
import { tokens as meter } from '@kimen/react-native/theme/onmars/ki-meter';
import { act, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Platform } from 'react-native';
import { renderData } from './data-support.js';
import { first, hosts, paint, styles } from './support.js';

it('S1 presents a 72 percent storage bar and readable unit', async () => {
  await renderData(<KiMeter label="Storage" value={72} unit="GB" />, [meter]);
  expect(screen.getByText('72 GB', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(first(hosts('RNSVGPath')).props.d).toMatch(/^M0 0h72V/u);
});

it('S2 shows three neutral bands and an exact reference marker', async () => {
  await renderData(
    <KiMeter
      label="Response time"
      max={600}
      value={380}
      target={450}
      bands="100,300"
      unit="ms"
      variant="bullet"
    />,
    [meter],
  );
  expect(hosts('RNSVGPath')).toHaveLength(4);
  expect(first(hosts('RNSVGLine')).props.x1).toBe(75);
  expect(screen.getByText('Target: 450 ms', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S3 puts the reading and reference into a half-ring gauge', async () => {
  await renderData(<KiMeter label="Score" value={88} target={85} variant="gauge" />, [meter]);
  expect(hosts('RNSVGPath')).toHaveLength(3);
  expect(hosts('RNSVGLine')).toHaveLength(2);
  expect(screen.getByText('88', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S4 exposes the bounds, unit and warning in a named accessible reading', async () => {
  await renderData(
    <KiMeter
      label="Quota"
      value={90}
      unit="%"
      thresholds={[{ at: 90, tone: 'warning', status: 'Near the monthly limit' }]}
    />,
    [meter],
  );
  const reading = screen.getByRole('meter', { name: 'Quota' });
  expect(reading.props.accessibilityValue).toEqual({
    min: 0,
    max: 100,
    now: 90,
    text: '90%, Near the monthly limit',
  });
  expect(
    screen.getByText('Near the monthly limit', { includeHiddenElements: true }),
  ).toBeOnTheScreen();
  expect(hosts('RNSVGSvgView')).toHaveLength(2);
});

it('S5 S6 repaints the track and keeps the Android reading out of hardware traversal', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderData(<KiMeter label="Storage" value={72} />, [meter], {
    tokens: { 'ki-meter-track-color': '#345678' },
  });
  expect(paint(first(hosts('RNSVGRect')).props.fill)).toBe(paint('#345678'));
  const reading = first(
    hosts('View').filter(({ props }) => props.accessibilityLabel === 'Storage'),
  );
  expect(reading.props).toMatchObject({ accessible: false, importantForAccessibility: 'yes' });
});

it('S4 exposes exact localized fractional bounds without an Android hardware focus stop', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderData(<KiMeter label="Flow" min={0.1} max={0.9} value={0.5} unit="L" />, [meter]);
  const meterHost = first(hosts('View').filter(({ props }) => props.accessibilityLabel === 'Flow'));
  const format = (value: number) => new Intl.NumberFormat().format(value);
  expect(meterHost.props).toMatchObject({
    accessible: false,
    importantForAccessibility: 'yes',
    accessibilityValue: { text: expect.stringContaining(format(0.1)) },
  });
  expect(meterHost.props.accessibilityValue).toEqual({
    text: expect.stringContaining(format(0.9)),
  });
});

it('S4 preserves exact localized bounds when Android float32 rounds adjacent integers together', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderData(
    <KiMeter label="Storage" min={16777216} max={16777217} value={16777217} unit="B" />,
    [meter],
  );
  const reading = first(
    hosts('View').filter(({ props }) => props.accessibilityLabel === 'Storage'),
  );
  const format = (value: number) => new Intl.NumberFormat().format(value);
  expect(reading.props.accessible).toBe(false);
  expect(reading.props.accessibilityValue).toEqual({
    text: `${format(16777217)} B, ${format(16777216)} B – ${format(16777217)} B`,
  });
});

it.each([false, true])('S4 fills every track at the exact upper bound (RTL %s)', async (rtl) => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.replaceProperty(I18nManager, 'isRTL', rtl);
  const min = 16_777_216;
  const max = 16_777_217;
  const format = (value: number) => new Intl.NumberFormat().format(value);
  await renderData(
    <>
      <KiMeter label="Bar" min={min} max={max} value={max} unit="B" />
      <KiMeter label="Bullet" min={min} max={max} value={max} unit="B" variant="bullet" />
      <KiMeter label="Gauge" min={min} max={max} value={max} unit="B" variant="gauge" />
    </>,
    [meter],
  );
  const tokens = meter.select({});
  for (const label of ['Bar', 'Bullet', 'Gauge']) {
    const surface = first(hosts('View').filter(({ props }) => props.accessibilityLabel === label));
    expect(surface.props.accessibilityValue).toEqual({
      text: `${format(max)} B, ${format(min)} B – ${format(max)} B`,
    });
    expect(styles(surface).direction).toBe(rtl ? 'rtl' : 'ltr');
    const fill = surface.queryAll((node) => node.type.startsWith('RNSVGPath')).at(-1);
    if (label === 'Gauge') {
      expect(fill?.props.d).toBe('M14 68 A54 54 0 0 1 122 68');
      expect(fill?.props.strokeDasharray).toEqual([54 * Math.PI, 54 * Math.PI]);
      const group = surface.queryAll((node) => node.type.startsWith('RNSVGGroup')).at(-1);
      expect(group).toBeDefined();
      if (rtl) expect(group?.props.matrix).toEqual([-1, 0, 0, 1, 136, 0]);
      else expect(group?.props.matrix).toBeUndefined();
    } else {
      const bullet = label === 'Bullet';
      const top = bullet ? tokens['ki-meter-marker-inset'] : 0;
      const height = tokens[bullet ? 'ki-meter-bullet-size' : 'ki-meter-track-size'];
      if (top === undefined || height === undefined) throw new Error('Expected meter track tokens');
      expect(fill?.props.d).toBe(`M0 ${String(top)}h100V${String(height - top)}H0Z`);
    }
  }
});

const trackView = () =>
  first(hosts('View').filter((node) => styles(node).borderWidth !== undefined));

it('S8 keeps the round track and hairline edge of a bare bar', async () => {
  await renderData(<KiMeter label="Storage" value={72} unit="GB" />, [meter]);
  const tokens = meter.select({});
  const edge = tokens['ki-meter-track-edge-width'];
  // A missing size token turns the radius into NaN and fails the check.
  const size = tokens['ki-meter-track-size'] ?? Number.NaN;
  expect(edge).toBeGreaterThan(0);
  expect(styles(trackView())).toMatchObject({ borderWidth: edge, borderRadius: size / 2 });
});

it('S9 draws a flat bar through the track radius, edge and size tokens', async () => {
  await renderData(<KiMeter label="Storage" value={72} unit="GB" />, [meter], {
    tokens: {
      'ki-meter-track-radius': 2,
      'ki-meter-track-edge-width': 0,
      'ki-meter-track-size': 6,
      'ki-meter-track-color': '#345678',
    },
  });
  expect(styles(trackView())).toMatchObject({ borderWidth: 0, borderRadius: 2 });
  expect(first(hosts('RNSVGSvgView')).props.vbHeight).toBe(6);
  expect(paint(first(hosts('RNSVGRect')).props.fill)).toBe(paint('#345678'));
});

it.each([
  ['success', '#2c6a2b'],
  ['warning', '#945b05'],
  ['danger', '#c21a45'],
] as const)(
  'S4 paints the %s status and glyph in tone ink with smaller target text',
  async (tone, color) => {
    await renderData(
      <KiMeter label="Quota" variant="bullet" value={90} target={85} status="Status" tone={tone} />,
      [meter],
    );
    const hidden = { includeHiddenElements: true };
    const label = screen.getByText('Quota', hidden);
    const target = screen.getByText('Target: 85', hidden);
    const status = screen.getByText('Status', hidden);
    expect(styles(target)).toMatchObject({ fontSize: 12, color: '#5e5953' });
    expect(styles(target).fontSize).toBeLessThan(Number(styles(label).fontSize));
    expect(styles(status)).toMatchObject({ fontSize: 12, color });
    expect(hosts('RNSVGGroup').some((node) => paint(node.props.stroke) === paint(color))).toBe(
      true,
    );
  },
);

it('S3 increases the gauge for doubled reading typography without splitting 100%', async () => {
  const { selectNativeTheme } = await import('@kimen/react-native/theme/onmars');
  const heading = selectNativeTheme().typography['heading-1'];
  await renderData(<KiMeter label="Quota" variant="gauge" value={100} unit="%" />, [meter], {
    typography: {
      'heading-1': {
        ...heading,
        fontSize: heading.fontSize * 2,
        lineHeight: heading.lineHeight * 2,
      },
    },
  });
  const reading = screen.getByText('100%', { includeHiddenElements: true });
  const gauge = first(hosts('RNSVGSvgView'));
  expect(Number(gauge.props.bbWidth)).toBeGreaterThanOrEqual(240);
  expect(Number(gauge.props.bbHeight)).toBeGreaterThanOrEqual(137);
  expect(styles(reading).fontSize).toBe(44);
  expect(styles(reading).textAlign).toBe('center');
});

it('S3 gives the same gauge geometry to the OS text scale and a doubled theme reading', async () => {
  const { selectNativeTheme } = await import('@kimen/react-native/theme/onmars');
  const heading = selectNativeTheme().typography['heading-1'];
  const previous = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
  const normal = { ...previous.window, fontScale: 1 };
  const enlarged = { ...normal, fontScale: 2 };
  const input = <KiMeter label="Quota" variant="gauge" value={100} unit="%" />;
  Dimensions.set({ window: enlarged, screen: enlarged });
  const view = await renderData(input, [meter]);
  const systemWidth = first(hosts('RNSVGSvgView')).props.bbWidth;
  await view.unmount();
  await act(() => {
    Dimensions.set({ window: normal, screen: normal });
  });
  const preview = await renderData(input, [meter], {
    typography: {
      'heading-1': {
        ...heading,
        fontSize: heading.fontSize * 2,
        lineHeight: heading.lineHeight * 2,
      },
    },
  });
  expect(first(hosts('RNSVGSvgView')).props.bbWidth).toBe(systemWidth);
  await preview.unmount();
  Dimensions.set(previous);
});
