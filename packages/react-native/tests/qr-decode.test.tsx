// @spec:026-ki-qr
// @native:ki-qr
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { I18nManager, Platform, Pressable, Text, View } from 'react-native';

import { KiQr } from '@kimen/react-native/ki-qr';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as onmarsQr } from '@kimen/react-native/theme/onmars/ki-qr';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialQr } from '@kimen/react-native/theme/material3/ki-qr';
import { hosts, paint, renderThemed, styles, svgHost, themed } from './support.js';

type Decode = (rgba: Uint8ClampedArray, width: number, height: number) => { data: string } | null;
// The Elements QR suite already pins the independent jsQR decoder.
const elementsTestTools = createRequire(resolve(__dirname, '../../elements/package.json'));
const decode = elementsTestTools('jsqr') as Decode;

interface NativeRect {
  readonly matrix?: readonly number[];
  readonly width: number | string;
  readonly height: number | string;
  readonly rx?: number | string;
  readonly fill: unknown;
}

function rgba(value: unknown): readonly number[] {
  const packed = Number(paint(value));
  return [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255, packed >>> 24];
}

// Sample the rendered, rounded SVG rectangles in order at 3x scale.
function rasterize(name: string) {
  const tile = styles(screen.getByLabelText(name));
  const size = Number(tile.width) * 3;
  const padding = Number(tile.padding) * 3;
  const viewBox = Number(svgHost().props.vbWidth);
  const scale = (size - padding * 2) / viewBox;
  const pixels = new Uint8ClampedArray(size * size * 4);
  const background = rgba(tile.backgroundColor);
  for (let i = 0; i < pixels.length; i += 4) pixels.set(background, i);

  for (const rect of hosts('RNSVGRect')) {
    const { matrix, width, height, rx, fill } = rect.props as unknown as NativeRect;
    const start = padding + (matrix?.[4] ?? 0) * scale;
    const top = padding + (matrix?.[5] ?? 0) * scale;
    const inline = Number(width) * scale;
    const block = Number(height) * scale;
    const radius = Math.min(Number(rx ?? 0) * scale, inline / 2, block / 2);
    const color = rgba(fill);
    for (let y = Math.floor(top); y < Math.ceil(top + block); y += 1) {
      for (let x = Math.floor(start); x < Math.ceil(start + inline); x += 1) {
        const centerX = x + 0.5 - start;
        const centerY = y + 0.5 - top;
        if (centerX < 0 || centerY < 0 || centerX >= inline || centerY >= block) continue;
        const dx = Math.max(radius - centerX, centerX - (inline - radius), 0);
        const dy = Math.max(radius - centerY, centerY - (block - radius), 0);
        if (dx * dx + dy * dy <= radius * radius) pixels.set(color, (y * size + x) * 4);
      }
    }
  }

  return { payload: decode(pixels, size, size)?.data, quietModules: padding / (scale * 8) };
}

const payloads = [
  'https://onmars.dev',
  'Reunión mañana — Zúrich',
  'こんにちは世界',
  'Ticket 🎫 №42',
];

const profiles = [
  ['Onmars light standard', onmars, onmarsQr, 'light', false],
  ['Onmars light increased', onmars, onmarsQr, 'light', true],
  ['Onmars dark standard', onmars, onmarsQr, 'dark', false],
  ['Onmars dark increased', onmars, onmarsQr, 'dark', true],
  ['Material 3 light standard', material, materialQr, 'light', false],
  ['Material 3 light increased', material, materialQr, 'light', true],
  ['Material 3 dark standard', material, materialQr, 'dark', false],
  ['Material 3 dark increased', material, materialQr, 'dark', true],
] as const;

it.each(profiles)(
  'S1 S2 S8 S9 S10 S11 decodes the rendered rectangles and replacements in %s, including rounded RTL',
  async (_, select, group, scheme, increasedContrast) => {
    const name = 'Pair your device';
    const options = {
      theme: (preferences: Parameters<typeof select>[0]) =>
        select({ ...preferences, increasedContrast }),
      scheme,
      groups: [group],
    };
    const view = await renderThemed(<KiQr label={name} value={payloads[0]} />, options);
    for (const value of payloads) {
      await view.rerender(themed(<KiQr label={name} value={value} />, options));
      const code = rasterize(name);
      expect(code.payload).toBe(value);
      expect(code.quietModules).toBeGreaterThanOrEqual(4 - 0.00001);
    }
    jest.replaceProperty(I18nManager, 'isRTL', true);
    for (const value of [...payloads, 'https://onmars.dev/pricing']) {
      await view.rerender(
        themed(<KiQr label={name} value={value} />, {
          ...options,
          tokens: { 'ki-qr-module-radius': 3, 'ki-qr-finder-radius': 8, 'ki-qr-size': 160 },
        }),
      );
      expect(rasterize(name).payload).toBe(value);
    }
  },
);

it.each(['android', 'ios'] as const)(
  'S5 leaves the graphic out of the %s interactive focus roster',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    await renderThemed(
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous"
          onPress={() => undefined}
        >
          <Text>Previous</Text>
        </Pressable>
        <KiQr label="Pair your device" value="https://onmars.dev" />
        <Pressable accessibilityRole="button" accessibilityLabel="Next" onPress={() => undefined}>
          <Text>Next</Text>
        </Pressable>
      </View>,
      { groups: [onmarsQr] },
    );
    expect(screen.getByLabelText('Pair your device').props).toMatchObject({
      accessible: os === 'ios',
      focusable: false,
      accessibilityRole: 'image',
    });
    const targets = hosts('View').filter(({ props }) => props.focusable === true);
    expect(targets.map(({ props }) => props.accessibilityLabel)).toEqual(['Previous', 'Next']);
  },
);
