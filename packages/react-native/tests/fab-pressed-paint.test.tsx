// @native:ki-fab-menu
// @native:ki-fab-menu-item
// @spec:128-ki-fab-menu
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { tokens as fabMenuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as fabMenuMd } from '@kimen/react-native/theme/material3/ki-fab-menu';
import { tokens as fabMenuItemBase } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as fabMenuItemMd } from '@kimen/react-native/theme/material3/ki-fab-menu-item';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { compositeTests } from './composite-support.js';
import {
  action,
  expandedFab,
  first,
  hosts,
  material,
  modalContainer,
  paint,
  styles,
} from './overlay-support.js';

const { renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

const variants = ['secondary', 'primary', 'surface'] as const;
const profiles = (['onmars', 'material3'] as const).flatMap((theme) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    ([false, true] as const).flatMap((increasedContrast) =>
      variants.map((variant) => ({ theme, scheme, increasedContrast, variant })),
    ),
  ),
);

const palette = {
  menu: { rest: '#223355', active: '#334477', layer: '#4455aa' },
  primary: { rest: '#662233', active: '#772244', layer: '#bb3366' },
  surface: { rest: '#334411', active: '#446622', layer: '#557733' },
};
const itemPalette = {
  secondary: { rest: '#184444', active: '#286666', layer: '#399999' },
  primary: { rest: '#523344', active: '#693355', layer: '#8f4466' },
  surface: { rest: '#3e431c', active: '#494f2b', layer: '#5d642d' },
};
const paintTokens = Object.fromEntries(
  [
    ['ki-fab-menu-trigger', palette.menu] as const,
    ['ki-fab-primary', palette.primary] as const,
    ['ki-fab-surface', palette.surface] as const,
    ...variants.map(
      (variant) =>
        [
          variant === 'secondary' ? 'ki-fab-menu-item' : `ki-fab-menu-item-${variant}`,
          itemPalette[variant],
        ] as const,
    ),
  ].flatMap(([prefix, face]) => [
    [`${prefix}-bg`, face.rest],
    [`${prefix}-active-bg`, face.active],
    [`${prefix}-active-overlay`, face.layer],
  ]),
);

const strokes = (control: ReturnType<typeof action>) =>
  control
    .queryAll(
      (node) =>
        node.type === 'View' &&
        node.props.pointerEvents === 'none' &&
        Number(styles(node).borderWidth) > 0,
    )
    .map((node) => ({ color: styles(node).borderColor, width: Number(styles(node).borderWidth) }));

function rgbOver(color: unknown, background: readonly number[] = [0, 0, 0]) {
  const packed = paint(color);
  if (typeof packed !== 'number')
    throw new TypeError(`Expected rendered paint, got ${String(color)}`);
  const alpha = (packed >>> 24) / 255;
  return [16, 8, 0].map(
    (shift, index) => ((packed >>> shift) & 255) * alpha + (background[index] ?? 0) * (1 - alpha),
  );
}

