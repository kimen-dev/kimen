// @native:ki-page-header
// @spec:191-ki-page-header
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, Pressable, Text } from 'react-native';
import { KiPageHeader } from '@kimen/react-native/ki-page-header';
import { tokens } from '@kimen/react-native/theme/onmars/ki-page-header';
import { renderNavigation } from './navigation-support.js';
import { first, hosts, styles } from './support.js';

it('S1 S2 S3 S4 S5 keeps a scaling heading, its location and actions in order on a narrow surface', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 220, height: 600, fontScale: 2, scale: 1 });
  await renderNavigation(
    <KiPageHeader
      heading="Workspace settings"
      description="Access and permissions"
      breadcrumb={
        <Pressable accessibilityRole="link">
          <Text>Workspace</Text>
        </Pressable>
      }
      actions={
        <Pressable accessibilityRole="button">
          <Text>Save</Text>
        </Pressable>
      }
    />,
    [tokens],
    { tokens: { 'ki-page-header-heading-fg': '#5a155a' } },
  );
  const root = first(hosts('View'));
  await fireEvent(root, 'layout', { nativeEvent: { layout: { width: 220 } } });
  const title = screen.getByRole('header', { name: 'Workspace settings' });
  expect(styles(title)).toMatchObject({ color: '#5a155a' });
  expect(styles(screen.getByText('Access and permissions')).fontWeight).toBe(500);
  expect(title.props.allowFontScaling).not.toBe(false);
  expect(title.props.numberOfLines).toBeUndefined();
  expect(root.children[0]).toBe(screen.getByRole('link'));
  expect(
    styles(first(hosts('View').filter((node) => styles(node).flexDirection === 'column'))),
  ).toBeDefined();
  expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();
});
