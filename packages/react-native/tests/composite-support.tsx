import type { NativeTokenGroup } from '@kimen/react-native/theme';
import { afterEach, jest } from '@jest/globals';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager } from 'react-native';

import { overlayTests } from './overlay-support.js';

type TokenPair = readonly [NativeTokenGroup, NativeTokenGroup];

const contrastPreference = jest.spyOn(AccessibilityInfo, 'isDarkerSystemColorsEnabled');
const defaultContrast = contrastPreference.getMockImplementation();

afterEach(() => {
  contrastPreference.mockReset();
  if (defaultContrast) contrastPreference.mockImplementation(defaultContrast);
  jest.restoreAllMocks();
});

export function compositeTests(...groups: readonly TokenPair[]) {
  const { overlayTheme: themed } = overlayTests(...groups);
  type Settings = NonNullable<Parameters<typeof themed>[1]> & {
    direction?: 'ltr' | 'rtl';
    increasedContrast?: boolean;
  };

  function overlayTheme(node: ReactElement, settings: Settings = {}) {
    const { direction, increasedContrast = false, ...props } = settings;
    if (direction) jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
    contrastPreference.mockResolvedValue(increasedContrast);
    return themed(node, props);
  }
  return {
    overlayTheme,
    renderOverlay: (node: ReactElement, settings?: Settings) =>
      render(overlayTheme(node, settings)),
  };
}
