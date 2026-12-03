// @native:ki-notification
// @spec:198-ki-notification-center
import { expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';

import { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';
import { tokens as notificationCenterBase } from '@kimen/react-native/theme/onmars/ki-notification-center';
import { tokens as notificationCenterMd } from '@kimen/react-native/theme/material3/ki-notification-center';
import { compositeTests } from './composite-support.js';
import { action } from './overlay-support.js';

import { screen } from '@testing-library/react-native';

const { renderOverlay } = compositeTests([notificationCenterBase, notificationCenterMd]);

const collisionIds = ['activate', 'longpress', 'escape', 'magicTap', 'increment', 'decrement'];
it.each(collisionIds)('S4 separates the row activation from the authored %s action', async (id) => {
  const select = jest.fn();
  await renderOverlay(
    <KiNotificationCenter
      open
      onKiSelect={select}
      items={[
        { id: 'release', title: 'Release', read: false, actions: [{ id, label: 'Archive' }] },
      ]}
    />,
  );
  const unread = action('Release, unread');
  const [custom] = unread.props.accessibilityActions as { name: string; label: string }[];

  await fireEvent(unread, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });

  expect(select).toHaveBeenCalledWith({ id: 'release', value: 'release', readIds: ['release'] });
  expect(custom).toMatchObject({
    name: expect.stringMatching(/^kimen\.action\./u),
    label: 'Archive',
  });
  await fireEvent(screen.getByRole('button', { name: 'Release' }), 'accessibilityAction', {
    nativeEvent: { actionName: custom?.name },
  });
  expect(select).toHaveBeenLastCalledWith({ id: 'release', value: id });
  expect(select).toHaveBeenCalledTimes(2);
});
