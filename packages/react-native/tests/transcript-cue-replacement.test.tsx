// @spec:307-react-native-ai-composites
import { KiTranscript } from '@kimen/react-native/ki-transcript';
import { tokens as transcript } from '@kimen/react-native/theme/onmars/ki-transcript';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { announce, renderThemed, themed } from './support.js';

const options = { groups: [transcript, button] };

it('S5 announces a replacement cue with the same timing once and leaves focus in place', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const spoken = announce();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus');
  const ana = { start: 0, end: 4, speaker: 'Ana', text: 'Start here.' };
  const leo = { start: 0, end: 4, speaker: 'Leo', text: 'Replacement.' };
  const view = await renderThemed(<KiTranscript currentTime={1} segments={[ana]} />, options);
  await view.rerender(themed(<KiTranscript currentTime={1} segments={[leo]} />, options));
  expect(screen.getByText('Leo')).toBeOnTheScreen();
  await view.rerender(themed(<KiTranscript currentTime={2} segments={[{ ...leo }]} />, options));
  expect(spoken.mock.calls).toEqual([
    ['0:00 Ana Start here.', { queue: true }],
    ['0:00 Leo Replacement.', { queue: true }],
  ]);
  expect(focus).not.toHaveBeenCalled();
});
