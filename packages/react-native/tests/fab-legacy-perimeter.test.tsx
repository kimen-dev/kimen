// @native:ki-fab
// @spec:104-ki-fab
import { expect, it, jest } from '@jest/globals';

import { KiFab } from '@kimen/react-native/ki-fab';
import { compositeTests } from './composite-support.js';
import { action, styles } from './overlay-support.js';

import { fireEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

const { renderOverlay } = compositeTests('ki-fab');
const cases = nativeThemeNames.flatMap((name) => [24, 27, 28].map((sdk) => ({ name, sdk })));

it.each(cases)(
  'S16 applies a visible $name outline only where Android API $sdk cannot draw the surface FAB shadow',
  async ({ name, sdk }) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(sdk);
    await renderOverlay(<KiFab label="Compose" variant="surface" />, {
      scheme: 'light',
      theme: themeSelector(name),
      groups: themeGroups(name, 'ki-fab'),
    });

    const fab = styles(action('Compose'));
    if (sdk < 28) {
      expect(Number(fab.borderWidth)).toBeGreaterThan(0);
      expect(fab.borderColor).toEqual(expect.any(String));
      expect(fab.borderColor).not.toBe(fab.backgroundColor);
    } else {
      expect(fab.borderWidth).toBeUndefined();
      expect(fab.boxShadow).toEqual(expect.any(Array));
    }
  },
);

it('S17 raises the FAB on hover where Android cannot paint its outset shadow', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
  await renderOverlay(<KiFab label="Compose" variant="surface" />);
  const fab = action('Compose');
  const rest = styles(fab).elevation;
  await fireEvent(fab, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(Number(styles(fab).elevation)).toBeGreaterThan(Number(rest ?? 0));
  expect(styles(fab).boxShadow).toBeUndefined();
  await fireEvent(fab, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(fab).elevation).toBe(rest);
});
