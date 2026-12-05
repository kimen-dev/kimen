// @native:ki-toolbar
// @spec:111-ki-toolbar
import { execFileSync } from 'node:child_process';
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { I18nManager, View } from 'react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';

import { toolbars } from './navigation-workflows-support.js';
import { styles } from './support.js';

type Host = ReturnType<typeof screen.getByText>;

function layoutRows(root: Host, scroll: Host, label: Host, handles: ReadonlyMap<Host, string>) {
  const path = [label];
  for (let host = label.parent; host !== root; host = host.parent) {
    if (!host) throw new Error('The label must belong to the constrained toolbar');
    path.push(host);
  }
  path.push(root);
  return path
    .reverse()
    .map((host, index) => {
      // The Jest ScrollView omits React Native's base layout and content styles.
      const style =
        host === scroll
          ? {
              flexDirection: 'row',
              flexGrow: 1,
              flexShrink: 1,
              overflow: 'scroll',
              ...styles(host),
            }
          : host.parent === scroll
            ? {
                flexDirection: 'row',
                ...styles({ props: { style: scroll.props.contentContainerStyle } }),
              }
            : styles(host);
      const fields = Object.entries(style).flatMap(([name, value]) =>
        typeof value === 'string' || typeof value === 'number'
          ? [`${name} ${JSON.stringify(String(value))}`]
          : [],
      );
      return [index - 1, handles.get(host) ?? 'view', fields.length, ...fields].join(' ');
    })
    .join('\n');
}

const probe = process.env.KIMEN_NOTE_YOGA;
const cases = (['ltr', 'rtl'] as const).flatMap((direction) =>
  [100, 200].map((scale) => ({ direction, scale })),
);

if (probe) {
  it.each(cases)(
    'S19 wraps a vertical action inside 180 dp ($direction, $scale percent)',
    async ({ direction, scale }) => {
      jest.replaceProperty(I18nManager, 'isRTL', direction === 'rtl');
      const width = 180;
      const title = 'Review the quarterly financial report';
      await toolbars.renderOverlay(
        <View testID="constrained-toolbar" style={{ direction, width }}>
          <KiToolbar label="Reports" orientation="vertical">
            <KiButton>{title}</KiButton>
          </KiToolbar>
        </View>,
      );

      const host = screen.getByTestId('constrained-toolbar');
      const surface = screen.getByTestId('kimen-toolbar-surface');
      expect(styles(surface).direction).toBe(direction);
      const scroll = screen.getByTestId('kimen-toolbar-scroll');
      const action = screen.getByRole('button', { name: title });
      const label = screen.getByText(title);
      const typography = styles(label);
      const fontSize = (Number(typography.fontSize) * scale) / 100;
      const lineHeight = (Number(typography.lineHeight) * scale) / 100;
      expect(label.props.allowFontScaling).not.toBe(false);
      expect(label.props.numberOfLines).toBeUndefined();

      // Use the fixture's four text-layout handles for the toolbar path.
      const handles = new Map([
        [surface, 'note'],
        [scroll, 'body'],
        [action, 'glyph'],
        [label, 'text'],
      ]);
      const bounds = execFileSync(probe, [title, width, fontSize, lineHeight].map(String), {
        encoding: 'utf8',
        input: layoutRows(host, scroll, label, handles),
      })
        .trim()
        .split('\n')
        .map((row) => {
          const [left = NaN, top = NaN, right = NaN, bottom = NaN] = row.split(' ').map(Number);
          return { left, top, right, bottom };
        });
      const text = bounds[3];
      if (bounds.length !== 4 || !text)
        throw new Error('Yoga must report all measured toolbar bounds');
      for (const { left, right } of bounds) {
        expect(right - left).toBeLessThanOrEqual(width);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(width);
      }
      expect(text.bottom - text.top).toBeGreaterThan(lineHeight);
    },
  );
} else {
  it.skip('measures layout with the native Yoga probe', () => undefined);
}
