// @native:ki-segmented-control
// @spec:082-ki-segmented-control

import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiSegment } from '@kimen/react-native/ki-segment';
import { KiSegmentedControl } from '@kimen/react-native/ki-segmented-control';
import { tokens } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { first, renderThemed, state, styles, themed } from './support.js';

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

it('S8 preserves a distinct selected edge when increased contrast is enabled', async () => {
  await renderThemed(
    <KiSegmentedControl label="Range" value="week">
      <KiSegment value="day">Day</KiSegment>
      <KiSegment value="week">Week</KiSegment>
    </KiSegmentedControl>,
    { groups, theme: increasedTheme },
  );
  const week = screen.getByRole('radio', { name: 'Week' });
  const day = screen.getByRole('radio', { name: 'Day' });
  const track = first(groups).select({ increasedContrast: true })['ki-segmented-track-bg'];
  expect(Number(styles(week).borderWidth)).toBeGreaterThan(0);
  expect(
    formContrast(String(styles(week).borderColor), String(track), '#ffffff'),
  ).toBeGreaterThanOrEqual(3);
  expect(styles(day).borderColor).toBeUndefined();
});
