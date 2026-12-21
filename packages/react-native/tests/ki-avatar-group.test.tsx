// @native:ki-avatar-group
// @spec:019-ki-avatar
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, View } from 'react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiAvatarGroup } from '@kimen/react-native/ki-avatar-group';
import type { KiAvatarGroupProps } from '@kimen/react-native/ki-avatar-group';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as group } from '@kimen/react-native/theme/onmars/ki-avatar-group';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialAvatar } from '@kimen/react-native/theme/material3/ki-avatar';
import { tokens as materialGroup } from '@kimen/react-native/theme/material3/ki-avatar-group';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const options = { groups: [avatar, group], scheme: 'light' as const };
const atScale =
  (fontScale: number): typeof selectNativeTheme =>
  (settings) =>
    selectNativeTheme({ ...settings, fontScale });
const roster = (props: KiAvatarGroupProps, count = 8) => (
  <KiAvatarGroup {...props}>
    {Array.from({ length: count }, (_, index) => (
      <KiAvatar key={index} label={`Member ${String(index + 1)}`} size={index ? 'xs' : 'xl'} />
    ))}
  </KiAvatarGroup>
);
const members = () => screen.getAllByRole('image', { name: /^Member/u });
const stack = () => first(hosts('View').filter((node) => styles(node).flexDirection === 'row'));

it.each([
  [1, 32],
  [2, 44],
])(
  'S5 S6 S7 S10 S13 stacks only the first members in RTL and names the overflow at %sx text',
  async (fontScale, extent) => {
    jest.replaceProperty(I18nManager, 'isRTL', true);
    await renderThemed(roster({ max: 3, size: 'sm' }), { ...options, theme: atScale(fontScale) });
    expect(members().map(({ props }) => props.accessibilityLabel)).toEqual([
      'Member 1',
      'Member 2',
      'Member 3',
    ]);
    expect(members().map((node) => styles(node).width)).toEqual(Array(3).fill(extent));
    expect(screen.getByText('+5')).toBeOnTheScreen();
    expect(styles(stack())).toMatchObject({ direction: 'rtl', flexDirection: 'row' });
    expect(stack().props.focusable).toBe(false);
    const depth = hosts('View').filter((node) => styles(node).zIndex !== undefined);
    expect(depth.map((node) => styles(node).zIndex)).toEqual([3, 2, 1]);
    expect(Number(styles(first(depth.slice(1))).marginStart)).toBeLessThan(0);
    expect(Number(styles(first(depth.slice(1))).marginStart)).toBeGreaterThanOrEqual(-8);
  },
);

it.each([
  [1, 40],
  [2, 47],
])(
  'S4 S14 S15 invalid or omitted caps show everyone and invalid size uses medium at %sx text',
  async (fontScale, extent) => {
    const settings = { ...options, theme: atScale(fontScale) };
    const view = await renderThemed(roster({ max: 0, size: 'invalid' as 'md' }, 3), settings);
    expect(members()).toHaveLength(3);
    expect(members().map((node) => styles(node).width)).toEqual(Array(3).fill(extent));
    expect(screen.queryByText(/^\+/u)).toBeNull();
    await view.rerender(themed(roster({}, 3), settings));
    expect(members()).toHaveLength(3);
    expect(screen.queryByText(/^\+/u)).toBeNull();
  },
);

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

it.each([
  [1, 24],
  [2, 40],
])(
  'S16 S17 applies group metrics to presence and preserves the status name at %sx text',
  async (fontScale, extent) => {
    await renderThemed(
      <KiAvatarGroup size="xs">
        <KiAvatar
          size="xl"
          label="Member 1"
          status={<View accessible accessibilityRole="image" accessibilityLabel="Online" />}
        />
      </KiAvatarGroup>,
      { ...options, theme: atScale(fontScale), tokens: { 'ki-status-size': 8 } },
    );
    expect(screen.getByRole('image', { name: 'Online' })).toBeOnTheScreen();
    const face = styles(screen.getByRole('image', { name: 'Member 1' }));
    expect(face).toMatchObject({ width: extent, height: extent });
    const slot = first(hosts('View').filter((node) => styles(node).position === 'absolute'));
    expect(styles(slot).end).toBeCloseTo((Number(face.width) / 2) * (1 - Math.SQRT1_2) - 4);
  },
);

it.each([
  { name: 'onmars', settings: options, fontSize: 13 },
  {
    name: 'onmars compact 200%',
    settings: { ...options, density: 'compact' as const },
    fontSize: 26,
  },
  {
    name: 'material3 dark',
    settings: { theme: material, groups: [materialAvatar, materialGroup], scheme: 'dark' as const },
    fontSize: 14,
  },
  {
    name: 'material3 dark touch 200%',
    settings: {
      theme: material,
      groups: [materialAvatar, materialGroup],
      scheme: 'dark' as const,
      density: 'touch' as const,
    },
    fontSize: 28,
  },
])('S5 S6 S10 reserves the initials and overflow text in $name', async ({ settings, fontSize }) => {
  // The token override simulates gallery text zoom on a device at normal scale.
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  await renderThemed(
    <KiAvatarGroup max={2}>
      <KiAvatar label="Member 1" initials="GH" size="xxs" />
      <KiAvatar label="Member 2" initials="AT" size="xl" />
      <KiAvatar label="Member 3" />
    </KiAvatarGroup>,
    {
      ...settings,
      tokens: {
        'ki-avatar-md-font-size': fontSize,
        'ki-avatar-group-md-counter-font-size': fontSize,
      },
    },
  );
  const extent = Number(styles(first(members())).width);
  expect(members().every((member) => styles(member).width === extent)).toBe(true);
  const initials = screen.getByText('AT', { includeHiddenElements: true });
  const depth = hosts('View').filter((node) => styles(node).zIndex !== undefined);
  const overlap = -Number(styles(first(depth.slice(1))).marginStart);
  const shadow = styles(first(depth)).boxShadow as { spreadDistance?: number }[] | undefined;
  const ring = shadow?.[0]?.spreadDistance ?? 0;
  const clearance = (extent - Number(styles(initials).maxWidth)) / 2;
  expect(overlap + ring).toBeLessThanOrEqual(clearance + Number.EPSILON * extent);
  const overflow = screen.getByText('+1').parent;
  if (!overflow) throw new Error('Expected overflow badge');
  expect(-Number(styles(overflow).marginStart)).toBeLessThan(Number(styles(overflow).paddingStart));
  expect(screen.queryByRole('image', { name: 'Member 3' })).toBeNull();
});
