// @native:ki-search-suggestion
// @spec:099-ki-search

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { tokens } from '@kimen/react-native/theme/onmars/ki-search';
import { renderThemed, styles } from './support.js';

function Caption({ children }: { children: string }) {
  return <Text>{children}</Text>;
}

it.each([View, Caption])(
  'S2 S11 names authored recent suggestions independently of their action value (%p)',
  async (Wrapper) => {
    const search = jest.fn();
    const remove = jest.fn();
    await renderThemed(
      <KiSearch mode="docked" open onKiSearch={search} onKiRemoveRecent={remove}>
        <KiSearchSuggestion value="city-001" recent>
          {Wrapper === View ? (
            <View>
              <Text>Paris</Text>
            </View>
          ) : (
            <Caption>Paris</Caption>
          )}
        </KiSearchSuggestion>
      </KiSearch>,
      { groups: [tokens] },
    );
    await fireEvent.press(screen.getByRole('option', { name: 'Paris' }));
    expect(search.mock.calls).toEqual([[{ value: 'city-001' }]]);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Paris' }));
    expect(remove.mock.calls).toEqual([[{ value: 'city-001' }]]);
  },
);

it('S2 S11 names search and removal actions when their captions are hidden', async () => {
  const search = jest.fn();
  const remove = jest.fn();
  await renderThemed(
    <KiSearch mode="docked" open onKiSearch={search} onKiRemoveRecent={remove}>
      <KiSearchSuggestion recent>
        <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          Paris
        </Text>
      </KiSearchSuggestion>
      <KiSearchSuggestion recent>
        <Text accessibilityElementsHidden>Rome</Text>
      </KiSearchSuggestion>
      <KiSearchSuggestion recent value="">
        <Text accessibilityElementsHidden>Berlin</Text>
      </KiSearchSuggestion>
    </KiSearch>,
    { groups: [tokens] },
  );
  expect(screen.getByRole('button', { name: 'Remove Paris' })).toBeOnTheScreen();
  expect(screen.queryByText('Berlin')).toBeNull();
  const paris = screen.getByRole('option', { name: 'Paris' });
  expect(paris.props.accessibilityLabel).toBe('Paris');
  await fireEvent.press(paris);
  expect(search.mock.calls).toEqual([[{ value: 'Paris' }]]);
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Rome' }));
  expect(remove.mock.calls).toEqual([[{ value: 'Rome' }]]);
  expect(screen.queryByRole('button', { name: 'Remove Rome' })).toBeNull();
});

it('S5 S11 S21 highlights a label and exposes a separate touch-sized recent removal', async () => {
  const remove = jest.fn();
  await renderThemed(
    <KiSearch mode="docked" open value="par" onKiRemoveRecent={remove}>
      <KiSearchSuggestion value="paris" description="France">
        Paris
      </KiSearchSuggestion>
      <KiSearchSuggestion value="paris" recent>
        Paris
      </KiSearchSuggestion>
    </KiSearch>,
    { groups: [tokens] },
  );
  expect(styles(screen.getByText('Par'))).toMatchObject({ fontWeight: 800 });
  expect(styles(screen.getByText('Par')).color).toBeUndefined();
  expect(screen.getAllByRole('option', { name: 'Paris' })).toHaveLength(2);
  const action = screen.getByRole('button', { name: 'Remove Paris' });
  expect(styles(action)).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(action, 'accessibilityTap');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith({ value: 'paris' });
  expect(screen.getAllByRole('option', { name: 'Paris' })).toHaveLength(1);
});
