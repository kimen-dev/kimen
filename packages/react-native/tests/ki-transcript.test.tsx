// @native:ki-transcript
// @spec:228-ki-transcript
import { KiTranscript } from '@kimen/react-native/ki-transcript';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as transcript } from '@kimen/react-native/theme/onmars/ki-transcript';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { formContrast } from '../src/form-contrast.js';
import { increasedTheme } from './visual-contrast.fixture.js';
import { announce, first, hosts, renderThemed, styles, themed } from './support.js';

const transcriptGroups = [avatar, transcript, input, copy, icon, button, iconButton, spinner];
const options = { groups: transcriptGroups };
const segments = [
  { start: 0, end: 4, speaker: 'Ana', text: 'Start here.' },
  { start: 4, end: 8, speaker: 'Leo', text: 'Continue.' },
];

it('S1 S2 S3 S6 follows the host clock and requests a seek without moving focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const seek = jest.fn();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus');
  const speech = announce();
  const transcriptAt = (currentTime: number) => (
    <KiTranscript segments={segments} currentTime={currentTime} onKiSeek={seek} />
  );
  const theme = { ...options, tokens: { 'ki-transcript-current-bg': '#112233' } };
  const view = await renderThemed(transcriptAt(0), theme);
  const target = () => screen.getByRole('button', { name: 'Play from 0:04' });
  expect(styles(target())).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(target(), 'accessibilityTap');
  expect(seek).toHaveBeenCalledTimes(1);
  expect(seek).toHaveBeenCalledWith({ time: 4 });
  expect(speech).not.toHaveBeenCalledWith('0:04 Leo Continue.', { queue: true });
  await view.rerender(themed(transcriptAt(4.5), theme));
  expect(speech).toHaveBeenCalledWith('0:04 Leo Continue.', { queue: true });
  expect(focus).not.toHaveBeenCalled();
  const active = first(hosts('View').filter((row) => styles(row).backgroundColor === '#112233'));
  expect(active.props.accessibilityState).toMatchObject({ selected: true });
  const list = first(hosts('View').filter(({ props }) => props.role === 'list'));
  expect(list.props.accessibilityLabel).toBe('Transcript');
  const items = list.queryAll(({ props }) => props.role === 'listitem');
  expect(items).toHaveLength(2);
  expect(items[1]).toBe(active);
  expect(within(active).getByRole('button', { name: 'Play from 0:04' })).toBeOnTheScreen();
  await view.rerender(themed(transcriptAt(5), theme));
  expect(speech.mock.calls.filter(([text]) => text === '0:04 Leo Continue.')).toHaveLength(1);
});

it('S4 searches by speaker and resets a hidden search while keeping the copy source intact', async () => {
  const writeClipboard = jest.fn<(value: string) => void>();
  const transcriptWithSearch = (searchable: boolean) => (
    <KiTranscript segments={segments} searchable={searchable} writeClipboard={writeClipboard} />
  );
  const view = await renderThemed(transcriptWithSearch(true), options);
  await fireEvent.changeText(screen.getByLabelText('Search the transcript'), 'leo');
  expect(screen.queryByText('Ana')).toBeNull();
  expect(screen.queryByText('A', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByText('Leo')).toBeOnTheScreen();
  expect(screen.getByText('L', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByText('L')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Copy transcript' }));
  expect(writeClipboard).toHaveBeenCalledWith('0:00 Ana Start here.\n0:04 Leo Continue.');
  await view.rerender(themed(transcriptWithSearch(false), options));
  expect(screen.getByText('Ana')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Search the transcript')).toBeNull();
});

it('S5 reads WebVTT as literal captions and skips blocked or superseded requests', async () => {
  const read = jest.fn<(url: string, signal: AbortSignal) => Promise<string>>();
  read.mockResolvedValue('WEBVTT\n\n00:04.000 --> 00:08.000\n<v Leo><b>Continue.</b></v>\n');
  const view = await renderThemed(
    <KiTranscript src="https://example.org/cues.vtt" loadCaptions={read} />,
    options,
  );
  expect(await screen.findByText('<b>Continue.</b>')).toBeOnTheScreen();
  expect(screen.getByText('0:04')).toBeOnTheScreen();
  expect(screen.getByText('Leo')).toBeOnTheScreen();
  const signal = read.mock.calls[0]?.[1];
  await view.rerender(
    themed(<KiTranscript src="javascript:invalid" loadCaptions={read} />, options),
  );
  expect(signal?.aborted).toBe(true);
  expect(screen.queryByText('Leo')).toBeNull();
  expect(screen.getByText('Could not load the transcript')).toBeOnTheScreen();
  expect(read).toHaveBeenCalledTimes(1);
  await view.rerender(
    themed(
      <KiTranscript src="https://example.org/cues.vtt" segments={[]} loadCaptions={read} />,
      options,
    ),
  );
  expect(screen.getByText('No transcript available')).toBeOnTheScreen();
  expect(read).toHaveBeenCalledTimes(1);
});

it('S1 S3 S6 paints the panel edge and compact cue hierarchy without an empty status row', async () => {
  await renderThemed(<KiTranscript segments={segments} testID="transcript" />, options);
  expect(styles(screen.getByTestId('transcript')).borderWidth).toBeGreaterThan(0);
  expect(screen.getByText('Ana')).toHaveStyle({ fontWeight: 700 });
  expect(screen.getByText('A', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByText('A')).toBeNull();
  expect(screen.getByText('0:00')).toHaveStyle({ color: '#ad411c' });
  expect(
    styles(first(hosts('View').filter((node) => node.props.role === 'listitem'))).alignItems,
  ).toBe('flex-start');
  expect(hosts('Text').filter((node) => node.props.children === '')).toHaveLength(0);
});

it('S3 strengthens the panel enclosure in dark increased contrast', async () => {
  await renderThemed(<KiTranscript segments={segments} testID="transcript" />, {
    ...options,
    scheme: 'dark',
    theme: increasedTheme,
  });
  const style = styles(screen.getByTestId('transcript'));
  expect(
    formContrast(String(style.borderColor), String(style.backgroundColor), '#22201d'),
  ).toBeGreaterThanOrEqual(3);
});

it('S4 finds words and speakers typed without their diacritics', async () => {
  await renderThemed(
    <KiTranscript
      segments={[
        { start: 0, end: 4, speaker: 'Álex', text: 'La acción empieza.' },
        { start: 4, end: 8, speaker: 'Leo', text: 'Continue.' },
      ]}
      searchable
    />,
    options,
  );
  for (const query of ['accion', 'alex']) {
    await fireEvent.changeText(screen.getByLabelText('Search the transcript'), query);
    expect(screen.getByText('La acción empieza.')).toBeOnTheScreen();
    expect(screen.queryByText('Continue.')).not.toBeOnTheScreen();
  }
});
