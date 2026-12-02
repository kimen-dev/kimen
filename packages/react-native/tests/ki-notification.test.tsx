// @native:ki-notification
// @spec:198-ki-notification-center
import { expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';

import { KiNotification } from '@kimen/react-native/ki-notification';
import { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';
import { tokens as notificationCenterBase } from '@kimen/react-native/theme/onmars/ki-notification-center';
import { tokens as notificationCenterMd } from '@kimen/react-native/theme/material3/ki-notification-center';
import { compositeTests } from './composite-support.js';
import { action, material, styles } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests([
  notificationCenterBase,
  notificationCenterMd,
]);

it('S4 S5 S6 S8 supplies a single accessible notification with the authored title, body and action', async () => {
  const select = jest.fn();
  const widget = (
    <KiNotificationCenter open onKiSelect={select}>
      <KiNotification value="incident" heading="Incident" time="10:32" actionLabel="Details">
        Service recovered
      </KiNotification>
    </KiNotificationCenter>
  );
  const name = 'Incident Service recovered 10:32, unread';
  const view = await renderOverlay(widget);
  const fill = styles(action(name)).backgroundColor;
  expect(action(name).props.accessibilityActions).toEqual([
    { name: 'kimen.action.0', label: 'Details' },
  ]);
  await fireEvent(action(name), 'accessibilityAction', {
    nativeEvent: { actionName: 'kimen.action.0' },
  });
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith({ id: 'incident', value: 'open' });
  await view.rerender(overlayTheme(widget, { theme: material, scheme: 'dark' }));
  expect(styles(action(name)).backgroundColor).not.toBe(fill);
});
