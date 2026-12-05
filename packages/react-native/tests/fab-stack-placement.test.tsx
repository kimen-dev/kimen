// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { execFileSync } from 'node:child_process';
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMenuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { compositeTests } from './composite-support.js';
import { action, first, hosts, layout, measureFrames, modal, styles } from './overlay-support.js';
import { measureYoga, yogaNode } from './yoga-bounds.js';

const { renderOverlay } = compositeTests('ki-fab', 'ki-fab-menu', 'ki-fab-menu-item');

afterEach(() => {
  measureFrames().mockReset();
});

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
  it.each(
    (['ltr', 'rtl'] as const).flatMap((direction) =>
      [
        { openerTop: 0, placement: 'below', height: 460 },
        { openerTop: 110, placement: 'below', height: 460 },
        { openerTop: 350, placement: 'above', height: 460 },
        { openerTop: 0, placement: 'fallback', height: 100 },
      ].map((scenario) => ({ direction, ...scenario })),
    ),
  )(
    'S1 S13 keeps actions reachable at the $placement placement for a $direction opener at $openerTop dp',
    async ({ direction, openerTop, placement, height }) => {
      const width = 320;
      const openerHeight = 56;
      const contentHeight = 96;
      const inset = 24;
      const measure = measureFrames();
      measure.mockImplementation(function (
        this: { props: { accessibilityLabel?: string } },
        callback,
      ) {
        if (this.props.accessibilityLabel === 'Actions') {
          callback(132, 20 + openerTop, 56, openerHeight);
        } else {
          callback(10, 20, width, height);
        }
      });
      await renderOverlay(
        <KiFabMenu open label="Actions" bottomInset={inset}>
          <KiFabMenuItem>New report</KiFabMenuItem>
          <KiFabMenuItem>New folder</KiFabMenuItem>
        </KiFabMenu>,
        { direction },
      );
      const close = action('Close menu');
      const scrollport = first(hosts('RCTScrollView'));
      const stack = close.parent ?? close;
      await fireEvent(stack, 'layout', layout(width, height));
      const children = stack.children.filter((child) => typeof child !== 'string');
      const scroll = children.indexOf(scrollport) + 1;
      const frames = measureYoga(probe, width, height, [
        yogaNode(-1, styles(stack)),
        ...children.map((child) => yogaNode(0, styles(child))),
        yogaNode(scroll, { width: 120, height: contentHeight }),
      ]);
      const panel = frames[scroll];
      const trigger = frames[children.indexOf(close) + 1];
      if (!panel || !trigger) throw new Error('Missing FAB layout frames');
      expect(panel.height).toBe(Math.min(contentHeight, height - inset - openerHeight));
      expect(panel.y).toBeGreaterThanOrEqual(0);
      expect(panel.y + panel.height).toBeLessThanOrEqual(height - inset);
      if (placement !== 'fallback') expect(trigger.y).toBe(openerTop);
      if (placement === 'below') expect(panel.y).toBeGreaterThanOrEqual(trigger.y + trigger.height);
      else expect(panel.y + panel.height).toBeLessThanOrEqual(trigger.y);
    },
  );
}

it.each(['ltr', 'rtl'] as const)(
  'S1 S13 S16 stacks the scrolling actions above the fixed %s close control inside the safe area',
  async (direction) => {
    await renderOverlay(
      <KiFabMenu open label="Actions" bottomInset={32}>
        <KiFabMenuItem>New report</KiFabMenuItem>
        <KiFabMenuItem>New folder</KiFabMenuItem>
      </KiFabMenu>,
      {
        direction,
        safeAreaInsets: { top: 10, bottom: 20, start: 5, end: 9 },
        tokens: { 'ki-fab-menu-trigger-gap': 24, 'ki-fab-menu-gap': 6 },
      },
    );

    const close = action('Close menu');
    const scrollport = first(hosts('RCTScrollView'));
    const container = close.parent ?? close;
    expect(scrollport.parent === container).toBe(true);
    expect(container.children[0]).toBe(scrollport);
    expect(container.children[2]).toBe(close);
    const area = first([container.parent].filter((node) => node !== null));
    expect(styles(area)).toMatchObject({
      paddingTop: 10,
      paddingBottom: 20,
      paddingStart: 5,
      paddingEnd: 9,
    });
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

it.each(['ltr', 'rtl'] as const)(
  'S13 tracks an inline opener after the modal lays out again in %s',
  async (direction) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const measure = measureFrames();
    let opener = [120, 245, 56, 56];
    let viewport = [10, 20, 320, 460];
    measure.mockImplementation(function (
      this: { props: { accessibilityLabel?: string } },
      callback,
    ) {
      callback(...(this.props.accessibilityLabel === 'Actions' ? opener : viewport));
    });
    await renderOverlay(
      <KiFabMenu label="Actions">
        <KiFabMenuItem>New report</KiFabMenuItem>
        <KiFabMenuItem>New folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction },
    );
    await fireEvent.press(action('Actions'));
    expect(modal().props.supportedOrientations).toContain('landscape');
    const stack = action('Close menu').parent;
    if (!stack) throw new Error('Missing FAB stack');
    await fireEvent(stack, 'layout', layout(320, 460));
    const scrollport = first(hosts('RCTScrollView'));
    await fireEvent(scrollport, 'layout', layout(140, 70));
    const entry = first(
      screen.container.queryAll(
        (node) => node.props.role === 'menu' && node.props.accessible === true,
      ),
    );
    // Native onLayout is direct. A layout on the name entry cannot measure the scrollport.
    const entryLayout = entry.props.onLayout as
      | ((event: ReturnType<typeof layout>) => void)
      | undefined;
    await act(() => entryLayout?.(layout(320, 16)));
    expect(stack).toHaveStyle({ paddingBottom: 179 });
    expect(action('Close menu')).toHaveStyle({ marginEnd: direction === 'ltr' ? 154 : 110 });
    expect(scrollport).toHaveStyle({
      transform: [{ translateX: direction === 'ltr' ? -154 : 110 }],
    });

    // The safe area can relayout before measureInWindow reports new frames.
    const readFrame = measure.getMockImplementation();
    measure.mockImplementation(() => undefined);
    await fireEvent(stack, 'layout', layout(100, 100));
    expect(stack).toHaveStyle({ paddingBottom: 0 });
    expect(action('Close menu')).toHaveStyle({ marginEnd: direction === 'ltr' ? 0 : 44 });
    if (readFrame) measure.mockImplementation(readFrame);

    opener = direction === 'ltr' ? [21, 115, 56, 56] : [423, 115, 56, 56];
    viewport = [20, 10, 460, 240];
    await fireEvent(stack, 'layout', layout(460, 240));
    expect(stack).toHaveStyle({ paddingBottom: 79 });
    expect(action('Close menu')).toHaveStyle({ marginEnd: 403 });
    expect(scrollport).toHaveStyle({
      transform: [{ translateX: direction === 'ltr' ? -320 : 320 }],
    });
  },
);
