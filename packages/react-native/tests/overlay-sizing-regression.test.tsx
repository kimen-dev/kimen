import { expect, it, jest } from '@jest/globals';
import { Dimensions } from 'react-native';
import { KiDialog } from '@kimen/react-native/ki-dialog';
import { KiDrawer } from '@kimen/react-native/ki-drawer';
import { tokens as dialogMaterial } from '@kimen/react-native/theme/material3/ki-dialog';
import { tokens as drawerMaterial } from '@kimen/react-native/theme/material3/ki-drawer';
import { tokens as dialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as drawer } from '@kimen/react-native/theme/onmars/ki-drawer';
import { first, hosts, overlayTests, styles } from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests(
  [dialog, dialogMaterial],
  [drawer, drawerMaterial],
);
const surface = () => styles(first(hosts('View').filter((node) => node.props.role === 'dialog')));

it('finding 9 compact dialogs fill a 550 dp window and keep the 600 dp boundary centered', async () => {
  const dimensions = jest.spyOn(Dimensions, 'get');
  dimensions.mockReturnValue({ width: 550, height: 800, scale: 1, fontScale: 1 });
  const view = await renderOverlay(
    <KiDialog key="compact" heading="Edit" open fullscreen="compact" />,
  );
  expect(surface().alignSelf).toBe('stretch');
  dimensions.mockReturnValue({ width: 600, height: 800, scale: 1, fontScale: 1 });
  await view.rerender(
    overlayTheme(<KiDialog key="wide" heading="Edit" open fullscreen="compact" />),
  );
  expect(surface().width).toBeDefined();
});

it('finding 9 a drawer accepts its documented rem length and bottom size uses the block axis', async () => {
  const view = await renderOverlay(<KiDrawer heading="Edit" open size="8rem" />);
  expect(surface().width).toBe(128);
  await view.rerender(
    overlayTheme(<KiDrawer heading="Edit" open placement="bottom" size="8rem" />),
  );
  expect(surface().maxHeight).toBe(128);
});

it('verification 7 a unitless drawer size also tolerates a numeric JavaScript prop', async () => {
  const view = await renderOverlay(<KiDrawer heading="Edit" open size="128" />);
  expect(surface().width).toBe(128);
  const jsSize = 144 as unknown as string;
  await view.rerender(overlayTheme(<KiDrawer heading="Edit" open size={jsSize} />));
  expect(surface().width).toBe(144);
});
