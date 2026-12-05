// @spec:295-react-native-expo-gallery
import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type * as ReactNative from 'react-native';
import { Gallery } from '../src/Gallery';
import { copy } from '../src/copy';
import { layoutOverlay, measureOverlays } from './overlay-layout';

jest.mock('expo', () => ({ requireNativeModule: jest.fn() }));

jest.mock('react-native', () => {
  const native = jest.requireActual<typeof ReactNative>('react-native');
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(native),
      SafeAreaView: { value: native.View },
    },
  );
});

async function checklist(tag: string) {
  await render(<Gallery />);
  await fireEvent.changeText(screen.getByLabelText(copy.search), tag);
  await fireEvent.press(screen.getByRole('button', { name: tag }));
  await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
}

it.each(['S5', 'S7'])('S4 links code-block %s to the visible captioned code', async (scenario) => {
  const id = `127-ki-code-block ${scenario}`;
  await checklist('ki-code-block');
  expect(screen.getByRole('checkbox', { name: new RegExp(`^${id}\\.`, 'u') })).toBeVisible();
  await fireEvent.press(
    screen.getByRole('button', { name: `${id}. Open Caption and code traversal` }),
  );
  expect(screen.getByText('const size = load(3);')).toBeVisible();
  expect(screen.getByLabelText('TypeScript · main.ts')).toBeOnTheScreen();
});

it.each(['S6', 'S7', 'S8'])(
  'S4 links dialog %s to an operable modal and its opener',
  async (scenario) => {
    const id = `012-ki-dialog ${scenario}`;
    measureOverlays();
    await checklist('ki-dialog');
    await fireEvent.press(
      screen.getByRole('button', { name: `${id}. Open Modal entry, traversal and return` }),
    );
    await fireEvent.press(screen.getByRole('button', { name: copy.open }));
    const example = screen.getByTestId('example:ki-dialog');
    await layoutOverlay(example);
    expect(screen.getByText('Confirm changes')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    await layoutOverlay(example);
    expect(screen.getByRole('button', { name: copy.open })).toBeVisible();
  },
);

it('S4 provides the authored conversation rows for the deletion and focus check', async () => {
  measureOverlays();
  await checklist('ki-conversation-list');
  await fireEvent.press(
    screen.getByRole('button', { name: '209-ki-conversation-list S6. Open State 1' }),
  );
  const example = screen.getByTestId('example:ki-conversation-list');
  await fireEvent.press(screen.getByRole('button', { name: 'Options for Release notes' }));
  await layoutOverlay(example);
  await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }));
  await layoutOverlay(example);
  expect(screen.getByText('Delete this conversation?')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeVisible();
});

it('S4 provides a following Save control for the non-dismissible alert check', async () => {
  await checklist('ki-alert');
  await fireEvent.press(
    screen.getByRole('button', { name: '011-ki-alert S8. Open Alert before Save' }),
  );
  expect(screen.getByText('Info heading')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Save' })).toBeVisible();
});

it('S4 links the chip selection outcome to the selected Design filter', async () => {
  await checklist('ki-chip');
  await fireEvent.press(screen.getByRole('button', { name: '075-ki-chip S1. Open Design filter' }));
  const chip = screen.getByRole('togglebutton', { name: 'Design' });
  expect(chip.props['accessibilityState'].checked).toBe(true);
  await fireEvent.press(chip);
  expect(chip.props['accessibilityState'].checked).toBe(false);
});

it('S4 commits the requested sort in the titled native table', async () => {
  await checklist('ki-table');
  await fireEvent.press(screen.getByRole('button', { name: '097-ki-table S12. Open State 1' }));
  const name = () => screen.getByRole('columnheader', { name: 'Name' });
  expect(name().props['accessibilityValue']).toMatchObject({ text: 'Ascending' });
  await fireEvent.press(name());
  expect(name().props['accessibilityValue']).toMatchObject({ text: 'Descending' });
  expect(screen.getAllByText(/^(Billing|Search)$/u).map((cell) => cell.props['children'])).toEqual([
    'Search',
    'Billing',
  ]);
});

it('S4 reopens mounted notifications after each native dismissal', async () => {
  measureOverlays();
  await checklist('ki-notification-center');
  await fireEvent.press(
    screen.getByRole('button', { name: '198-ki-notification-center S11. Open Open mounted notifications' }),
  );
  for (let cycle = 0; cycle < 2; cycle += 1) {
    await fireEvent.press(screen.getByRole('button', { name: copy.open }));
    await layoutOverlay(screen.getByTestId('example:ki-notification-center'));
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
    await fireEvent.press(screen.getByRole('button', { name: 'Close notifications' }));
    await layoutOverlay(screen.getByTestId('example:ki-notification-center'));
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull();
  }
});
