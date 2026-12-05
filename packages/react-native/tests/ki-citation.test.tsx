// @native:ki-citation
// @spec:110-ki-sources
import { KiCitation } from '@kimen/react-native/ki-citation';
import { tokens as citation } from '@kimen/react-native/theme/onmars/ki-sources';
import { tokens as materialCitation } from '@kimen/react-native/theme/material3/ki-sources';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as materialPopover } from '@kimen/react-native/theme/material3/ki-popover';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager, Linking } from 'react-native';
import {
  action,
  first,
  hosts,
  layout,
  measureFrames,
  overlayTests,
  styles,
} from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests(
  [citation, materialCitation],
  [popover, materialPopover],
);
const sources = [
  { id: 'findings', sourceTitle: 'Findings', href: '/findings' },
  { id: 'methods', sourceTitle: 'Methods', href: 'https://example.org/study' },
  { id: 'blocked', sourceTitle: 'Blocked', href: 'javascript:blocked' },
];

it('S1 S4 S5 S6 S15 numbers repeat references and updates the same markers within each explicit scope', async () => {
  const answer = (citationOrder: readonly string[]) => (
    <>
      <KiCitation citationRef="methods" citationSources={sources} citationOrder={citationOrder} />
      <KiCitation citationRef="findings" citationSources={sources} citationOrder={citationOrder} />
      <KiCitation citationRef="methods" citationSources={sources} citationOrder={citationOrder} />
      <KiCitation citationRef="blocked" citationSources={sources} />
      <KiCitation citationRef="unknown" citationSources={sources} />
      <KiCitation
        citationRef="methods"
        citationSources={[{ id: 'methods', sourceTitle: 'Other answer', snippet: 'Local note' }]}
      />
    </>
  );
  const view = await renderOverlay(answer(['methods', 'findings', 'methods']));
  const names = () =>
    screen.getAllByRole('button').map((button) => button.props.accessibilityLabel);
  expect(names()).toEqual([
    'Source 1: Methods',
    'Source 2: Findings',
    'Source 1: Methods',
    'Source 1: Other answer',
  ]);
  await view.rerender(overlayTheme(answer(['findings', 'methods'])));
  expect(names()).toEqual([
    'Source 2: Methods',
    'Source 1: Findings',
    'Source 2: Methods',
    'Source 1: Other answer',
  ]);
});

it('S3 S7 S8 S9 S10 S11 S12 S13 S14 opens the named touch panel and follows the selected reference through Linking', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  measureFrames([40, 100, 44, 44], [0, 0, 320, 600]);
  await renderOverlay(
    <KiCitation citationRef="methods" citationSources={sources} citationOrder={['methods']} />,
    {
      tokens: { 'ki-citation-bg': '#112233' },
      theme: (settings) => selectNativeTheme({ ...settings, increasedContrast: true }),
    },
  );
  const trigger = action('Source 1: Methods');
  expect(styles(trigger)).toMatchObject({ minWidth: 44, minHeight: 44, direction: 'rtl' });
  await fireEvent(trigger, 'focus');
  expect(Number(styles(trigger).outlineWidth)).toBeGreaterThan(0);
  expect(screen.queryByText('example.org')).toBeNull();
  expect(styles(screen.getByText('1')).backgroundColor).toBe('#112233');
  await fireEvent.press(trigger);
  expect(action('Source 1: Methods').props.accessibilityState).toMatchObject({ expanded: true });
  const panel = first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
  await fireEvent(panel, 'layout', layout(210, 156));
  expect(styles(panel).opacity).toBe(1);
  expect(Number(styles(panel).borderWidth)).toBeGreaterThan(0);
  expect(screen.getByText('example.org')).toBeOnTheScreen();
  expect(styles(screen.getByRole('link', { name: 'Methods' }))).toMatchObject({
    minWidth: 44,
    minHeight: 44,
  });
  await fireEvent.press(screen.getByRole('link', { name: 'Methods' }));
  expect(open).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith('https://example.org/study');
});

it('S3 previews the source on hover without expanding, following the link or moving accessibility focus', async () => {
  const follow = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined).mockClear();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus');
  measureFrames([40, 100, 44, 44]);
  await renderOverlay(
    <KiCitation citationRef="methods" citationSources={sources} citationOrder={['methods']} />,
  );
  const trigger = action('Source 1: Methods');
  await fireEvent(trigger, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
  const preview = screen.getByText('example.org', { includeHiddenElements: true });
  expect(screen.getByText('Methods', { includeHiddenElements: true })).toBeOnTheScreen();
  const surface = preview.parent;
  if (!surface) throw new Error('Expected the native preview surface');
  await fireEvent(surface, 'layout', layout(160, 68));
  expect(Number(styles(surface).top)).toBeLessThan(0);
  expect(styles(surface).opacity).toBeUndefined();
  expect(preview).toBeOnTheScreen();
  expect(trigger.props.accessibilityState).toMatchObject({ expanded: false });
  expect(screen.container.queryAll(({ type }) => type === 'Modal')).toHaveLength(0);
  expect(focus).not.toHaveBeenCalled();
  expect(follow).not.toHaveBeenCalled();
  await fireEvent(trigger, 'pointerLeave', { nativeEvent: { pointerType: 'mouse' } });
  expect(screen.queryByText('example.org', { includeHiddenElements: true })).toBeNull();
});
