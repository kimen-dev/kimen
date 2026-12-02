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

it('verification 3 reordering and renaming while enabling exclusivity keeps the first rendered panel', async () => {
  const a = (
    <KiDetails key="a" summary="A" open>
      <Text>First answer</Text>
    </KiDetails>
  );
  const b = (name: string) => (
    <KiDetails key="b" summary="B" name={name} open>
      <Text>Second answer</Text>
    </KiDetails>
  );
  const view = await renderNavigation(
    <KiAccordion>{[a, b('previous')]}</KiAccordion>,
    navigationGroups,
  );
  await view.rerender(
    navigationThemed(<KiAccordion exclusive>{[b('new'), a]}</KiAccordion>, navigationGroups),
  );
  expect(screen.getByText('Second answer')).toBeOnTheScreen();
  expect(screen.queryByText('First answer')).toBeNull();
});

it('verification 3 an open panel inserted first wins when exclusivity is enabled', async () => {
  const a = (
    <KiDetails key="a" summary="A" open>
      <Text>First answer</Text>
    </KiDetails>
  );
  const b = (
    <KiDetails key="b" summary="B" open>
      <Text>Second answer</Text>
    </KiDetails>
  );
  const view = await renderNavigation(<KiAccordion>{[a]}</KiAccordion>, navigationGroups);
  await view.rerender(
    navigationThemed(<KiAccordion exclusive>{[b, a]}</KiAccordion>, navigationGroups),
  );
  expect(screen.getByText('Second answer')).toBeOnTheScreen();
  expect(screen.queryByText('First answer')).toBeNull();
});

it('verification 3 an authored open change in the same commit also reconciles in rendered order', async () => {
  const a = (
    <KiDetails key="a" summary="A" open>
      <Text>First answer</Text>
    </KiDetails>
  );
  const b = (open: boolean) => (
    <KiDetails key="b" summary="B" open={open}>
      <Text>Second answer</Text>
    </KiDetails>
  );
  const view = await renderNavigation(<KiAccordion>{[a, b(false)]}</KiAccordion>, navigationGroups);
  await view.rerender(
    navigationThemed(<KiAccordion exclusive>{[a, b(true)]}</KiAccordion>, navigationGroups),
  );
  expect(screen.getByText('First answer')).toBeOnTheScreen();
  expect(screen.queryByText('Second answer')).toBeNull();
});
