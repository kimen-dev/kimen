// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import fc from 'fast-check';
import { Dimensions } from 'react-native';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { tokens as menuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as menuMd } from '@kimen/react-native/theme/material3/ki-fab-menu';
import { tokens as itemBase } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as itemMd } from '@kimen/react-native/theme/material3/ki-fab-menu-item';
import { compositeTests } from './composite-support.js';
import {
  expandedFab,
  first,
  hosts,
  layout,
  measureFabFrames,
  presentAndLayoutFabCloser,
  styles,
} from './overlay-support.js';

const { renderOverlay } = compositeTests([fabBase, fabMd], [menuBase, menuMd], [itemBase, itemMd]);
const geometry = fc.record({
  width: fc.integer({ min: 100, max: 480 }),
  height: fc.integer({ min: 100, max: 480 }),
  gap: fc.integer({ min: 0, max: 80 }),
  actionHeight: fc.integer({ min: 44, max: 72 }),
  actionWidth: fc.integer({ min: 44, max: 480 }),
  verticalPadding: fc.integer({ min: 0, max: 64 }),
  inlinePadding: fc.integer({ min: 0, max: 64 }),
});

it.each(['ltr', 'rtl'] as const)(
  'S13 preserves the first action bounds or removes all fallback clearance before scrolling in %s',
  async (direction) => {
    let viewport = Dimensions.get('window');
    jest.spyOn(Dimensions, 'get').mockImplementation(() => viewport);
    let cases = 0;
    await fc.assert(
      fc.asyncProperty(
        geometry,
        async ({
          width,
          height,
          gap,
          actionHeight,
          actionWidth,
          verticalPadding,
          inlinePadding,
        }) => {
          viewport = { ...viewport, width, height };
          const rowWidth = Math.min(width, actionWidth);
          // The native theme supplies a shared padding token. Exercise each axis's
          // generated override with the same laid-out action so width and height stay independent.
          for (const padding of [verticalPadding, inlinePadding]) {
            measureFabFrames(
              (callback) => {
                callback(0, height + 1, 56, 56);
              },
              (callback) => {
                callback(0, 0, width, height);
              },
            ).mockClear();
            const view = await renderOverlay(
              <KiFabMenu open label="Actions">
                <KiFabMenuItem>Report</KiFabMenuItem>
                <KiFabMenuItem>Folder</KiFabMenuItem>
              </KiFabMenu>,
              {
                direction,
                tokens: { 'ki-fab-menu-trigger-gap': gap, 'ki-layout-spacing-md': padding },
              },
            );
            try {
              const actionLayout = layout(rowWidth, actionHeight);
              await fireEvent(
                screen.getByRole('menuitem', { name: 'Report' }),
                'layout',
                actionLayout,
              );
              const closer = first(expandedFab());
              const closeTop = Number(styles(closer.parent ?? closer).top);
              const panel = styles(screen.getByTestId('kimen-composite-sheet'));
              const panelWidth = Number(panel.maxWidth);
              const panelHeight = Number(panel.maxHeight);
              const scrollport = first(hosts('RCTScrollView'));
              const port = styles(scrollport);
              expect(port.maxHeight).toEqual(expect.any(Number));
              expect(port.maxWidth).toEqual(expect.any(Number));
              const portTop = Number(panel.top);
              const panelBottom = portTop + panelHeight;
              const portHeight = Math.min(
                panelHeight,
                Number(port.maxHeight),
                Number(port.height ?? panelHeight),
              );
              const portWidth = Math.min(
                panelWidth,
                Number(port.maxWidth),
                Number(port.width ?? panelWidth),
              );
              const actualGap = closeTop - panelBottom;
              const inset = styles({ props: { style: scrollport.props.contentContainerStyle } });
              const vertical = Number(inset.paddingVertical ?? 0);
              const inline = Number(inset.paddingHorizontal ?? 0);
              const action = actionLayout.nativeEvent.layout;
              const actionTop = portTop + vertical + action.y;
              const actionLeft =
                direction === 'ltr'
                  ? inline + action.x
                  : portWidth - inline - action.width - action.x;

              expect(panelWidth).toBeLessThanOrEqual(width);
              expect(actualGap).toBeGreaterThanOrEqual(0);
              expect(actualGap).toBeLessThanOrEqual(gap);
              if (height >= 56 + actionHeight) {
                expect(actionTop).toBeGreaterThanOrEqual(portTop);
                expect(actionTop + action.height).toBeLessThanOrEqual(portTop + portHeight);
                expect(actionLeft).toBeGreaterThanOrEqual(0);
                expect(actionLeft + action.width).toBeLessThanOrEqual(portWidth);
                if (actualGap < gap) expect(vertical).toBe(0);
                expect(vertical).toBe(Math.min(padding, (panelHeight - actionHeight) / 2));
                expect(inline).toBe(Math.min(padding, (panelWidth - rowWidth) / 2));
              } else {
                expect({ actualGap, vertical, inline }).toEqual({
                  actualGap: 0,
                  vertical: 0,
                  inline: 0,
                });
                expect(portHeight).toBeLessThan(actionHeight);
                expect(scrollport.props.scrollEnabled).not.toBe(false);
              }
              cases += 1;
            } finally {
              await view.unmount();
            }
          }
        },
      ),
      {
        seed: 12810,
        numRuns: 256,
        examples: [
          [
            {
              width: 160,
              height: 120,
              gap: 44,
              actionHeight: 62,
              actionWidth: 140,
              verticalPadding: 8,
              inlinePadding: 0,
            },
          ],
        ],
      },
    );
    expect(cases).toBe(512);
  },
  120_000,
);

it.each(['ltr', 'rtl'] as const)(
  'S13 fits the themed first action on the first visible frame before %s action layout',
  async (direction) => {
    jest.useFakeTimers();
    const get = Dimensions.get.bind(Dimensions);
    jest.spyOn(Dimensions, 'get').mockImplementation((target) => ({
      ...get(target),
      width: 320,
      height: 128,
    }));
    measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      (callback) => {
        callback(0, 0, 320, 128);
      },
    );
    await renderOverlay(
      <KiFabMenu open label="Actions">
        <KiFabMenuItem>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      {
        direction,
        tokens: { 'ki-fab-menu-item-height': 62, 'ki-fab-menu-trigger-gap': 24 },
      },
    );
    await presentAndLayoutFabCloser();
    await act(() => {
      jest.runOnlyPendingTimers();
    });

    const close = first(expandedFab());
    expect(close).toBeVisible();
    expect(styles(close.parent ?? close).height).toBe(56);
    const port = first(hosts('RCTScrollView'));
    const { paddingVertical } = styles({ props: { style: port.props.contentContainerStyle } });
    const { minHeight } = styles(screen.getByRole('menuitem', { name: 'Report' }));
    expect(minHeight).toBe(62);
    expect(Number(paddingVertical) + Number(minHeight)).toBeLessThanOrEqual(
      Number(styles(port).maxHeight),
    );
  },
);
