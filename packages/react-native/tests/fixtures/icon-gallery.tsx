import '@kimen/react-native/icons/circle';
import '@kimen/react-native/icons/x';

import { KiIcon } from '@kimen/react-native/ki-icon';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import type { NativeScheme, NativeThemeName } from '@kimen/react-native/theme';
import { selectNativeTheme as material3 } from '@kimen/react-native/theme/material3';
import { tokens as materialIcon } from '@kimen/react-native/theme/material3/ki-icon';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as onmarsIcon } from '@kimen/react-native/theme/onmars/ki-icon';
import { View } from 'react-native';

const profiles = {
  onmars: { theme: onmars, groups: [onmarsIcon] },
  material3: { theme: material3, groups: [materialIcon] },
};

export function IconGallery({
  theme,
  scheme,
}: {
  theme: Extract<NativeThemeName, keyof typeof profiles>;
  scheme: NativeScheme;
}) {
  return (
    <KimenThemeProvider {...profiles[theme]} scheme={scheme}>
      <View>
        <KiIcon name="x" label="Close" size="sm" />
        <KiIcon name="circle" label="Circle" size="lg" />
        <KiIcon name="circle" size="inherit" />
      </View>
    </KimenThemeProvider>
  );
}
