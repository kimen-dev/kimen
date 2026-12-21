import type { NativeComponentTag } from '@kimen/react-native/theme';
import { jest } from '@jest/globals';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react-native';
import { I18nManager } from 'react-native';

import { overlayTests } from './overlay-support.js';
import { first } from './support.js';
import { nativeThemeNames, themeSelector } from './theme-support.js';

export function compositeTests(...tags: readonly NativeComponentTag[]) {
  const { overlayTheme: themed } = overlayTests(
    ...tags,
    ...(tags.includes('ki-notification-center')
      ? (['ki-avatar', 'ki-feature-icon', 'ki-counter', 'ki-segmented-control'] as const)
      : []),
  );
  type Settings = NonNullable<Parameters<typeof themed>[1]> & {
    direction?: 'ltr' | 'rtl';
    increasedContrast?: boolean;
  };

  function overlayTheme(node: ReactElement, settings: Settings = {}) {
    const {
      direction,
      increasedContrast,
      theme = themeSelector(first(nativeThemeNames)),
      ...props
    } = settings;
    if (direction) jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
    // The device preference is read on mount. Select an explicit profile so a
    // rerender also exercises the requested contrast without a device event.
    return themed(node, {
      ...props,
      theme: (profile) =>
        theme({
          ...profile,
          ...(increasedContrast === undefined ? {} : { increasedContrast }),
        }),
    });
  }
  return {
    overlayTheme,
    renderOverlay: (node: ReactElement, settings?: Settings) =>
      render(overlayTheme(node, settings)),
  };
}
