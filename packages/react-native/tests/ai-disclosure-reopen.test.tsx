// @spec:307-react-native-ai-composites
import { KiAiLabel } from '@kimen/react-native/ki-ai-label';
import { KiCitation } from '@kimen/react-native/ki-citation';
import { tokens as aiLabel } from '@kimen/react-native/theme/onmars/ki-ai-label';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as sources } from '@kimen/react-native/theme/onmars/ki-sources';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { action, mockScreenReaderTarget, modal, modalContainer } from './overlay-support.js';
import { renderThemed } from './support.js';

const reduced: typeof selectNativeTheme = (settings) =>
  selectNativeTheme({ ...settings, reducedMotion: true });

it.each([
  ['S1', 'AI-generated: about this content', <KiAiLabel explanation="Suggested from notes." />],
  [
    'S2',
    'Source 1: Methods',
    <KiCitation
      citationRef="methods"
      citationSources={[{ id: 'methods', sourceTitle: 'Methods', snippet: 'Study notes.' }]}
    />,
  ],
] as const)(
  'S1 S2 (%s) keeps a reopened %s expanded after the first dismissal arrives',
  async (_id, name, component) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const target = mockScreenReaderTarget(name);
    try {
      await renderThemed(component, { theme: reduced, groups: [aiLabel, popover, sources] });
      await fireEvent(action(name), 'accessibilityTap');
      const firstDismissal = modal().props.onDismiss as () => void;
      await fireEvent(modalContainer(), 'accessibilityEscape');
      expect(action(name).props.accessibilityState).toMatchObject({ expanded: false });
      await fireEvent(action(name), 'accessibilityTap');
      expect(action(name).props.accessibilityState).toMatchObject({ expanded: true });
      await act(firstDismissal);
      expect(target.focus).not.toHaveBeenCalled();
      expect(action(name).props.accessibilityState).toMatchObject({ expanded: true });
      const secondDismissal = modal().props.onDismiss as () => void;
      await fireEvent(modalContainer(), 'accessibilityEscape');
      await act(secondDismissal);
      expect(action(name).props.accessibilityState).toMatchObject({ expanded: false });
      expect(target.focus).toHaveBeenCalledTimes(1);
      expect(target.focus).toHaveBeenCalledWith(target.nativeTag);
    } finally {
      target.restore();
    }
  },
);
