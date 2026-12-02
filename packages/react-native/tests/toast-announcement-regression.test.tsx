// @native:ki-toast
// @spec:049-ki-toast
import { expect, it, jest } from '@jest/globals';
import { act } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';

import { KiToast } from '@kimen/react-native/ki-toast';
import { tokens as toastMaterial } from '@kimen/react-native/theme/material3/ki-toast';
import { tokens as toast } from '@kimen/react-native/theme/onmars/ki-toast';
import { overlayTests, queuedSpeech } from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests([toast, toastMaterial]);
const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const name = 'Draft saved';

interface SpeechEvent {
  announcement: string;
  success: boolean;
}
function listenForSpeech() {
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
  return jest.spyOn(AccessibilityInfo, 'addEventListener').mockClear();
}

it('S3 S4 serializes identical speech after the first toast unmounts', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'ios');
  const events = listenForSpeech();
  const announce = queuedSpeech();
  const close = jest.fn();
  const sample = (first: boolean) => (
    <>
      {first && <KiToast key="first" heading={name} duration={4000} />}
      <KiToast key="second" heading={name} duration={4000} onKiDismiss={close} />
    </>
  );
  const view = await renderOverlay(sample(true));
  await view.rerender(overlayTheme(sample(false)));
  const finish = events.mock.calls.find(([event]) => event === 'announcementFinished')?.[1] as (
    event: SpeechEvent,
  ) => void;
  await act(() => {
    finish({ announcement: name, success: true });
  });
  await advance(4000);
  expect(close).not.toHaveBeenCalled();
  expect(announce).toHaveBeenCalledTimes(2);
  await act(() => {
    finish({ announcement: name, success: true });
  });
  await advance(3999);
  expect(close).not.toHaveBeenCalled();
  await advance(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it('S3 S4 releases a removed toast’s speech queue when its completion never arrives', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'ios');
  const events = listenForSpeech();
  const announce = queuedSpeech();
  const message = 'Changes saved';
  const close = jest.fn();
  const view = await renderOverlay(<KiToast key="old" heading={message} duration={4000} />);
  const finish = events.mock.calls.find(([event]) => event === 'announcementFinished')?.[1] as (
    event: SpeechEvent,
  ) => void;
  await advance(10000);
  await view.rerender(
    overlayTheme(<KiToast key="new" heading={message} duration={4000} onKiDismiss={close} />),
  );
  expect(announce).toHaveBeenCalledTimes(1);
  await advance(20000);
  expect(announce).toHaveBeenCalledTimes(2);
  await act(() => {
    finish({ announcement: message, success: true });
  });
  await advance(10000);
  expect(close).not.toHaveBeenCalled();
  await advance(3999);
  expect(close).not.toHaveBeenCalled();
  await advance(1);
  expect(close).toHaveBeenCalledWith({ reason: 'timeout' });
});

it('verification 2 an overdue identical announcement cannot consume a newer toast deadline', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'ios');
  const events = listenForSpeech();
  const announce = queuedSpeech();
  const message = 'Upload finished';
  const close = jest.fn();
  const view = await renderOverlay(<KiToast key="old" heading={message} duration={4000} />);
  await advance(30000);
  await view.rerender(
    overlayTheme(<KiToast key="new" heading={message} duration={4000} onKiDismiss={close} />),
  );
  const finish = events.mock.calls.find(([event]) => event === 'announcementFinished')?.[1] as (
    event: SpeechEvent,
  ) => void;
  expect(announce).toHaveBeenCalledTimes(2);
  await act(() => {
    finish({ announcement: message, success: true });
  });
  await advance(4000);
  expect(close).not.toHaveBeenCalled();
  await advance(26000);
  expect(announce).toHaveBeenCalledTimes(2);
  expect(close).not.toHaveBeenCalled();
  await advance(4000);
  expect(close).toHaveBeenCalledTimes(1);
});
