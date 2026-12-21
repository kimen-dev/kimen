// @native:ki-avatar
// @spec:019-ki-avatar
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, View } from 'react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialAvatar } from '@kimen/react-native/theme/material3/ki-avatar';
import { first, hosts, renderThemed, styles, svgHost, themed } from './support.js';

const label = 'Ana García';
const uri = 'https://example.test/ana.png';
const options = { groups: [avatar], scheme: 'light' as const };

it('S1 S2 S8 loads a native portrait and falls back without exposing two names', async () => {
  await renderThemed(<KiAvatar label={label} initials="AG" src={uri} />, options);
  const image = first(hosts('Image'));
  expect(image.props.source).toEqual({ uri });
  expect(screen.getAllByRole('image', { name: label })).toHaveLength(1);
  await fireEvent(image, 'error');
  expect(hosts('Image')).toHaveLength(0);
  expect(screen.getByText('AG', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByText('AG')).toBeNull();
  expect(screen.getByRole('image', { name: label })).toBeOnTheScreen();
});

it.each([
  [1, 40],
  [2, 47],
])(
  'S3 S4 S7 S9 draws a decorative person glyph at the fallback medium size at %sx text',
  async (fontScale, extent) => {
    await renderThemed(<KiAvatar size={'unknown' as 'md'} />, {
      ...options,
      theme: (settings) => selectNativeTheme({ ...settings, fontScale }),
    });
    expect(screen.queryByRole('image')).toBeNull();
    expect(svgHost().props.bbWidth).toBe(avatar.select({})['ki-avatar-md-icon-size']);
    expect(
      hosts('View').some((node) => styles(node).width === extent && styles(node).height === extent),
    ).toBe(true);
    expect(hosts('View').some((node) => node.props.focusable === true)).toBe(false);
  },
);

it('S11 S12 uses the branded geometry and dark paint', async () => {
  const view = await renderThemed(<KiAvatar label={label} />, options);
  await view.rerender(
    themed(<KiAvatar label={label} />, { theme: material, groups: [materialAvatar] }),
  );
  expect(styles(screen.getByRole('image', { name: label }))).toMatchObject({
    borderRadius: materialAvatar.select({})['ki-avatar-radius'],
    backgroundColor: materialAvatar.select({})['ki-avatar-bg'],
  });
  await view.rerender(themed(<KiAvatar label={label} />, { ...options, scheme: 'dark' }));
  expect(styles(screen.getByRole('image', { name: label })).backgroundColor).toBe(
    avatar.select({ scheme: 'dark' })['ki-avatar-bg'],
  );
});

function Presence({ dot }: { dot: boolean }) {
  return <View style={{ width: dot ? 8 : 16 }} />;
}

it.each([1, 2])(
  'S16 S17 puts presence at the logical edge and exposes its name independently at %sx text',
  async (fontScale) => {
    jest.replaceProperty(I18nManager, 'isRTL', true);
    const status = <View accessible accessibilityRole="image" accessibilityLabel="Online" />;
    const optionsWithPresence = {
      ...options,
      theme: (settings: Parameters<typeof selectNativeTheme>[0]) =>
        selectNativeTheme({ ...settings, fontScale }),
      tokens: { 'ki-counter-dot-size': 8, 'ki-status-size': 8 },
    };
    const view = await renderThemed(
      <KiAvatar label={label} status={status} counter={<Presence dot />} />,
      optionsWithPresence,
    );
    expect(screen.getByRole('image', { name: label })).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Online' })).toBeOnTheScreen();
    const overlays = () =>
      hosts('View')
        .filter((node) => styles(node).position === 'absolute')
        .map(styles);
    expect(overlays()).toHaveLength(2);
    const face = styles(screen.getByRole('image', { name: label }));
    for (const style of overlays()) {
      expect(style.bottom).toBeCloseTo((Number(face.width) / 2) * (1 - Math.SQRT1_2) - 4);
      expect(style.end).toBe(style.bottom);
    }
    await view.rerender(
      themed(<KiAvatar status={status} counter={<Presence dot />} />, {
        ...optionsWithPresence,
        tokens: { ...optionsWithPresence.tokens, 'ki-avatar-radius': 0 },
      }),
    );
    expect(screen.queryByRole('image', { name: label })).toBeNull();
    expect(screen.getByRole('image', { name: 'Online' })).toBeOnTheScreen();
    for (const style of overlays()) expect(style).toMatchObject({ bottom: 0, end: 0 });
  },
);

it('S2 S16 keeps the portrait footprint and presence position when large initials replace it', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 320, height: 640, scale: 2, fontScale: 2 });
  await renderThemed(
    <KiAvatar
      label={label}
      src={uri}
      size="xxs"
      initials="AG"
      status={<View accessible accessibilityLabel="Online" />}
    />,
    { ...options, tokens: { 'ki-status-size': 8 } },
  );
  const image = first(hosts('Image'));
  const painted = () => styles(screen.getByRole('image', { name: label }));
  const slot = () => styles(first(hosts('View').filter((node) => styles(node).end !== undefined)));
  const before = slot();
  const extent = Number(painted().width);
  expect(extent).toBeGreaterThan(20);
  expect(painted()).toMatchObject({ width: extent, height: extent });
  expect(styles(image)).toMatchObject({ width: extent, height: extent });
  expect(painted().overflow).toBe('hidden');
  await fireEvent(image, 'error');
  expect(painted()).toMatchObject({
    width: extent,
    height: extent,
    overflow: 'hidden',
  });
  expect(slot()).toEqual(before);
  const initials = screen.getByText('AG', { includeHiddenElements: true });
  expect(initials.props.allowFontScaling).toBe(true);
  expect(initials.props.adjustsFontSizeToFit).toBe(true);
  expect(Number(styles(initials).maxWidth)).toBeLessThan(extent);
});

it('S16 keeps an enlarged numeric counter in the layout above the initials', async () => {
  await renderThemed(
    <KiAvatar
      label="Team inbox, 12 pending"
      initials="TI"
      counter={<View testID="count" style={{ width: 42, height: 32 }} />}
    />,
    { ...options, tokens: { 'ki-avatar-md-font-size': 26 } },
  );
  const face = screen.getByRole('image', { name: 'Team inbox, 12 pending' });
  const badge = screen.getByTestId('count', { includeHiddenElements: true }).parent;
  if (!badge) throw new Error('Expected counter slot');
  expect(styles(badge).position).not.toBe('absolute');
  if (!badge.parent) throw new Error('Expected the avatar layout');
  expect(styles(badge.parent)).toMatchObject({
    alignItems: 'flex-end',
    flexDirection: 'column-reverse',
  });
  expect(-Number(styles(badge).marginBottom)).toBeLessThan(
    (Number(styles(face).height) -
      Number(styles(screen.getByText('TI', { includeHiddenElements: true })).maxWidth)) /
      2 +
      1,
  );
});

it.each(['xxs', 'sm'] as const)(
  'S8 contains %s initials at doubled gallery font metrics',
  async (size) => {
    await renderThemed(<KiAvatar label={label} size={size} initials="AG" />, {
      ...options,
      tokens: { [`ki-avatar-${size}-font-size`]: size === 'xxs' ? 22 : 24 },
    });
    const face = styles(screen.getByRole('image', { name: label }));
    expect(Number(face.width)).toBeGreaterThan(32);
    const text = screen.getByText('AG', { includeHiddenElements: true });
    expect(text.props.adjustsFontSizeToFit).toBe(true);
    expect(Number(styles(text).maxWidth)).toBeLessThan(Number(face.width));
  },
);
