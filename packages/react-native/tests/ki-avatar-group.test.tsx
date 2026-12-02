// @native:ki-avatar-group
// @spec:019-ki-avatar
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { I18nManager, View } from 'react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiAvatarGroup } from '@kimen/react-native/ki-avatar-group';
import type { KiAvatarGroupProps } from '@kimen/react-native/ki-avatar-group';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as group } from '@kimen/react-native/theme/onmars/ki-avatar-group';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialAvatar } from '@kimen/react-native/theme/material3/ki-avatar';
import { tokens as materialGroup } from '@kimen/react-native/theme/material3/ki-avatar-group';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const options = { groups: [avatar, group], scheme: 'light' as const };
const roster = (props: KiAvatarGroupProps, count = 8) => (
  <KiAvatarGroup {...props}>
    {Array.from({ length: count }, (_, index) => (
      <KiAvatar key={index} label={`Member ${String(index + 1)}`} size={index ? 'xs' : 'xl'} />
    ))}
  </KiAvatarGroup>
);
const members = () => screen.getAllByRole('image', { name: /^Member/u });
const stack = () => first(hosts('View').filter((node) => styles(node).flexDirection === 'row'));

it('S5 S6 S7 S10 S13 stacks only the first members in RTL and names the overflow', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(roster({ max: 3, size: 'sm' }), options);
  expect(members().map(({ props }) => props.accessibilityLabel)).toEqual([
    'Member 1',
    'Member 2',
    'Member 3',
  ]);
  expect(members().map((node) => styles(node).minWidth)).toEqual(
    Array(3).fill(avatar.select({})['ki-avatar-sm-size']),
  );
  expect(screen.getByText('+5')).toBeOnTheScreen();
  expect(styles(stack())).toMatchObject({ direction: 'rtl', flexDirection: 'row' });
  expect(stack().props.focusable).toBe(false);
  const depth = hosts('View').filter((node) => styles(node).zIndex !== undefined);
  expect(depth.map((node) => styles(node).zIndex)).toEqual([3, 2, 1]);
  expect(styles(first(depth.slice(1))).marginStart).toBe(
    -Number(group.select({})['ki-avatar-group-sm-overlap']),
  );
});

it('S4 S14 S15 invalid or omitted caps show everyone and invalid size uses medium', async () => {
  const view = await renderThemed(roster({ max: 0, size: 'invalid' as 'md' }, 3), options);
  expect(members()).toHaveLength(3);
  expect(styles(first(members())).minWidth).toBe(avatar.select({})['ki-avatar-md-size']);
  expect(screen.queryByText(/^\+/u)).toBeNull();
  await view.rerender(themed(roster({}, 3), options));
  expect(members()).toHaveLength(3);
  expect(screen.queryByText(/^\+/u)).toBeNull();
});

it('S11 S12 selects Material 3 member geometry and dark overflow paint', async () => {
  await renderThemed(roster({ max: 1 }, 3), {
    theme: material,
    groups: [materialAvatar, materialGroup],
    scheme: 'dark',
  });
  expect(styles(first(members())).borderRadius).toBe(
    materialAvatar.select({ scheme: 'dark' })['ki-avatar-radius'],
  );
  expect(styles(screen.getByText('+2')).color).toBe(
    materialGroup.select({ scheme: 'dark' })['ki-avatar-group-counter-fg'],
  );
});

it('S16 S17 applies group metrics to presence and preserves the status name', async () => {
  await renderThemed(
    <KiAvatarGroup size="xs">
      <KiAvatar
        size="xl"
        label="Member 1"
        status={<View accessible accessibilityRole="image" accessibilityLabel="Online" />}
      />
    </KiAvatarGroup>,
    { ...options, tokens: { 'ki-status-size': 8 } },
  );
  expect(screen.getByRole('image', { name: 'Online' })).toBeOnTheScreen();
  const slot = first(hosts('View').filter((node) => styles(node).position === 'absolute'));
  expect(styles(slot).end).toBeCloseTo(
    (Number(avatar.select({})['ki-avatar-xs-size']) / 2) * (1 - Math.SQRT1_2) - 4,
  );
});
