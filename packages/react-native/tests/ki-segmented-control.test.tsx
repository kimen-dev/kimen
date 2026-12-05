// @native:ki-segmented-control
// @spec:082-ki-segmented-control

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import '@kimen/react-native/icons/layout-dashboard';
import { KiIcon } from '@kimen/react-native/ki-icon';
import { KiSegment } from '@kimen/react-native/ki-segment';
import { KiSegmentedControl } from '@kimen/react-native/ki-segmented-control';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { paint, renderThemed, state, styles, themed } from './support.js';

const groups = [tokens];

it('S1 S2 S3 S4 S6 S10 chooses on activation and traverses enabled choices without selecting', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiSegmentedControl label="View" onKiChange={change}>
      <KiSegment value="off" disabled>
        Offline
      </KiSegment>
      <KiSegment value="list">List</KiSegment>
      <KiSegment value="grid">Grid</KiSegment>
    </KiSegmentedControl>,
    { groups },
  );
  expect(screen.getAllByRole('radio').map((item) => state(item).checked)).toEqual([
    false,
    true,
    false,
  ]);
  const grid = screen.getByRole('radio', { name: 'Grid' });
  expect(grid.props.focusable).toBe(true);
  await fireEvent(grid, 'focus');
  expect(state(screen.getByRole('radio', { name: 'List' })).checked).toBe(true);
  expect(change).not.toHaveBeenCalled();
  await fireEvent(grid, 'accessibilityTap');
  expect(state(screen.getByRole('radio', { name: 'Grid' })).checked).toBe(true);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ value: 'grid' });
});

it('S7 S8 S9 S12 S13 S14 styles one eligible selection and reconciles host changes silently', async () => {
  const change = jest.fn();
  const component = (value: string, disabled: boolean) => (
    <KiSegmentedControl fullWidth label="View" value={value} onKiChange={change}>
      <KiSegment value="list">List</KiSegment>
      <KiSegment value="grid" disabled={disabled}>
        Grid
      </KiSegment>
    </KiSegmentedControl>
  );
  const view = await renderThemed(component('list', false), { groups });
  expect(styles(screen.getByRole('radio', { name: 'List' })).flexGrow).toBe(1);
  expect(styles(screen.getByRole('radio', { name: 'Grid' })).flexGrow).toBe(1);
  await view.rerender(themed(component('grid', false), { groups }));
  expect(state(screen.getByRole('radio', { name: 'Grid' })).checked).toBe(true);
  expect(styles(screen.getByRole('radio', { name: 'Grid' })).borderColor).toBeDefined();
  await view.rerender(themed(component('grid', true), { groups }));
  expect(state(screen.getByRole('radio', { name: 'List' })).checked).toBe(true);
  expect(change).not.toHaveBeenCalled();
});

it('S13 uses the selected segment’s on-colour for its visible glyph', async () => {
  const scheme = 'dark';
  const theme = tokens.select({ scheme });
  await renderThemed(
    <KiSegmentedControl label="View" value="board">
      <KiSegment value="board" start={<KiIcon name="layout-dashboard" />}>
        Board
      </KiSegment>
    </KiSegmentedControl>,
    { groups: [tokens, icon], scheme },
  );
  const board = screen.getByRole('radio', { name: 'Board' });
  expect(styles(board).backgroundColor).toBe(theme['ki-segmented-selected-bg']);
  const strokes = board.queryAll((host) => host.type.startsWith('RNSVGGroup'));
  expect(strokes.map((host) => paint(host.props.stroke))).toContain(
    paint(theme['ki-segmented-selected-fg']),
  );
});
