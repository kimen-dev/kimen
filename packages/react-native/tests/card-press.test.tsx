// @spec:009-ki-card
// @native:ki-card
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiCard } from '@kimen/react-native/ki-card';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as onmarsCard } from '@kimen/react-native/theme/onmars/ki-card';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialCard } from '@kimen/react-native/theme/material3/ki-card';
import { first, hosts, renderThemed, styles, themed } from './support.js';

function contrast(ink: string, surface: string) {
  function luma(hex: string) {
    return [1, 3, 5].reduce((sum, index, channel) => {
      const s = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
      const linear = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      return sum + linear * ([0.2126, 0.7152, 0.0722][channel] ?? 0);
    }, 0);
  }
  const colors = [luma(ink), luma(surface)];
  return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
}

const profiles = [
  ['Onmars light standard', onmars, onmarsCard, 'light', false],
  ['Onmars light increased', onmars, onmarsCard, 'light', true],
  ['Onmars dark standard', onmars, onmarsCard, 'dark', false],
  ['Onmars dark increased', onmars, onmarsCard, 'dark', true],
  ['Material 3 light standard', material, materialCard, 'light', false],
  ['Material 3 light increased', material, materialCard, 'light', true],
  ['Material 3 dark standard', material, materialCard, 'dark', false],
  ['Material 3 dark increased', material, materialCard, 'dark', true],
] as const;

it.each(profiles)(
  'S6 S7 measures the card press outline in %s against the resting and surrounding fills',
  async (_, select, group, scheme, increasedContrast) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const preferences = { scheme, increasedContrast };
    const semantic = select(preferences).tokens;
    const theme = {
      scheme,
      groups: [group],
      theme: (input: Parameters<typeof select>[0]) => select({ ...input, increasedContrast }),
    };
    const card = (variant: 'default' | 'elevated' | 'filled' | 'outlined') => (
      <KiCard header="Project" interactive variant={variant} />
    );
    const view = await renderThemed(card('default'), theme);
    for (const variant of ['default', 'elevated', 'filled', 'outlined'] as const) {
      await view.rerender(themed(card(variant), theme));
      const surface = first(hosts('View'));
      const original = styles(surface);
      const button = screen.getByRole('button', { name: 'Project' });
      await fireEvent(button, 'pressIn');
      const press = first(
        hosts('View').filter(
          (node) =>
            node.props.pointerEvents === 'none' &&
            styles(node).backgroundColor === semantic['ki-surface-pressed-overlay-inverse'],
        ),
      );
      const stroke = styles(press);
      expect(stroke.borderWidth).toBeGreaterThan(0);
      for (const fill of [
        original.backgroundColor,
        semantic['ki-surface-base'],
        semantic['ki-surface-s0'],
        semantic['ki-surface-s1'],
        semantic['ki-surface-s2'],
      ]) {
        expect(contrast(String(stroke.borderColor), String(fill))).toBeGreaterThanOrEqual(3);
      }
      expect(styles(surface)).toEqual(original);
      await fireEvent(button, 'focus');
      expect(styles(press)).toEqual(stroke);
      await fireEvent(button, 'blur');
      await fireEvent(button, 'pressOut');
    }
  },
);
