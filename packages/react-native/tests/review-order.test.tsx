import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiAccordion } from '@kimen/react-native/ki-accordion';
import { KiDetails } from '@kimen/react-native/ki-details';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { navigationGroups } from './review-support.js';

it('R10 enabling exclusivity after reordering keeps the first rendered open panel', async () => {
  const notifyA = jest.fn();
  const a = (
    <KiDetails key="a" summary="A" open onKiToggle={notifyA}>
      <Text>First answer</Text>
    </KiDetails>
  );
  const b = (
    <KiDetails key="b" summary="B" open>
      <Text>Second answer</Text>
    </KiDetails>
  );
  const view = await renderNavigation(<KiAccordion>{[a, b]}</KiAccordion>, navigationGroups);
  await view.rerender(navigationThemed(<KiAccordion>{[b, a]}</KiAccordion>, navigationGroups));
  expect(screen.getByText('First answer')).toBeOnTheScreen();
  await view.rerender(
    navigationThemed(<KiAccordion exclusive>{[b, a]}</KiAccordion>, navigationGroups),
  );
  expect(screen.getByText('Second answer')).toBeOnTheScreen();
  expect(screen.queryByText('First answer')).toBeNull();
  expect(notifyA.mock.calls).toEqual([[{ open: false }]]);
});
