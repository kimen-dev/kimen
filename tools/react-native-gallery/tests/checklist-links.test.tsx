// @spec:295-react-native-expo-gallery
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Platform } from 'react-native';
import type * as ReactNative from 'react-native';
import { mockScreenReaderTarget } from '../../../packages/react-native/tests/screen-reader-support';
import { Gallery } from '../src/Gallery';
import { copy } from '../src/copy';
import { layoutOverlay, measureOverlays, scrollTranscript } from './overlay-layout';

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
  const row = screen
    .getAllByRole('checkbox')
    .find(({ props }) => String(props['accessibilityLabel']).startsWith(`${id}.`));
  expect(row).toBeVisible();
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

async function conversationAction(name: string) {
  const example = screen.getByTestId('example:ki-conversation-list');
  await fireEvent.press(screen.getByRole('button', { name: 'Options for Release notes' }));
  await layoutOverlay(example);
  await fireEvent.press(screen.getByRole('menuitem', { name }));
  await layoutOverlay(example);
  return example;
}

it('S4 cancels deletion, then removes exactly the confirmed row and requests surviving focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const survivor = mockScreenReaderTarget('Chart review, current page');
  try {
    measureOverlays();
    await checklist('ki-conversation-list');
    await fireEvent.press(
      screen.getByRole('button', { name: '209-ki-conversation-list S6. Open State 1' }),
    );
    const example = await conversationAction('Delete');
    const card = () => screen.getByRole('button', { name: 'Release notes' });
    const dismissSheet = async (choice: string) => {
      const [confirmation] = example.queryAll(
        (host) => host.type === 'Modal' && host.props['visible'] === true,
      );
      const dismiss = confirmation?.props['onDismiss'] as (() => void) | undefined;
      expect(dismiss).toEqual(expect.any(Function));
      await fireEvent.press(screen.getByRole('button', { name: choice }));
      await layoutOverlay(example);
      if (dismiss) await act(dismiss);
    };
    expect(screen.getByText('Delete this conversation?')).toBeVisible();
    await dismissSheet('Cancel');
    expect(card()).toBeVisible();
    await conversationAction('Delete');
    await dismissSheet('Delete');
    expect(screen.queryByRole('button', { name: 'Release notes' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Chart review, current page' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Weekly report' })).toBeVisible();
    expect(survivor.focus).toHaveBeenLastCalledWith(survivor.nativeTag);
  } finally {
    survivor.restore();
  }
});

it('S4 commits the conversation pin and rename reported by native controls', async () => {
  measureOverlays();
  await checklist('ki-conversation-list');
  await fireEvent.press(
    screen.getByRole('button', { name: '209-ki-conversation-list S6. Open State 1' }),
  );
  await conversationAction('Unpin');
  const example = await conversationAction('Rename');
  const field = screen.getByLabelText('Chat name');
  await fireEvent.changeText(field, 'Release draft');
  await fireEvent(field, 'submitEditing');
  await layoutOverlay(example);
  expect(screen.getByRole('button', { name: 'Release draft' })).toBeVisible();
  expect(screen.queryByText('Pinned')).toBeNull();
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
    screen.getByRole('button', {
      name: '198-ki-notification-center S11. Open Open mounted notifications',
    }),
  );
  for (let cycle = 0; cycle < 2; cycle += 1) {
    await fireEvent.press(screen.getByRole('button', { name: copy.open }));
    await layoutOverlay(screen.getByTestId('example:ki-notification-center'));
    expect(screen.getByText('Ana mentioned you')).toBeVisible();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await layoutOverlay(screen.getByTestId('example:ki-notification-center'));
    expect(screen.queryByText('Ana mentioned you')).toBeNull();
  }
});

