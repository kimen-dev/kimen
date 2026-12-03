import type { ReactElement } from 'react';
import { render } from '@testing-library/react-native';
import type { KimenThemeProviderProps } from '@kimen/react-native/theme';
import type { NativeTokenGroup } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { themed } from './support.js';

export function navigationThemed(
  view: ReactElement,
  groups: readonly NativeTokenGroup[],
  options: Partial<KimenThemeProviderProps> = {},
) {
  const parent = options.theme ? { theme: options.theme } : {};
  const child = options.theme ? options : { ...options, theme: selectNativeTheme };
  return themed(themed(view, { ...child, groups }), parent);
}

export function renderNavigation(
  view: ReactElement,
  groups: readonly NativeTokenGroup[],
  options?: Partial<KimenThemeProviderProps>,
) {
  return render(navigationThemed(view, groups, options));
}
