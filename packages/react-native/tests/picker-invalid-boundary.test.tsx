import { expect, it } from '@jest/globals';
import { KiTimeInput } from '@kimen/react-native/ki-time-input';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme as material3 } from '@kimen/react-native/theme/material3';
import { tokens as materialInput } from '@kimen/react-native/theme/material3/ki-input';
import { tokens as materialTime } from '@kimen/react-native/theme/material3/ki-time-input';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as onmarsInput } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as onmarsTime } from '@kimen/react-native/theme/onmars/ki-time-input';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { formContrast } from '../src/form-contrast.js';
import { hosts, styles } from './support.js';

const brands = [
  { select: onmars, groups: [onmarsInput, onmarsTime] },
  { select: material3, groups: [materialInput, materialTime] },
];
const profiles = brands.flatMap(({ select, groups }) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    [false, true].map((increasedContrast) => {
      const options = { scheme, increasedContrast };
      const theme = select(options);
      return {
        brand: theme.theme,
        scheme,
        increasedContrast,
        tokens: theme.tokens,
        select,
        groups,
      };
    }),
  ),
);

it.each(profiles)(
  'paints the invalid field at 3:1 or above on $brand $scheme increased=$increasedContrast',
  async ({ select, groups, scheme, increasedContrast, tokens }) => {
    await render(
      <KimenThemeProvider
        scheme={scheme}
        groups={groups}
        theme={(options) => select({ ...options, increasedContrast })}
      >
        <KiTimeInput label="Start time" />
      </KimenThemeProvider>,
    );
    const field = screen.getByLabelText('Start time');
    await fireEvent.changeText(field, '25:00');
    await fireEvent(field, 'blur');
    const shell = hosts('View')
      .map(styles)
      .find(
        ({ borderBottomWidth, borderColor }) =>
          typeof borderBottomWidth === 'number' &&
          borderBottomWidth > 0 &&
          typeof borderColor === 'string',
      );
    const boundary = shell?.borderColor;
    const background = shell?.backgroundColor;
    if (typeof boundary !== 'string' || typeof background !== 'string')
      throw new Error('Expected the invalid editor boundary and fill.');
    for (const surface of [
      tokens['ki-surface-s0'],
      tokens['ki-surface-s1'],
      tokens['ki-surface-s2'],
      tokens['ki-surface-s3'],
      tokens['ki-surface-raised'],
    ]) {
      expect(formContrast(boundary, surface, tokens['ki-surface-s0'])).toBeGreaterThanOrEqual(3);
      expect(formContrast(boundary, background, surface)).toBeGreaterThanOrEqual(3);
    }
  },
);
