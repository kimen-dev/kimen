// @spec:307-react-native-ai-composites
import { KiAiLabel } from '@kimen/react-native/ki-ai-label';
import { KiCitation } from '@kimen/react-native/ki-citation';
import { KiFileCard } from '@kimen/react-native/ki-file-card';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { KiTranscript } from '@kimen/react-native/ki-transcript';
import { tokens as aiLabel } from '@kimen/react-native/theme/onmars/ki-ai-label';
import { tokens as sources } from '@kimen/react-native/theme/onmars/ki-sources';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as fileCard } from '@kimen/react-native/theme/onmars/ki-file-card';
import { tokens as progress } from '@kimen/react-native/theme/onmars/ki-progress';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as code } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as transcript } from '@kimen/react-native/theme/onmars/ki-transcript';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking, Platform } from 'react-native';
import { action, measureFrames, modal, modalContainer } from './overlay-support.js';
import { announce, renderThemed, themed } from './support.js';

const reduced: typeof selectNativeTheme = (settings) =>
  selectNativeTheme({ ...settings, reducedMotion: true });
const defaults = { theme: reduced, groups: [button, icon, iconButton, spinner] };

it('S1 closes AI provenance with Accessibility Escape and no revert', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const revert = jest.fn();
  measureFrames([40, 100, 44, 44], [0, 0, 320, 600]);
  await renderThemed(
    <KiAiLabel explanation="Suggested from the notes" revertible onKiRevert={revert} />,
    {
      ...defaults,
      groups: [...defaults.groups, aiLabel, popover],
    },
  );
  const button = () => action('AI-generated: about this content');
  await fireEvent(button(), 'accessibilityTap');
  const dismiss = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await act(dismiss);
  expect(button().props.accessibilityState).toMatchObject({ expanded: false });
  expect(revert).not.toHaveBeenCalled();
});

it('S2 closes the native reference panel from Android Back without opening a URL', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  measureFrames([40, 100, 44, 44], [0, 0, 320, 600]);
  await renderThemed(
    <KiCitation
      citationRef="study"
      citationSources={[{ id: 'study', sourceTitle: 'Methods', href: 'https://example.org/study' }]}
    />,
    { ...defaults, groups: [...defaults.groups, sources, popover] },
  );
  const button = () => action('Source 1: Methods');
  await fireEvent.press(button());
  expect(button().props.accessibilityActions).toEqual([
    { name: 'kimen-collapse', label: 'Collapse Source 1: Methods' },
  ]);
  await fireEvent(modal(), 'requestClose');
  expect(button().props.accessibilityActions).toEqual([
    { name: 'kimen-expand', label: 'Expand Source 1: Methods' },
  ]);
  expect(open).not.toHaveBeenCalled();
});

it('S3 sends the host one attachment download through accessibility activation', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const download = jest.fn();
  await renderThemed(
    <KiFileCard name="q3-runs.csv" action="download" onKiFileAction={download} />,
    {
      ...defaults,
      groups: [...defaults.groups, fileCard, progress],
    },
  );
  await fireEvent(action('Download q3-runs.csv'), 'accessibilityTap');
  expect(download).toHaveBeenCalledTimes(1);
  expect(download).toHaveBeenCalledWith({ name: 'q3-runs.csv', action: 'download' });
});

it('S4 sends the Markdown sample as plain code to the host clipboard', async () => {
  const writeClipboard = jest.fn<(value: string) => void>();
  const srcText = '```ts\nconst answer = "<plain>";\n```';
  await renderThemed(<KiMarkdown srcText={srcText} writeClipboard={writeClipboard} />, {
    ...defaults,
    groups: [...defaults.groups, markdown, checkbox, code, copy],
  });
  await fireEvent.press(action('Copy code'));
  expect(writeClipboard).toHaveBeenCalledTimes(1);
  expect(writeClipboard).toHaveBeenCalledWith('const answer = "<plain>";');
});

it('S5 speaks the new active cue once without setting accessibility focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const spoken = announce();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus');
  const options = { ...defaults, groups: [...defaults.groups, transcript] };
  const segments = [
    { start: 0, end: 4, speaker: 'Ana', text: 'Opening.' },
    { start: 4, end: 8, speaker: 'Leo', text: 'Next item.' },
  ];
  const view = await renderThemed(<KiTranscript currentTime={0} segments={segments} />, options);
  await view.rerender(themed(<KiTranscript currentTime={4.5} segments={segments} />, options));
  await view.rerender(themed(<KiTranscript currentTime={5} segments={[...segments]} />, options));
  expect(spoken.mock.calls.filter(([message]) => message === '0:04 Leo Next item.')).toEqual([
    ['0:04 Leo Next item.', { queue: true }],
  ]);
  expect(screen.getByText('Next item.')).toBeOnTheScreen();
  expect(focus).not.toHaveBeenCalled();
});
