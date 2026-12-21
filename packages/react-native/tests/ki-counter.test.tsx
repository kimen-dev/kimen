// @native:ki-counter
// @spec:072-ki-counter
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Text, View } from 'react-native';
import { KiCounter } from '@kimen/react-native/ki-counter';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as counter } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const options = {
  groups: [button, counter, iconButton, spinner],
  scheme: 'light' as const,
};
const hidden = { includeHiddenElements: true };
const paints = () =>
  hosts('View').filter((node) =>
    (styles(node).boxShadow as unknown[] | undefined)?.some(
      (shadow) =>
        typeof shadow === 'object' &&
        shadow !== null &&
        'spreadDistance' in shadow &&
        shadow.spreadDistance === counter.select({})['ki-counter-ring-width'],
    ),
  );

it('S1 S2 formats inclusive caps, custom caps and removes a zero count', async () => {
  const view = await renderThemed(
    <View>
      {[3, 99, 120].map((value) => (
        <KiCounter key={value} value={value} />
      ))}
    </View>,
    options,
  );
  for (const label of ['3', '99', '99+']) expect(screen.getByText(label, hidden)).toBeOnTheScreen();
  await view.rerender(themed(<KiCounter value={22} max={12} />, options));
  expect(screen.getByText('12+', hidden)).toBeOnTheScreen();
  await view.rerender(themed(<KiCounter value={0} />, options));
  expect(paints()).toHaveLength(0);
});

it('S5 S6 S7 S9 lets the host name and announce counts and keeps the slot at logical end in RTL', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(
    <View>
      <KiIconButton label="Notifications, 3 unread" counter={<KiCounter value={3} />} />
      <Text accessibilityLiveRegion="polite">3 unread</Text>
    </View>,
    options,
  );
  expect(screen.getByRole('button', { name: 'Notifications, 3 unread' })).toBeOnTheScreen();
  expect(screen.queryByText('3')).toBeNull();
  expect(screen.getByText('3 unread').props.accessibilityLiveRegion).toBe('polite');
  for (const paint of paints()) {
    expect(paint.props.focusable).toBe(false);
    expect(paint.props.accessibilityLiveRegion).toBeUndefined();
  }
  const control = screen.getByRole('button', { name: 'Notifications, 3 unread' });
  expect(styles(control)).toMatchObject({ flexDirection: 'row', direction: 'rtl' });
  expect(styles(first([first(paints()).parent].filter((node) => node != null)))).toMatchObject({
    flexShrink: 0,
    alignSelf: 'flex-start',
  });
});

it('S8 S11 honors fill, ink and a card separator override across schemes', async () => {
  const view = await renderThemed(<KiCounter value={3} />, options);
  for (const scheme of ['light', 'dark'] as const) {
    await view.rerender(themed(<KiCounter value={3} />, { ...options, scheme }));
    expect(styles(first(paints())).boxShadow).toEqual([
      expect.objectContaining({ color: selectNativeTheme({ scheme }).tokens['ki-surface-base'] }),
    ]);
  }
  await view.rerender(
    themed(<KiCounter value={3} />, {
      ...options,
      tokens: {
        'ki-counter-bg': '#420000',
        'ki-counter-fg': '#ffffee',
        'ki-counter-ring': '#112233',
      },
    }),
  );
  expect(styles(first(paints()))).toMatchObject({
    backgroundColor: '#420000',
    boxShadow: [expect.objectContaining({ color: '#112233' })],
  });
  expect(styles(screen.getByText('3', hidden)).color).toBe('#ffffee');
});

it.each(['default', 'compact', 'touch'] as const)(
  'S2 S9 reserves intrinsic single-line space for a capped count at 200%% text in %s',
  async (density) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 2 });
    await renderThemed(
      <KiIconButton label="Messages, 120 unread" counter={<KiCounter value={120} />} />,
      {
        ...options,
        density,
        theme: (settings) => selectNativeTheme({ ...settings, fontScale: 2 }),
      },
    );
    const button = screen.getByRole('button', { name: 'Messages, 120 unread' });
    const count = screen.getByText('99+', hidden);
    expect(count.props.numberOfLines).toBe(1);
    const slot = first([first(paints()).parent].filter((node) => node != null));
    expect(slot.parent).toBe(button);
    expect(styles(slot)).toMatchObject({ flexShrink: 0, alignSelf: 'flex-start' });
    expect(styles(slot).position).toBeUndefined();
    expect(styles(button).flexDirection).toBe('row');
  },
);
