// @native:ki-markdown
// @spec:130-ki-markdown
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialMarkdown } from '@kimen/react-native/theme/material3/ki-markdown';
import { tokens as materialCheckbox } from '@kimen/react-native/theme/material3/ki-checkbox';
import { tokens as materialLink } from '@kimen/react-native/theme/material3/ki-link';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { renderThemed, styles } from './support.js';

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

const profiles = [onmars, material].flatMap((selectTheme) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    [false, true].map((increasedContrast) => ({
      selectTheme,
      scheme,
      increasedContrast,
      reducedMotion: true,
    })),
  ),
);

it.each(profiles)(
  'S10 maintains the link focus ring against plain and muted Markdown in %o',
  async (profile) => {
    const materialProfile = profile.selectTheme === material;
    const markdownGroup = materialProfile ? materialMarkdown : markdown;
    const groups = materialProfile
      ? [materialMarkdown, materialCheckbox, materialLink]
      : [markdown, checkbox, link];
    const scheme = profile.selectTheme(profile);
    const surfaces = markdownGroup.select(profile);
    const base = scheme.tokens['ki-surface-base'];
    await renderThemed(<KiMarkdown srcText={'[Guide](/guide)\n\n> [Terms](/terms)'} />, {
      groups,
      theme: () => scheme,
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
