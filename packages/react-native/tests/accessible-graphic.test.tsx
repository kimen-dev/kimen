import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Platform, View } from 'react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiIndicator } from '@kimen/react-native/ki-indicator';
import { KiStatus } from '@kimen/react-native/ki-status';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as indicator } from '@kimen/react-native/theme/onmars/ki-indicator';
import { tokens as status } from '@kimen/react-native/theme/onmars/ki-status';
import { renderThemed } from './support.js';

const theme: typeof selectNativeTheme = (settings) =>
  selectNativeTheme({ ...settings, reducedMotion: true });

it('keeps named Android graphics readable with a passive native focus configuration', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(
    <View>
      <KiAvatar label="Ana" initials="AG" />
      <KiIndicator label="Slides" count={3} current={2} />
      <KiStatus label="Online" />
    </View>,
    { theme, groups: [avatar, indicator, status] },
  );
  for (const label of ['Ana', 'Slides, 2 / 3', 'Online']) {
    expect(screen.getByLabelText(label).props).toMatchObject({
      accessibilityRole: 'image',
      accessible: false,
      focusable: false,
      screenReaderFocusable: true,
      importantForAccessibility: 'yes',
    });
  }
});
