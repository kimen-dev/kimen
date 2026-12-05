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
