// @native:ki-context-meter
// @spec:211-ki-context-meter
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { hosts, reducedMotionTheme, renderThemed, styles } from './support.js';
import { dispatchPointer } from './pointer-support.js';
import { KiContextMeter } from '@kimen/react-native/ki-context-meter';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiContextMeterTokens } from '@kimen/react-native/theme/onmars/ki-context-meter';

const options = {
  groups: [KiButtonTokens, KiIconTokens, KiIconButtonTokens, KiSpinnerTokens, KiContextMeterTokens],
};

it('S1 S2 S3 exposes usage and reveals the inline breakdown on the same focusable action', async () => {
  const onKiCompact = jest.fn();
  await renderThemed(
    <KiContextMeter
      used={128000}
      max={200000}
      segments={[{ label: 'Files', value: 52100 }]}
      compactable
      onKiCompact={onKiCompact}
    />,
    options,
  );
  expect(
    screen.getByRole('progressbar', { name: 'Context used' }).props.accessibilityValue,
  ).toEqual({ min: 0, max: 200000, now: 128000, text: '64% of 200K tokens' });
  const trigger = () => screen.getByRole('button', { name: 'Context used: 64%' });
  expect(trigger().props.focusable).toBe(true);
  const circles = hosts('RNSVGCircle');
  expect(circles.map(({ props }) => Number(props.strokeWidth))).toEqual([4, 4]);
  expect(circles[1]?.props.strokeLinecap).toBe(1);
  const dash = circles[1]?.props.strokeDasharray as readonly [string, string];
  expect(Number(dash[0]) / Number(dash[1])).toBeCloseTo(0.64);
  expect(
    hosts('RNSVGSvgView').some(
      ({ props }) => Number(props.bbWidth) === 18 && Number(props.bbHeight) === 18,
    ),
  ).toBe(true);
  await fireEvent(trigger(), 'pressIn');
  expect(styles(trigger()).transform).toEqual([{ scale: 0.98 }]);
  expect(styles(trigger()).backgroundColor).toBeDefined();
  await fireEvent(trigger(), 'pressOut');
  expect(styles(trigger()).transform).toBeUndefined();
  expect(screen.queryByText('Files')).toBeNull();
  await fireEvent(trigger(), 'accessibilityTap');
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: true });
  expect(screen.getByText('Files')).toBeOnTheScreen();
  expect(screen.getByText('52.1K')).toBeOnTheScreen();
  expect(screen.getByText('Free')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Compact conversation' }));
  expect(onKiCompact).toHaveBeenCalledTimes(1);
  await fireEvent.press(trigger());
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: false });
  expect(screen.queryByText('Files')).toBeNull();
});

it('S4 S5 presents a threshold warning and honors trigger colors', async () => {
  await renderThemed(<KiContextMeter used={91} max={100} />, {
    ...options,
    tokens: { 'ki-context-meter-trigger-fg': '#123456' },
  });
  expect(screen.getByText('Almost full')).toBeOnTheScreen();
  expect(styles(screen.getByText('91%'))).toMatchObject({ color: '#123456' });
});

it('S3 S5 paints hover and press while reduced motion keeps the trigger still', async () => {
  await renderThemed(<KiContextMeter used={10} max={100} />, {
    ...options,
    theme: reducedMotionTheme,
    tokens: {
      'ki-button-quaternary-neutral-hover-bg': '#e0e0e0',
      'ki-button-quaternary-neutral-active-bg': '#cccccc',
    },
  });
  const trigger = screen.getByRole('button', { name: 'Context used: 10%' });
  await dispatchPointer(trigger, 'pointerEnter', 'mouse');
  expect(styles(trigger).backgroundColor).toBe('#e0e0e0');
  await fireEvent(trigger, 'pressIn');
  expect(styles(trigger)).toMatchObject({ backgroundColor: '#cccccc', transform: undefined });
});
