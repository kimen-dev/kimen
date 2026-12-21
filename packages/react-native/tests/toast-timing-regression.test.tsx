import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';

import { KiToast } from '@kimen/react-native/ki-toast';
import { KiToaster } from '@kimen/react-native/ki-toaster';
import { action, mockJavaScriptAnimations, overlayTests } from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests('ki-toast', 'ki-toaster');
const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const name = 'Draft saved';

it('finding 4 Android adopts the recommended timeout without shortening it on reduced motion changes', async () => {
  mockJavaScriptAnimations();
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
  const timeout = jest
    .spyOn(AccessibilityInfo, 'getRecommendedTimeoutMillis')
    .mockClear()
    .mockResolvedValue(12000);
  const close = jest.fn();
  const sample = <KiToast heading={name} duration={4000} onKiDismiss={close} />;
  const view = await renderOverlay(sample, { motion: true });
  await advance(4000);
  expect(close).not.toHaveBeenCalled();
  expect(timeout).toHaveBeenCalledWith(4000);
  await view.rerender(overlayTheme(sample, { motion: false }));
  await advance(7999);
  expect(close).not.toHaveBeenCalled();
  await advance(1);
  expect(close).toHaveBeenCalledTimes(1);
});

interface SpeechEvent {
  announcement: string;
  success: boolean;
}
function listenForSpeech() {
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
  return jest.spyOn(AccessibilityInfo, 'addEventListener').mockClear();
}

it('finding 4 an iOS toast holds its time until its own queued announcement finishes', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'ios');
  const events = listenForSpeech();
  const close = jest.fn();
  await renderOverlay(<KiToast heading={name} duration={4000} onKiDismiss={close} />);
  await advance(9000);
  expect(close).not.toHaveBeenCalled();
  const speak = events.mock.calls.find(([event]) => event === 'announcementFinished')?.[1] as
    | ((event: SpeechEvent) => void)
    | undefined;
  expect(speak).toBeDefined();
  await act(() => {
    speak?.({ announcement: 'Another message', success: true });
  });
  await advance(5000);
  expect(close).not.toHaveBeenCalled();
  await act(() => {
    speak?.({ announcement: name, success: true });
  });
  await advance(3999);
  expect(close).not.toHaveBeenCalled();
  await advance(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it('finding 4 a missing iOS announcement event has a bounded wait before the full timeout', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'ios');
  listenForSpeech();
  const close = jest.fn();
  await renderOverlay(<KiToast heading={name} duration={4000} onKiDismiss={close} />);
  await advance(5000);
  expect(close).not.toHaveBeenCalled();
  await advance(25000);
  expect(close).not.toHaveBeenCalled();
  await advance(4000);
  expect(close).toHaveBeenCalledTimes(1);
});

it('finding 7 explicit false resets the same timed-out toast and gives it another full countdown', async () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  const close = jest.fn();
  const view = await renderOverlay(<KiToast heading={name} duration={4000} onKiDismiss={close} />);
  await advance(4000);
  expect(close).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(name)).toBeNull();
  await view.rerender(
    overlayTheme(<KiToast heading={name} dismissed={false} duration={4000} onKiDismiss={close} />),
  );
  expect(screen.getByText(name)).toBeOnTheScreen();
  await advance(3999);
  expect(close).toHaveBeenCalledTimes(1);
  await advance(1);
  expect(close).toHaveBeenCalledTimes(2);
});

it('finding 7 a reset toast re-enters toaster queue accounting under its original key', async () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  const first = (
    <KiToast key="first" heading="Earlier" duration={0} dismissLabel="Dismiss earlier" />
  );
  const view = await renderOverlay(
    <KiToaster max={1}>
      {first}
      <KiToast key="draft" heading={name} duration={4000} />
    </KiToaster>,
  );
  await advance(4000);
  expect(screen.getByText('Earlier')).toBeOnTheScreen();
  await view.rerender(
    overlayTheme(
      <KiToaster max={1}>
        {first}
        <KiToast key="draft" heading={name} dismissed={false} duration={4000} />
      </KiToaster>,
    ),
  );
  expect(screen.queryByText('Earlier')).toBeNull();
  expect(screen.getByRole('status', { name })).toBeOnTheScreen();
  await fireEvent.press(action('Dismiss'));
  expect(screen.getByText('Earlier')).toBeOnTheScreen();
});

it.each([
  { slot: false },
  { slot: null },
  { slot: '' },
  { slot: <>{false}</> },
  { slot: [false, null] },
])('S3 S5 expires a non-dismissible toast with an empty action slot (%p)', async ({ slot }) => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  const close = jest.fn();
  await renderOverlay(
    <KiToast
      heading={name}
      dismissible={false}
      duration={5000}
      action={slot}
      onKiDismiss={close}
    />,
  );
  await advance(4999);
  expect(screen.getByText(name)).toBeVisible();
  await advance(1);
  expect(screen.queryByText(name)).toBeNull();
  expect(close).toHaveBeenCalledWith({ reason: 'timeout' });
});
