// @native:ki-counter
// @spec:072-ki-counter
// @spec:278-react-native-display-primitives
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { I18nManager, Platform, ScrollView, View } from 'react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiCounter } from '@kimen/react-native/ki-counter';
import { KiStatus } from '@kimen/react-native/ki-status';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as counter } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as status } from '@kimen/react-native/theme/onmars/ki-status';
import { first, hosts, renderThemed, styles, themed } from './support.js';
import { measureFrames } from './overlay-support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

const options = { groups: [avatar, counter, status], scheme: 'light' as const };
const hidden = { includeHiddenElements: true };

it.each(['ltr', 'rtl'] as const)(
  '[072 S4] [072 S6] [278 S6] follows an external trigger in %s and hides at zero intersection',
  async (direction) => {
    jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
    let triggerY = 65;
    const width = 32;
    measureFrames().mockImplementation(function (this: { props: { testID?: string } }, callback) {
      if (this.props.testID === 'inbox') callback(90, triggerY, width, 20);
      else callback(30, 40, 200, 125);
    });
    function Inbox() {
      const anchorRef = useRef<ComponentRef<typeof View>>(null);
      const [, setScrollOffset] = useState(0);
      return (
        <View>
          <ScrollView
            testID="inbox-scroll"
            onScroll={({ nativeEvent }) => {
              const { y } = nativeEvent.contentOffset;
              triggerY = 65 - y;
              setScrollOffset(y);
            }}
          >
            <View ref={anchorRef} collapsable={false} testID="inbox" />
          </ScrollView>
          <KiCounter anchorRef={anchorRef} value={3} />
        </View>
      );
    }
    await renderThemed(<Inbox />, options);
    const badge = () =>
      first(
        hosts('View').filter(
          (node) => styles(node).minWidth === counter.select({})['ki-counter-size'],
        ),
      ).parent;
    const anchorStyle = () => styles(badge() ?? first(hosts('View')));
    expect(anchorStyle()).toMatchObject({
      position: 'absolute',
      top: 25,
      end: direction === 'ltr' ? 108 : 60,
    });
    const scroll = (y: number) =>
      fireEvent.scroll(screen.getByTestId('inbox-scroll'), {
        nativeEvent: { contentOffset: { x: 0, y } },
      });
    await scroll(20);
    expect(anchorStyle().top).toBe(5);
    await scroll(45);
    expect(screen.queryByText('3', hidden)).toBeNull();
  },
);

it('[072 S3] [072 S10] [072 S12] anchors digits and full-diameter dots at distinct avatar edges', async () => {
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
  const number = screen.getByText('12', hidden);
  expect(number).toBeOnTheScreen();
  const badgeSlot = number.parent?.parent;
  if (!badgeSlot) throw new Error('Expected the numeric badge slot');
  expect(styles(badgeSlot.parent ?? badgeSlot)).toMatchObject({
    alignItems: 'flex-end',
    flexDirection: 'column-reverse',
  });
  expect(styles(badgeSlot).position).not.toBe('absolute');
  await view.rerender(themed(display(true), optionsWithPortrait));
  const diameter = Number(counter.select({})['ki-counter-dot-size']);
  const face = styles(screen.getByRole('image', { name: 'Ana García, 12 pending' }));
  const expected = (Number(face.width) / 2) * (1 - Math.SQRT1_2) - diameter / 2;
  expect(styles(slot()).end).toBeCloseTo(expected);
  expect(styles(slot()).bottom).toBeCloseTo(expected);
  expect(
    styles(first(hosts('View').filter((node) => styles(node).minWidth === diameter))),
  ).toMatchObject({ minWidth: diameter, minHeight: diameter });
  expect(screen.queryByText('12', hidden)).toBeNull();
});

it.each(nativeThemeNames)(
  '[072 S11] [072 S12] paints separate outer token rings on Android 27 in %s without shifting the dots',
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
