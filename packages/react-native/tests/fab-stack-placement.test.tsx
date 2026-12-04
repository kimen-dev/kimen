// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { execFileSync } from 'node:child_process';
import { expect, it } from '@jest/globals';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { tokens as fabMenuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as fabMenuMd } from '@kimen/react-native/theme/material3/ki-fab-menu';
import { tokens as fabMenuItemBase } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as fabMenuItemMd } from '@kimen/react-native/theme/material3/ki-fab-menu-item';
import { compositeTests } from './composite-support.js';
import { action, first, hosts, styles } from './overlay-support.js';

const { renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

function yogaNode(parent: number, style: ReturnType<typeof styles>) {
  const fields = Object.entries(style).flatMap(([name, value]) =>
    typeof value === 'string' || typeof value === 'number'
      ? [`${name} ${JSON.stringify(String(value))}`]
      : [],
  );
  return [parent, 'view', fields.length, ...fields].join(' ');
}

const probe = process.env.KIMEN_NOTE_YOGA;
const sizes = (['ltr', 'rtl'] as const).flatMap((direction) =>
  [100, 160, 480].flatMap((height) =>
    [0, 20, 32].map((bottomInset) => ({ direction, height, bottomInset })),
  ),
);

if (probe) {
  it.each(sizes)(
    'S1 S13 preserves the close control and scroll space in Yoga ($direction, $height dp, inset $bottomInset)',
    async ({ direction, height, bottomInset }) => {
      await renderOverlay(
        <KiFabMenu open label="Actions" bottomInset={bottomInset}>
          <KiFabMenuItem>New report</KiFabMenuItem>
          <KiFabMenuItem>New folder</KiFabMenuItem>
        </KiFabMenu>,
        { direction },
      );
      const close = action('Close menu');
      const scrollport = first(hosts('RCTScrollView'));
      const container = close.parent ?? close;
      const children = container.children.filter((child) => typeof child !== 'string');
      const scroll = children.indexOf(scrollport) + 1;
      const closeIndex = children.indexOf(close) + 1;
      const contentHeight = 96;
      const width = 320;
      // Model the scroll content's intrinsic size. The surrounding layout comes from the hosts.
      const rows = [
        yogaNode(-1, styles(container)),
        ...children.map((child) => yogaNode(0, styles(child))),
        yogaNode(scroll, { width: 120, height: contentHeight }),
      ];
      const bounds = execFileSync(probe, [String(width), String(height)], {
        encoding: 'utf8',
        input: rows.join('\n'),
      })
        .trim()
        .split('\n')
        .map((row) => row.split(' ').map(Number));
      const [left = NaN, top = NaN, right = NaN, bottom = NaN] = bounds[closeIndex] ?? [];
      const [, scrollTop = NaN, , scrollBottom = NaN] = bounds[scroll] ?? [];
      const usable = height - bottomInset - 56;
      const offset = Number(fabBase.select({})['ki-fab-offset']);
      const gap = Number(fabMenuBase.select({})['ki-fab-menu-trigger-gap']);
      const actualGap = top - scrollBottom;
      const actualOffset = height - bottomInset - bottom;
      expect(top).toBeGreaterThanOrEqual(0);
      expect(bottom).toBeLessThanOrEqual(height - bottomInset);
      expect(bottom - top).toBe(56);
      expect(direction === 'ltr' ? width - right : left).toBe(offset);
      expect(scrollTop).toBeGreaterThanOrEqual(0);
      expect(scrollBottom - scrollTop).toBe(Math.min(contentHeight, usable));
      expect(actualGap).toBeGreaterThanOrEqual(0);
      expect(actualGap).toBeLessThanOrEqual(gap);
      expect(actualOffset).toBeGreaterThanOrEqual(0);
      expect(actualOffset).toBeLessThanOrEqual(offset);
      expect(actualGap + actualOffset).toBe(
        Math.min(gap + offset, Math.max(0, usable - contentHeight)),
      );
    },
  );
} else {
  it.skip('measures layout with the native Yoga probe', () => undefined);
}

it.each(['ltr', 'rtl'] as const)(
  'S1 S13 S16 stacks the scrolling actions above the fixed %s close control inside the safe area',
  async (direction) => {
    await renderOverlay(
      <KiFabMenu open label="Actions" bottomInset={32}>
        <KiFabMenuItem>New report</KiFabMenuItem>
        <KiFabMenuItem>New folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction, tokens: { 'ki-fab-menu-trigger-gap': 24, 'ki-fab-menu-gap': 6 } },
    );

    const close = action('Close menu');
    const scrollport = first(hosts('RCTScrollView'));
    const container = close.parent ?? close;
    expect(scrollport.parent === container).toBe(true);
    expect(container.children[0]).toBe(scrollport);
    expect(container.children[2]).toBe(close);
    expect(container.parent?.type).toBe('SafeAreaView');
    expect(styles(container)).toMatchObject({
      flexDirection: 'column',
      justifyContent: 'flex-end',
      alignItems: 'flex-end',
      direction,
      paddingBottom: 32,
    });
    expect(styles(scrollport)).toMatchObject({ flexGrow: 0, flexShrink: 1 });
    const gap = container.children[1];
    expect(typeof gap === 'object' && styles(gap).maxHeight).toBe(24);
    expect(styles({ props: { style: scrollport.props.contentContainerStyle } }).gap).toBe(6);
    expect(styles(close).flexShrink ?? 0).toBe(0);
    expect(Number(styles(close).minWidth)).toBeGreaterThanOrEqual(56);
    expect(Number(styles(close).minHeight)).toBeGreaterThanOrEqual(56);
  },
);
