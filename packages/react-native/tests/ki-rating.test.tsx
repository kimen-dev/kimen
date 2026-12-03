// @native:ki-rating
// @spec:120-ki-rating

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { KiRating } from '@kimen/react-native/ki-rating';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialRating } from '@kimen/react-native/theme/material3/ki-rating';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens } from '@kimen/react-native/theme/onmars/ki-rating';
import { hosts, paint, renderThemed, styles, themed } from './support.js';

it('S4 S5 S6 S9 S16 announces one adjustable score and performs bounded steps', async () => {
  const change = jest.fn();
  const view = await renderThemed(
    <KiRating label="Quality" value={2} max={3} precision={0.5} onKiChange={change} />,
    { groups: [tokens] },
  );
  const control = screen.getByRole('adjustable', { name: 'Quality' });
  expect(control.props.accessibilityValue).toEqual({ min: 0, max: 3, now: 2, text: '2 of 3' });
  await fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenLastCalledWith({ value: 2.5 });

  await view.rerender(
    themed(<KiRating label="Quality" value={3} max={3} onKiChange={change} />, {
      groups: [tokens],
    }),
  );
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(change).toHaveBeenCalledTimes(1);
});

it.each([
  { direction: 'ltr', x: 8 },
  { direction: 'rtl', x: 36 },
] as const)(
  'S2 S3 S7 S17 commits a half step from a touch-sized target in $direction',
  async ({ direction, x }) => {
    jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
    const change = jest.fn();
    await renderThemed(<KiRating label="Quality" precision={0.5} onKiChange={change} />, {
      groups: [tokens],
    });
    const target = hosts('View').find((host) => styles(host).minHeight === 44);
    if (!target) throw new Error('Missing 44 dp rating target');
    await fireEvent.press(target, { nativeEvent: { locationX: x } });
    expect(change).toHaveBeenLastCalledWith({ value: 0.5 });
    await fireEvent.press(target, { nativeEvent: { locationX: 44 - x } });
    expect(change).toHaveBeenLastCalledWith({ value: 1 });
  },
);

it('S1 S8 S20 shows read-only half-step artwork with a passive accessible image', async () => {
  await renderThemed(
    <KiRating
      readonly
      label="Quality"
      value={1.5}
      max={2}
      iconName="heart"
      optionLabel="{value} hearts"
      optionSingularLabel="{value} heart"
    />,
    { groups: [tokens] },
  );
  expect(screen.getByRole('image', { name: 'Rated 1.5 out of 2' }).props.focusable).toBe(false);
  expect(screen.queryByRole('adjustable')).toBeNull();
  expect(hosts('RNSVGSvgView')).toHaveLength(3);
});

it('S18 S19 diagnoses an unavailable glyph and stale star labels in development', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await renderThemed(<KiRating label="Quality" iconName="not-registered" />, { groups: [tokens] });
  expect(hosts('RNSVGSvgView')).toHaveLength(5);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('uses star'));
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('option-singular-label'));
});

it.each([
  { theme: selectNativeTheme, group: tokens, scheme: 'light', tone: undefined },
  { theme: selectNativeTheme, group: tokens, scheme: 'dark', tone: 'primary' },
  { theme: material, group: materialRating, scheme: 'light', tone: 'primary' },
  { theme: material, group: materialRating, scheme: 'dark', tone: 'neutral' },
] as const)(
  'S14 S15 S21 S22 S23 S24 uses the generated $scheme $tone palette',
  async ({ theme, group, scheme, tone }) => {
    await renderThemed(
      <KiRating label="Quality" {...(tone === undefined ? {} : { tone })} value={1} max={2} />,
      {
        theme,
        groups: [group],
        scheme,
      },
    );
    const paths = hosts('RNSVGGroup');
    expect(paths[0]?.props.fill).toBeDefined();
    expect(paint(paths[0]?.props.fill)).not.toEqual(paint(paths[1]?.props.fill));
  },
);

it('S9 lets a completion callback read the committed uncontrolled rating', async () => {
  const completion = jest.fn(
    () => screen.getByRole('adjustable').props.accessibilityValue as unknown,
  );
  await renderThemed(<KiRating label="Quality" precision={0.5} onKiChange={completion} />, {
    groups: [tokens],
  });
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(completion).toHaveBeenCalledTimes(1);
  expect(completion).toHaveReturnedWith(expect.objectContaining({ now: 0.5 }));
});
