import { KimenThemeProvider } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { themed } from './support.js';

export function dataView(
  view: ReactElement,
  groups: KimenThemeProviderProps['groups'] = [],
  options: Partial<KimenThemeProviderProps> = {},
) {
  return themed(
    <KimenThemeProvider theme={selectNativeTheme} {...options} groups={groups}>
      {view}
    </KimenThemeProvider>,
    options,
  );
}

export function renderData(
  view: ReactElement,
  groups?: KimenThemeProviderProps['groups'],
  options?: Partial<KimenThemeProviderProps>,
) {
  return render(dataView(view, groups, options));
}
