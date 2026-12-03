// @native:ki-fab-menu
// @spec:128-ki-fab-menu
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
    expect(container.children[1]).toBe(close);
    expect(container.parent?.type).toBe('SafeAreaView');
    expect(scrollport.props).toMatchObject({ role: 'menu', accessibilityLabel: 'Actions' });
    expect(styles(container)).toMatchObject({
      flexDirection: 'column',
      justifyContent: 'flex-end',
      alignItems: 'flex-end',
      direction,
      paddingBottom: 48,
      gap: 24,
    });
    expect(styles(scrollport)).toMatchObject({ flexGrow: 0, flexShrink: 1 });
    expect(styles({ props: { style: scrollport.props.contentContainerStyle } }).gap).toBe(6);
    expect(styles(close).flexShrink ?? 0).toBe(0);
    expect(Number(styles(close).minWidth)).toBeGreaterThanOrEqual(56);
    expect(Number(styles(close).minHeight)).toBeGreaterThanOrEqual(56);
  },
);
