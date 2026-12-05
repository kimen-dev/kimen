import { expect, it } from '@jest/globals';
import { KiTimeInput } from '@kimen/react-native/ki-time-input';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { formContrast } from '../src/form-contrast.js';
import { hosts, styles } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

it.each(themeProfiles)(
  'paints the invalid field at 3:1 or above on $name $scheme increased=$increasedContrast',
  async (profile) => {
    const { name, scheme, increasedContrast } = profile;
    const select = themeSelector(name);
    const groups = themeGroups(name, 'ki-input', 'ki-time-input');
    const { tokens } = select(profile);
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
