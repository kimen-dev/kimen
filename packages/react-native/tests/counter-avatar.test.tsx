// @native:ki-counter
// @spec:072-ki-counter
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiCounter } from '@kimen/react-native/ki-counter';
import { KiStatus } from '@kimen/react-native/ki-status';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as counter } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as status } from '@kimen/react-native/theme/onmars/ki-status';
import { first, hosts, renderThemed, styles, themed } from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

const options = { groups: [avatar, counter, status], scheme: 'light' as const };
const hidden = { includeHiddenElements: true };

it('S3 S10 S12 anchors digits and full-diameter dots at distinct avatar edges', async () => {
  const optionsWithPortrait = { ...options, tokens: { 'ki-avatar-radius': 100 } };
  const display = (dot: boolean) => (
    <KiAvatar
      label="Ana García, 12 pending"
      counter={<KiCounter dot={dot} value={12} />}
      status={<KiStatus label="Online" tone="success" ring />}
    />
  );
  const view = await renderThemed(display(false), optionsWithPortrait);
  expect(screen.getByRole('image', { name: 'Ana García, 12 pending' })).toBeOnTheScreen();
  expect(screen.getByRole('image', { name: 'Online' })).toBeOnTheScreen();
  expect(screen.queryByText('12')).toBeNull();
  const slot = () =>
    first(
      hosts('View').filter(
        (node) =>
          styles(node).position === 'absolute' && node.props.accessibilityElementsHidden === true,
      ),
    );
  expect(styles(slot())).toMatchObject({ top: 0, end: 0 });
  expect(screen.getByText('12', hidden)).toBeOnTheScreen();
  await view.rerender(themed(display(true), optionsWithPortrait));
  const diameter = Number(counter.select({})['ki-counter-dot-size']);
  const expected =
    (Number(avatar.select({})['ki-avatar-md-size']) / 2) * (1 - Math.SQRT1_2) - diameter / 2;
  expect(styles(slot()).end).toBeCloseTo(expected);
  expect(styles(slot()).bottom).toBeCloseTo(expected);
  expect(
    styles(first(hosts('View').filter((node) => styles(node).minWidth === diameter))),
  ).toMatchObject({ minWidth: diameter, minHeight: diameter });
  expect(screen.queryByText('12', hidden)).toBeNull();
});

it.each(nativeThemeNames)(
  'S11 S12 paints separate outer token rings on Android 27 in %s without shifting the dots',
  async (name) => {
    const groups = themeGroups(name, 'ki-avatar', 'ki-counter', 'ki-status');
    const counter = first(groups.filter((group) => group.component === 'ki-counter'));
    const status = first(groups.filter((group) => group.component === 'ki-status'));
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
    await renderThemed(
      <KiAvatar counter={<KiCounter dot />} status={<KiStatus label="Online" ring />} />,
      { ...options, groups, theme: themeSelector(name) },
    );
    const layers = hosts('View');
    for (const [diameter, ringWidth, color] of [
      [
        counter.select({})['ki-counter-dot-size'],
        counter.select({})['ki-counter-ring-width'],
        counter.select({})['ki-counter-ring'],
      ],
      [
        status.select({})['ki-status-size'],
        status.select({})['ki-status-ring-width'],
        status.select({})['ki-status-ring-color'],
      ],
    ] as const) {
      const ring = layers.find(
        (node) => styles(node).borderColor === color && styles(node).position === 'absolute',
      );
      expect(ring).toBeDefined();
      if (!ring) throw new Error('Expected the outer separator layer');
      expect(styles(ring)).toMatchObject({
        top: -Number(ringWidth),
        bottom: -Number(ringWidth),
        start: -Number(ringWidth),
        end: -Number(ringWidth),
        borderWidth: ringWidth,
      });
      const sized = first(layers.filter((node) => node.children.includes(ring)));
      expect(styles(sized).width ?? styles(sized).minWidth).toBe(diameter);
      expect(styles(sized).height ?? styles(sized).minHeight).toBe(diameter);
      expect(styles(sized).boxShadow).toBeUndefined();
    }
  },
);
