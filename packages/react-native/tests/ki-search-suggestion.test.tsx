// @native:ki-search-suggestion
// @spec:099-ki-search

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { tokens } from '@kimen/react-native/theme/onmars/ki-search';
import { renderThemed, styles } from './support.js';

it('S2 S11 names wrapped recent suggestions independently of their action value', async () => {
  const search = jest.fn();
  const remove = jest.fn();
  await renderThemed(
    <KiSearch mode="docked" open onKiSearch={search} onKiRemoveRecent={remove}>
      <KiSearchSuggestion value="city-001" recent>
        <View>
          <Text>Paris</Text>
        </View>
      </KiSearchSuggestion>
    </KiSearch>,
    { groups: [tokens] },
  );
  await fireEvent.press(screen.getByRole('option', { name: 'Paris' }));
  expect(search.mock.calls).toEqual([[{ value: 'city-001' }]]);
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Paris' }));
  expect(remove.mock.calls).toEqual([[{ value: 'city-001' }]]);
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
  expect(screen.getByText('Par')).toBeTruthy();
  expect(screen.getAllByRole('option', { name: 'Paris' })).toHaveLength(2);
  const action = screen.getByRole('button', { name: 'Remove Paris' });
  expect(styles(action)).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(action, 'accessibilityTap');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith({ value: 'paris' });
  expect(screen.getAllByRole('option', { name: 'Paris' })).toHaveLength(1);
});
