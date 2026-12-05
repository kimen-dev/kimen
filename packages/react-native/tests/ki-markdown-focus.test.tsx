// @native:ki-markdown
// @spec:130-ki-markdown
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { first, renderThemed, styles } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

it.each(['android', 'ios'] as const)(
  'S7 S10 paints focus on an inline link and activates it once on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const route = jest.fn();
    await renderThemed(<KiMarkdown srcText="Read the [Guide](/guide) today." />, {
      groups: [markdown, checkbox, link],
      tokens: { 'ki-focus-ring-color': '#124488', 'ki-focus-ring-width': 3 },
      onNavigate: route,
    });
    const target = () => screen.getByRole('link', { name: 'Guide' });
    expect(styles(target()).outlineWidth).toBeUndefined();
    await fireEvent(target(), 'focus');
    expect(styles(target())).toMatchObject({ outlineColor: '#124488', outlineWidth: 3 });
    expect(target().props.focusable).toBe(true);
    await (platform === 'ios'
      ? fireEvent(target(), 'accessibilityTap')
      : fireEvent.press(target()));
    expect(route).toHaveBeenCalledTimes(1);
    expect(route).toHaveBeenCalledWith('/guide');
    await fireEvent(target(), 'blur');
    expect(styles(target()).outlineWidth).toBeUndefined();
  },
);

const profiles = themeProfiles.map((profile) => ({ ...profile, reducedMotion: true }));

it.each(profiles)(
  'S10 maintains the link focus ring against plain and muted Markdown in %o',
  async (profile) => {
    const groups = themeGroups(profile.name, 'ki-markdown', 'ki-checkbox', 'ki-link');
    const theme = themeSelector(profile.name)(profile);
    const surfaces = first(groups).select(profile);
    const base = theme.tokens['ki-surface-base'];
    await renderThemed(<KiMarkdown srcText={'[Guide](/guide)\n\n> [Terms](/terms)'} />, {
      groups,
      theme: () => theme,
    });
    const guide = screen.getByRole('link', { name: 'Guide' });
    await fireEvent(guide, 'focus');
    const quote = screen.getByRole('link', { name: 'Terms' });
    await fireEvent(quote, 'focus');
    expect(
      formContrast(String(styles(guide).outlineColor), String(surfaces['ki-markdown-bg']), base),
    ).toBeGreaterThanOrEqual(3);
    expect(
      formContrast(
        String(styles(quote).outlineColor),
        String(surfaces['ki-markdown-muted-bg']),
        base,
      ),
    ).toBeGreaterThanOrEqual(3);
  },
);
