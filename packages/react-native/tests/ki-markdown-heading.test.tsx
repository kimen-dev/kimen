// @native:ki-markdown
// @spec:130-ki-markdown
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { hosts, renderThemed, styles } from './support.js';

it.each(['ios', 'android'] as const)(
  'S8 exposes a native heading and a separate focusable link in the same heading on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const onNavigate = jest.fn();
    await renderThemed(<KiMarkdown srcText="## [Guide](/guide)" />, {
      groups: [markdown, checkbox, link],
      onNavigate,
    });

    const guide = screen.getByRole('link', { name: 'Guide' });
    expect(guide.props.focusable).toBe(true);
    const heading = screen.getByRole('header', { name: 'Guide' });
    expect(hosts('Text')).toContain(heading);
    expect(heading.props.focusable).not.toBe(true);
    await fireEvent(guide, 'focus');
    expect(Number(styles(guide).outlineWidth)).toBeGreaterThan(0);
    await fireEvent.press(guide);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('/guide');
  },
);
