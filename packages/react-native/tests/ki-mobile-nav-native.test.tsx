// @spec:285-react-native-navigation-composites

import { KiMobileNav } from '@kimen/react-native/ki-mobile-nav';
import { KiMobileNavItem } from '@kimen/react-native/ki-mobile-nav-item';

import { tokens as bar } from '@kimen/react-native/theme/onmars/ki-mobile-nav';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-mobile-nav-item';

import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { renderNavigation } from './navigation-support.js';

import { first, styles } from './support.js';

it('S2 applies the bottom and logical inline safe-area insets outside the bar', async () => {
  await renderNavigation(
    <KiMobileNav safeAreaInsets={{ start: 17, end: 29, bottom: 34 }}>
      <KiMobileNavItem iconName="circle" href="/home">
        Home
      </KiMobileNavItem>
    </KiMobileNav>,
    [bar, tab],
  );
  const row = first(screen.container.queryAll(({ props }) => props.role === 'tablist'));
  if (!row.parent) throw new Error('Expected the bar inside the safe area');
  expect(styles(row.parent)).toMatchObject({
    paddingInlineStart: 17,
    paddingInlineEnd: 29,
    paddingBottom: 34,
  });
  expect(styles(screen.getByRole('tab')).minHeight).toBeGreaterThanOrEqual(48);
});
