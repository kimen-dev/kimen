import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiDialog } from '@kimen/react-native/ki-dialog';
import { tokens as alertMaterial } from '@kimen/react-native/theme/material3/ki-alert';
import { tokens as dialogMaterial } from '@kimen/react-native/theme/material3/ki-dialog';
import { tokens as alert } from '@kimen/react-native/theme/onmars/ki-alert';
import { tokens as dialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { action, modal, modalContainer, overlayTests } from './overlay-support.js';

const { renderOverlay } = overlayTests([alert, alertMaterial], [dialog, dialogMaterial]);

it('finding 5 completes dialog close after the modal hides and host focus has been restored', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const calls: string[] = [];
  await renderOverlay(
    <KiDialog
      heading="Archive"
      open
      restoreFocus={() => {
        calls.push('restore');
      }}
      onKiClose={({ reason }) => {
        calls.push(reason, screen.queryByText('Archive') ? 'visible' : 'hidden');
      }}
    />,
  );
  const nativeFinish = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(calls).toEqual([]);
  await act(() => {
    nativeFinish();
    nativeFinish();
  });
  expect(calls).toEqual(['restore', 'escape', 'hidden']);
});

it('finding 5 a fullscreen dialog veto leaves the surface present for both supported request paths', async () => {
  const request = jest.fn<() => false>().mockReturnValue(false);
  const completed = jest.fn();
  await renderOverlay(
    <KiDialog
      heading="Archive"
      fullscreen="always"
      open
      onKiRequestClose={request}
      onKiClose={completed}
    />,
  );
  await fireEvent.press(action('Close'));
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(request.mock.calls).toEqual([[{ reason: 'method' }], [{ reason: 'escape' }]]);
  expect(completed).not.toHaveBeenCalled();
  expect(screen.getByText('Archive')).toBeOnTheScreen();
});

it('finding 5 completes alert dismissal after removing the content', async () => {
  const states: boolean[] = [];
  await renderOverlay(
    <KiAlert
      dismissible
      onKiDismiss={() => {
        states.push(screen.queryByText('Saved') !== null);
      }}
    >
      Saved
    </KiAlert>,
  );
  await fireEvent.press(action('Dismiss'));
  expect(states).toEqual([false]);
});
