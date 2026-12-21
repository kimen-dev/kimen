// @native:ki-card
// @native:ki-list
// @spec:009-ki-card
// @spec:016-ki-list
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { processColor, View } from 'react-native';
import { KiCard } from '@kimen/react-native/ki-card';
import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { renderThemed, styles } from './support.js';
import { themeGroups, themeSelector } from './theme-support.js';

function luminance(rgb: readonly number[]) {
  return rgb.reduce((sum, channel, index) => {
    const s = channel / 255;
    return (
      sum +
      (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) *
        ([0.2126, 0.7152, 0.0722][index] ?? 0)
    );
  }, 0);
}

function rgb(color: unknown) {
  if (typeof color !== 'string') throw new Error('Missing resolved color');
  const packed = processColor(color);
  if (typeof packed !== 'number') throw new Error(`Missing color ${color}`);
  return [
    (packed >>> 16) & 255,
    (packed >>> 8) & 255,
    packed & 255,
    (packed >>> 24) / 255,
  ] as const;
}

function edgeContrast(edge: unknown, fill: unknown) {
  const [r, g, b, alpha] = rgb(edge);
  const backdrop = rgb(fill).slice(0, 3);
  const stroke = [r, g, b].map(
    (channel, index) => channel * alpha + (backdrop[index] ?? 0) * (1 - alpha),
  );
  const l = [luminance(stroke), luminance(backdrop)];
  return (Math.max(...l) + 0.05) / (Math.min(...l) + 0.05);
}

it.each(['onmars', 'material3'] as const)(
  '[009 S6] [009 S7] [016 S14] keeps the outlined card and list boundaries legible in %s',
  async (name) => {
    const select = themeSelector(name);
    for (const scheme of ['light', 'dark'] as const) {
      const surface = select({ scheme }).tokens['ki-surface-base'];
      const settings = {
        scheme,
        theme: (options: Parameters<typeof select>[0]) =>
          select({ ...options, increasedContrast: true }),
      };
      const card = await renderThemed(
        <View style={{ backgroundColor: surface }}>
          <KiCard testID="card" variant="outlined" />
        </View>,
        { ...settings, groups: themeGroups(name, 'ki-card') },
      );
      const paint = styles(screen.getByTestId('card'));
      expect(paint.borderWidth).toBeGreaterThan(0);
      expect(edgeContrast(paint.borderColor, paint.backgroundColor)).toBeGreaterThanOrEqual(3);
      expect(edgeContrast(paint.borderColor, surface)).toBeGreaterThanOrEqual(3);
      expect(
        edgeContrast(paint.borderColor, select({ scheme }).tokens['ki-surface-s1']),
      ).toBeGreaterThanOrEqual(3);
      await card.unmount();
      const list = await renderThemed(
        <View style={{ backgroundColor: surface }}>
          <KiList testID="list">
            <KiListItem>Report</KiListItem>
          </KiList>
        </View>,
        { ...settings, groups: themeGroups(name, 'ki-list') },
      );
      const frame = styles(screen.getByTestId('list'));
      if (name === 'material3') expect(frame.borderWidth).toBe(0);
      else {
        expect(frame.borderWidth).toBeGreaterThan(0);
        expect(edgeContrast(frame.borderColor, frame.backgroundColor)).toBeGreaterThanOrEqual(3);
        expect(edgeContrast(frame.borderColor, surface)).toBeGreaterThanOrEqual(3);
      }
      await list.unmount();
    }
  },
);
