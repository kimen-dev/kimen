import { expect, it } from '@jest/globals';
import { formContrast, formInk } from '../src/form-contrast.js';
import type { NativeTokens } from '@kimen/react-native/theme';
import { themeProfiles, themeSelector } from './theme-support.js';

it.each(themeProfiles)(
  'keeps preferred ink readable in $name $scheme contrast=$increasedContrast',
  (profile) => {
    const tokens = themeSelector(profile.name)(profile).tokens as NativeTokens;
    const white = tokens['ki-surface-white'];
    const black = tokens['ki-surface-black'];
    expect(formInk(tokens, black, white)).toBe(black);
    expect(formInk(tokens, white, white)).toBe(black);
    expect(formInk(tokens, black, black)).toBe(white);
    expect(formContrast(black, white, white)).toBe(21);
  },
);

it('calculates alpha against the actual painted surface', () => {
  expect(formContrast('#000000ff', '#ffffff00', '#000000')).toBe(1);
  expect(formContrast('#00000080', '#ffffff', '#000000')).toBeGreaterThan(3);
});
