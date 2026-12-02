// @native:ki-accordion
// @spec:085-ki-details
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiAccordion } from '@kimen/react-native/ki-accordion';
import { KiDetails } from '@kimen/react-native/ki-details';
import { tokens as accordion } from '@kimen/react-native/theme/onmars/ki-accordion';
import { tokens as details } from '@kimen/react-native/theme/onmars/ki-details';
import { renderNavigation } from './navigation-support.js';
import { hosts, styles } from './support.js';

const groups = [accordion, details];

it('S4 switching an exclusive accordion reports both changed members and settles initial open conflicts', async () => {
  const permissions = jest.fn();
  const exports = jest.fn();
  await renderNavigation(
    <KiAccordion exclusive>
      <KiDetails summary="Permissions" open onKiToggle={permissions}>
        <Text>Read only</Text>
      </KiDetails>
      <KiDetails summary="Exports" open onKiToggle={exports}>
        <Text>CSV available</Text>
      </KiDetails>
    </KiAccordion>,
    groups,
  );
  expect(screen.getByText('Read only')).toBeOnTheScreen();
  expect(screen.queryByText('CSV available')).toBeNull();
  expect(exports).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Exports' }));
  expect(screen.queryByText('Read only')).toBeNull();
  expect(screen.getByText('CSV available')).toBeOnTheScreen();
  expect(permissions.mock.calls).toEqual([[{ open: false }]]);
  expect(exports.mock.calls).toEqual([[{ open: true }]]);
});

it('S5 S18 S21 independent panels keep their answers and share summary sizing and answer inset', async () => {
  await renderNavigation(
    <>
      <KiAccordion>
        <KiDetails summary="Permissions" open>
          <Text>Read only</Text>
        </KiDetails>
        <KiDetails summarySlot={<Text accessibilityRole="header">Exports</Text>}>
          <Text>CSV available</Text>
        </KiDetails>
      </KiAccordion>
      <KiAccordion exclusive>
        <KiDetails summary="Other" open>
          <Text>Another answer</Text>
        </KiDetails>
      </KiAccordion>
    </>,
    groups,
    { tokens: { 'ki-details-body-padding-block-start': 27 } },
  );
  const exports = screen.getByRole('button', { name: 'Exports' });
  await fireEvent.press(exports);
  expect(screen.getByText('Read only')).toBeOnTheScreen();
  expect(screen.getByText('CSV available')).toBeOnTheScreen();
  expect(screen.getByText('Another answer')).toBeOnTheScreen();
  expect(styles(exports).minHeight).toBe(
    styles(screen.getByRole('button', { name: 'Permissions' })).minHeight,
  );
  expect(hosts('View').filter((node) => styles(node).paddingBlockStart === 27)).toHaveLength(3);
  await fireEvent.press(exports);
  expect(screen.queryByText('CSV available')).toBeNull();
});
