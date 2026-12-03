// @native:ki-form
// @spec:290-component-landmarks

import { expect, it } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';
import { View } from 'react-native';
import { KiForm } from '@kimen/react-native/ki-form';
import { tokens } from '@kimen/react-native/theme/onmars/ki-form';
import { renderThemed } from './support.js';

it('S1 keeps the form and its heading inside the host page landmarks', async () => {
  await renderThemed(
    <View>
      <View accessible role="banner" accessibilityLabel="Workspace" />
      <View accessible role="main" accessibilityLabel="Page content">
        <KiForm heading="Settings" />
      </View>
      <View accessible role="contentinfo" accessibilityLabel="Contact" />
    </View>,
    { groups: [tokens] },
  );
  const main = screen.getByRole('main', { name: 'Page content' });
  const form = within(main).getByLabelText('Settings');
  expect(form).toHaveProp('role', 'form');
  expect(within(form).getByRole('heading', { name: 'Settings' })).toBeTruthy();
  expect(screen.getAllByRole('banner')).toEqual([
    screen.getByRole('banner', { name: 'Workspace' }),
  ]);
  expect(screen.getAllByRole('main')).toEqual([main]);
  expect(screen.getAllByRole('contentinfo')).toEqual([
    screen.getByRole('contentinfo', { name: 'Contact' }),
  ]);
  expect(screen.queryByRole('complementary')).toBeNull();
});
