import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';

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
