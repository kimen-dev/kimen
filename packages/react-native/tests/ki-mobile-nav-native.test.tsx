// @spec:285-react-native-navigation-composites

import { KiMobileNav } from '@kimen/react-native/ki-mobile-nav';
import { KiMobileNavItem } from '@kimen/react-native/ki-mobile-nav-item';

import { tokens as bar } from '@kimen/react-native/theme/onmars/ki-mobile-nav';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-mobile-nav-item';

import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { navigationThemed, renderNavigation } from './navigation-support.js';

import { first, styles } from './support.js';

it('S2 updates the bottom and logical inline padding when the host changes insets', async () => {
  const content = (safeAreaInsets: { start: number; end: number; bottom: number }) => (
    <KiMobileNav safeAreaInsets={safeAreaInsets}>
      <KiMobileNavItem iconName="circle" href="/home">
        Home
      </KiMobileNavItem>
    </KiMobileNav>
  );
  const view = await renderNavigation(content({ start: 17, end: 29, bottom: 34 }), [bar, tab]);
  const container = () => {
    const row = first(screen.container.queryAll(({ props }) => props.role === 'tablist'));
    if (!row.parent) throw new Error('Expected the bar inside the safe area');
    return row.parent;
  };
  expect(styles(container())).toMatchObject({
    paddingInlineStart: 17,
    paddingInlineEnd: 29,
    paddingBottom: 34,
  });
  await view.rerender(navigationThemed(content({ start: 44, end: 21, bottom: 12 }), [bar, tab]));
  expect(styles(container())).toMatchObject({
    paddingInlineStart: 44,
    paddingInlineEnd: 21,
    paddingBottom: 12,
  });
  expect(styles(screen.getByRole('tab')).minHeight).toBeGreaterThanOrEqual(48);
});