it('S4 presents a disabled France between enabled countries for the S22 check', async () => {
  measureOverlays();
  await checklist('ki-select');
  await fireEvent.press(screen.getByRole('button', { name: /^005-ki-select S22\. Open/u }));
  const field = () => screen.getByRole('combobox', { name: 'Country' });
  await fireEvent.press(field());
  const example = screen.getByTestId('example:ki-select');
  await layoutOverlay(example);
  const options = screen.getAllByRole('option');
  expect(options.map(({ props }) => props['accessibilityLabel'])).toEqual([
    'Spain',
    'France',
    'Portugal',
  ]);
  const france = screen.getByRole('option', { name: 'France', disabled: true });
  expect(france.props['focusable']).toBe(false);
  await fireEvent.press(france);
  expect(france).toBeVisible();
  expect(field().props['accessibilityState'].expanded).toBe(true);
  await fireEvent.press(screen.getByRole('option', { name: 'Portugal', disabled: false }));
  await layoutOverlay(example);
  expect(field().props['accessibilityState'].expanded).toBe(false);
  expect(screen.getByText('Portugal')).toBeVisible();
});

it('S4 opens the extra-small button needed for the compact 200% check', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  await checklist('ki-button');
  const row = /^002-ki-button S38\. Set Compact density and system text size to 200%/u;
  expect(screen.getByRole('checkbox', { name: row })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: /^002-ki-button S38\. Open/u }));
  const visibleControl = screen.getByRole('button', { name: 'xs' });
  expect(visibleControl).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  await fireEvent.press(screen.getByRole('radio', { name: 'compact' }));
  expect(visibleControl).toHaveStyle({ minWidth: 44, minHeight: 44 });
  await fireEvent.press(screen.getByRole('checkbox', { name: copy.largeText }));
  expect(screen.getByText('xs')).toHaveStyle({ lineHeight: 32 });
});

it('S4 scrolls the transcript back, then jumps inside its own native viewport', async () => {
  await checklist('ki-conversation');
  await fireEvent.press(screen.getByRole('button', { name: /^115-ki-conversation S17\. Open/u }));
  const example = screen.getByTestId('example:ki-conversation');
  await layoutOverlay(example);
  await scrollTranscript(example, false);
  await fireEvent.press(screen.getByRole('button', { name: 'Jump to latest' }));
  await scrollTranscript(example, true);
  expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
});

it.each([
  ['ki-menu', 'Actions', 'Rename'],
  ['ki-fab-menu', 'Create', 'New message'],
] as const)(
  'S4 reports the authored %s command after it closes the menu',
  async (tag, opener, command) => {
    measureOverlays();
    await checklist(tag);
    await fireEvent.press(screen.getByRole('button', { name: copy.examples }));
    const example = screen.getByTestId(`example:${tag}`);
    const item = () => screen.queryByRole('menuitem', { name: command });
    if (!item()) await fireEvent.press(screen.getByRole('button', { name: opener }));
    await layoutOverlay(example);
    await fireEvent.press(screen.getByRole('menuitem', { name: command }));
    await layoutOverlay(example);
    expect(item()).toBeNull();
    expect(screen.getByText(`Activated ${command}`)).toBeVisible();
  },
);

it('S4 measures the chart at its narrow RTL layout and reads the authored data', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await checklist('ki-chart');
  const links = screen.getAllByRole('button', { name: /^180-ki-chart S9\. Open/u });
  expect(links).toHaveLength(2);
  await fireEvent.press(screen.getByRole('button', { name: '180-ki-chart S9. Open State 9' }));
  const example = screen.getByTestId('example:ki-chart');
  await layoutOverlay(example);

  const [canvas] = example.queryAll(({ props }) => props['vbWidth'] != null);
  expect(canvas?.props['vbWidth']).toBe(260);
  const matrices = example.queryAll(
    ({ type, props }) =>
      type === 'RNSVGGroup' && Array.isArray(props['matrix']) && props['matrix'][1] === 1,
  );
  expect(matrices.length).toBeGreaterThan(0);
  expect(matrices.every(({ props }) => props['matrix'][2] === 1)).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  expect(screen.getByRole('button', { name: 'Thu, Platform 2,104' })).toBeVisible();
});