function contrast(first: readonly number[], second: readonly number[]) {
  const luminance = (rgb: readonly number[]) =>
    [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
      const channel = (rgb[index] ?? 0) / 255;
      return (
        sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function restingBoundary(control: ReturnType<typeof styles>, surface: readonly number[]) {
  const fill = rgbOver(control.backgroundColor, surface);
  const border = Number(control.borderWidth) > 0 ? control.borderColor : control.backgroundColor;
  return Math.min(
    contrast(rgbOver(border, fill), surface),
    contrast(rgbOver(border, surface), surface),
  );
}

const contrastProfiles = profiles
  .filter(({ variant }) => variant === 'surface')
  .flatMap((profile) =>
    (profile.increasedContrast ? [27, 28] : [27]).map((api) => ({ ...profile, api })),
  );

it.each(contrastProfiles)(
  'S14 paints the close control and first action on Android $api in $theme $scheme increased=$increasedContrast',
  async ({ theme, scheme, increasedContrast, api }) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(api);
    jest.spyOn(AccessibilityInfo, 'isHighTextContrastEnabled').mockResolvedValue(increasedContrast);
    await renderOverlay(
      <KiFabMenu label="Actions">
        <KiFabMenuItem variant="surface">Report</KiFabMenuItem>
        <KiFabMenuItem variant="surface">Folder</KiFabMenuItem>
      </KiFabMenu>,
      { ...(theme === 'material3' && { theme: material }), scheme, increasedContrast },
    );
    await fireEvent(action('Actions'), 'click', { nativeEvent: {} });
    const close = styles(action('Close menu'));
    const page = (theme === 'material3' ? material : onmars)({ scheme, increasedContrast }).tokens[
      'ki-surface-s0'
    ];
    const scrim = rgbOver(styles(modalContainer()).backgroundColor, rgbOver(page));
    const closeBoundary = restingBoundary(close, scrim);
    const item = screen.getByRole('menuitem', { name: 'Report' });
    const rest = styles(item);
    const panel = rgbOver(styles(first(hosts('RCTScrollView'))).backgroundColor);
    const fill = rgbOver(rest.backgroundColor, panel);
    const boundary = restingBoundary(rest, panel);
    expect(strokes(item)).toEqual([]);
    await fireEvent(item, 'focus');
    const ring = strokes(item);
    const width = increasedContrast ? 3 : 2;
    expect(ring.map((stroke) => stroke.width)).toEqual([width, width]);
    const againstPanel = Math.max(
      ...ring.map(({ color }) => contrast(rgbOver(color, panel), panel)),
    );
    const againstFill = Math.max(...ring.map(({ color }) => contrast(rgbOver(color, fill), fill)));
    process.stdout.write(
      `FAB S14 API ${String(api)} ${theme} ${scheme} increased=${String(increasedContrast)}: ${closeBoundary.toFixed(2)} close, ${boundary.toFixed(2)} action, ${againstPanel.toFixed(2)} focus/panel, ${againstFill.toFixed(2)} focus/fill\n`,
    );
    expect(againstPanel).toBeGreaterThanOrEqual(3);
    expect(againstFill).toBeGreaterThanOrEqual(3);
    expect(closeBoundary).toBeGreaterThanOrEqual(3);
    expect(Number(close.borderWidth)).toBeGreaterThan(0);
    expect(boundary).toBeGreaterThanOrEqual(3);
    expect(Number(rest.borderWidth)).toBeGreaterThan(0);
  },
);

async function expectHeldPaint(
  control: ReturnType<typeof action>,
  face: (typeof palette)[keyof typeof palette],
  increasedContrast: boolean,
) {
  expect(styles(control).backgroundColor).toBe(face.rest);
  await fireEvent(control, 'focus');
  const rings = strokes(control);
  const strokeWidth = increasedContrast ? 3 : 2;
  expect(rings.map(({ width }) => width)).toEqual([strokeWidth, strokeWidth]);
  await fireEvent(control, 'responderGrant', {
    persist: jest.fn(),
    currentTarget: { measure: jest.fn() },
    nativeEvent: {},
  });
  const held = strokes(control);
  expect(styles(control).backgroundColor).toBe(face.active);
  expect(
    control.queryAll((node) => node.type === 'View' && styles(node).backgroundColor === face.layer),
  ).toHaveLength(1);
  expect(held).toHaveLength(3);
  expect(held.slice(1)).toEqual(rings);
  await fireEvent(control, 'responderTerminate', { persist: jest.fn(), nativeEvent: {} });
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(styles(control).backgroundColor).toBe(face.rest);
  expect(strokes(control)).toEqual(rings);
}

it.each(profiles)(
  'S18 S21 paints the closed $variant and open primary trigger in $theme $scheme increased=$increasedContrast',
  async ({ theme, scheme, increasedContrast, variant }) => {
    jest.useFakeTimers();
    await renderOverlay(
      <KiFabMenu label="Actions" variant={variant}>
        <KiFabMenuItem>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      {
        ...(theme === 'material3' && { theme: material }),
        scheme,
        increasedContrast,
        tokens: paintTokens,
      },
    );
    await expectHeldPaint(
      action('Actions'),
      palette[variant === 'secondary' ? 'menu' : variant],
      increasedContrast,
    );
    await fireEvent.press(action('Actions'));
    await expectHeldPaint(first(expandedFab()), palette.primary, increasedContrast);
  },
);

it.each(profiles)(
  'S19 S22 paints $variant commands and links in $theme $scheme increased=$increasedContrast',
  async ({ theme, scheme, increasedContrast, variant }) => {
    jest.useFakeTimers();
    await renderOverlay(
      <KiFabMenu open label="Actions">
        <KiFabMenuItem variant={variant}>Report</KiFabMenuItem>
        <KiFabMenuItem variant={variant} href="https://example.com/folder">
          Folder
        </KiFabMenuItem>
      </KiFabMenu>,
      {
        ...(theme === 'material3' && { theme: material }),
        scheme,
        increasedContrast,
        tokens: paintTokens,
      },
    );
    await expectHeldPaint(
      screen.getByRole('menuitem', { name: 'Report' }),
      itemPalette[variant],
      increasedContrast,
    );
    await expectHeldPaint(
      screen.getByRole('link', { name: 'Folder' }),
      itemPalette[variant],
      increasedContrast,
    );
  },
);
