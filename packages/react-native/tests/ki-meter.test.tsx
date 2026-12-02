// @native:ki-meter
// @spec:244-ki-meter
import { expect, it, jest } from '@jest/globals';
import { KiMeter } from '@kimen/react-native/ki-meter';
import { tokens as meter } from '@kimen/react-native/theme/onmars/ki-meter';
import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { renderData } from './data-support.js';
import { first, hosts, paint } from './support.js';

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
