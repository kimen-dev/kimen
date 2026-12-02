// @native:ki-divider
// @spec:020-ki-divider
import { expect, it } from '@jest/globals';
import { isHiddenFromAccessibility, screen } from '@testing-library/react-native';
import { KiDivider } from '@kimen/react-native/ki-divider';
import { tokens } from '@kimen/react-native/theme/onmars/ki-divider';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialDivider } from '@kimen/react-native/theme/material3/ki-divider';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const options = { groups: [tokens], scheme: 'light' as const };
const rule = () => first(hosts('View').filter((node) => styles(node).alignSelf === 'stretch'));

it('S1 S2 S3 S4 S5 stretches on the cross axis without entering focus or the accessibility tree', async () => {
  const view = await renderThemed(<KiDivider orientation={'unknown' as 'vertical'} />, options);
  const thickness = tokens.select({})['ki-divider-thickness'];
  expect(styles(rule())).toMatchObject({ height: thickness, width: undefined });
  expect(rule().props.focusable).toBe(false);
  expect(isHiddenFromAccessibility(rule())).toBe(true);
  expect(screen.queryByRole('separator')).toBeNull();
  await view.rerender(themed(<KiDivider orientation="vertical" />, options));
  expect(styles(rule())).toMatchObject({ width: thickness, height: undefined });
});

it('S6 S7 selects the Material 3 metrics and Onmars dark paint', async () => {
  const view = await renderThemed(<KiDivider />, { theme: material, groups: [materialDivider] });
  const expected = materialDivider.select({});
  expect(styles(rule())).toMatchObject({
    height: expected['ki-divider-thickness'],
    backgroundColor: expected['ki-divider-color'],
    marginVertical:
      Math.max(
        0,
        Number(expected['ki-divider-spacing']) - Number(expected['ki-divider-thickness']),
      ) / 2,
  });
  await view.rerender(themed(<KiDivider />, { ...options, scheme: 'dark' }));
  expect(styles(rule()).backgroundColor).toBe(
    tokens.select({ scheme: 'dark' })['ki-divider-color'],
  );
});
