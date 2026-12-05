// @native:ki-fab
// @spec:104-ki-fab
import { expect, it, jest } from '@jest/globals';

import { KiFab } from '@kimen/react-native/ki-fab';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { compositeTests } from './composite-support.js';
import { action, styles } from './overlay-support.js';

import { fireEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';

const { renderOverlay } = compositeTests([fabBase, fabMd]);

it.each([24, 27, 28])(
  'S16 applies a visible outline only where Android API %s cannot draw the surface FAB shadow',
  async (sdk) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(sdk);
    await renderOverlay(<KiFab label="Compose" variant="surface" />, { scheme: 'light' });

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
  await fireEvent(fab, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
  expect(Number(styles(fab).elevation)).toBeGreaterThan(Number(rest ?? 0));
  expect(styles(fab).boxShadow).toBeUndefined();
  await fireEvent(fab, 'pointerLeave', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(fab).elevation).toBe(rest);
});
