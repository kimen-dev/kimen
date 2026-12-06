import { fireEvent, render, screen } from '@testing-library/react-native';
import { expect } from '@jest/globals';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { formContrast } from '../src/form-contrast.js';
import { first, hosts, paint, styles } from './support.js';

type Groups = NonNullable<KimenThemeProviderProps['groups']>;

export function fields(
  view: ReactElement,
  groups: Groups,
  options: Partial<KimenThemeProviderProps> = {},
) {
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={groups} {...options}>
      {view}
    </KimenThemeProvider>
  );
}

export function renderFields(
  view: ReactElement,
  groups: Groups,
  options?: Partial<KimenThemeProviderProps>,
) {
  return render(fields(view, groups, options));
}

export const fieldSizes = [
  ['xs', 6],
  ['sm', 8],
  ['md', 10],
  ['lg', 12],
  ['xl', 14],
] as const;

type FieldAppearance = 'default' | 'outlined' | 'filled';
type FieldFixture = (appearance: FieldAppearance) => ReactElement;

function fieldShell() {
  return styles(first(hosts('View').filter((node) => styles(node).borderRadius !== undefined)));
}

function corners(style: ReturnType<typeof styles>) {
  const { borderRadius, borderBottomStartRadius, borderBottomEndRadius } = style;
  return [
    style.borderTopStartRadius ?? borderRadius,
    style.borderTopEndRadius ?? borderRadius,
    borderBottomStartRadius ?? borderRadius,
    borderBottomEndRadius ?? borderRadius,
  ];
}

function edges(style: ReturnType<typeof styles>) {
  return [
    style.borderTopWidth,
    style.borderStartWidth,
    style.borderEndWidth,
    style.borderBottomWidth,
  ];
}

function focusContrast(
  focused: ReturnType<typeof styles>,
  resting: ReturnType<typeof styles>,
  backdrop: string,
) {
  const inkContrast = (ink: unknown) =>
    typeof ink === 'string' ? formContrast(ink, backdrop, backdrop) : 0;
  // React Native defaults outlineStyle to solid.
  const outlineStyle = focused.outlineStyle ?? 'solid';
  const outlineVisible =
    typeof outlineStyle === 'string' &&
    ['solid', 'dotted', 'dashed'].includes(outlineStyle) &&
    Number(focused.outlineWidth) > 0;
  const shadows = focused.boxShadow as
    | { spreadDistance?: number; color?: string; inset?: boolean }[]
    | undefined;
  const hasNewShadow = JSON.stringify(shadows) !== JSON.stringify(resting.boxShadow);
  const shadowRatios =
    hasNewShadow && Array.isArray(shadows)
      ? shadows
          .filter((layer) => !layer.inset && Number(layer.spreadDistance) > 0)
          .map(({ color }) => inkContrast(color))
      : [];
  return Math.max(outlineVisible ? inkContrast(focused.outlineColor) : 0, ...shadowRatios);
}

export async function expectOnmarsFieldGeometry(
  field: FieldFixture,
  groups: Groups,
  radius: number,
) {
  const settings = { scheme: 'light' } as const;
  const backdrop = '#ffffff';
  const example = (appearance: FieldAppearance) => (
    <View style={{ backgroundColor: backdrop }}>{field(appearance)}</View>
  );
  const view = await renderFields(example('default'), groups, settings);
  const reference = fieldShell();
  expect(corners(reference)).toEqual([radius, radius, radius, radius]);

  await view.rerender(fields(example('outlined'), groups, settings));
  expect(corners(fieldShell())).toEqual(corners(reference));
  expect(edges(fieldShell())).toEqual(edges(reference));

  await view.rerender(fields(example('filled'), groups, settings));
  const resting = fieldShell();
  expect(corners(resting)).toEqual(corners(reference));
  expect(edges(resting)).toEqual(edges(reference));
  expect(resting.outlineWidth).toBeUndefined();

  await fireEvent(screen.getByLabelText('Geometry'), 'focus');
  const focused = fieldShell();
  expect(corners(focused)).toEqual(corners(reference));
  expect(edges(focused)).toEqual(edges(resting));
  expect(paint(focused.borderBottomColor ?? focused.borderColor)).toBe(
    paint(resting.borderBottomColor ?? resting.borderColor),
  );
  expect(focusContrast(focused, resting, backdrop)).toBeGreaterThanOrEqual(3);
}

export async function expectMaterialFieldGeometry(
  field: FieldFixture,
  groups: Groups,
  tag: 'ki-input' | 'ki-textarea',
) {
  const settings = { scheme: 'light', theme: material } as const;
  const backdrop = '#ffffff';
  const example = (appearance: FieldAppearance) => (
    <View style={{ backgroundColor: backdrop }}>{field(appearance)}</View>
  );
  const view = await renderFields(example('outlined'), groups, settings);
  expect(corners(fieldShell())).toEqual([8, 8, 8, 8]);
  expect(edges(fieldShell())).toEqual([1, 1, 1, 1]);

  await view.rerender(fields(example('filled'), groups, settings));
  const resting = fieldShell();
  expect(corners(resting)).toEqual([4, 4, 0, 0]);
  expect(edges(resting)).toEqual([0, 0, 0, 1]);

  await fireEvent(screen.getByLabelText('Geometry'), 'focus');
  const focused = fieldShell();
  expect(corners(focused)).toEqual([4, 4, 0, 0]);
  expect(edges(focused)).toEqual([0, 0, 0, 2]);
  const expected = first(groups).select(settings)[`${tag}-focus-ring-color`];
  const { borderBottomColor: ink, backgroundColor: surface } = focused;
  if (typeof ink !== 'string' || typeof surface !== 'string' || typeof expected !== 'string') {
    throw new Error('Expected the focus ink and filled field surface');
  }
  expect(paint(ink)).toBe(paint(expected));
  expect(paint(focused.outlineColor)).toBe(paint(expected));
  expect(formContrast(ink, surface, backdrop)).toBeGreaterThanOrEqual(3);
  expect(paint(focused.borderBottomColor)).not.toBe(paint(resting.borderColor));
}
