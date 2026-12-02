import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { KiAccordion } from '@kimen/react-native/ki-accordion';
import { KiDetails } from '@kimen/react-native/ki-details';
import { KiStep } from '@kimen/react-native/ki-step';
import { KiStepper } from '@kimen/react-native/ki-stepper';
import { renderNavigation } from './navigation-support.js';
import { android, navigationGroups } from './review-support.js';
import { state, styles } from './support.js';

const action = (actionName: string) => ({ nativeEvent: { actionName } });

it('R2 Android disclosure actions update the exclusive group and guard duplicate actions', async () => {
  android();
  const notify = jest.fn();
  await renderNavigation(
    <KiAccordion exclusive>
      <KiDetails summary="Permissions" open>
        <Text>Access</Text>
      </KiDetails>
      <KiDetails summary="Exports" onKiToggle={notify}>
        <Text>CSV</Text>
      </KiDetails>
    </KiAccordion>,
    navigationGroups,
  );
  const target = screen.getByRole('button', { name: 'Exports' });
  expect(target.props.accessibilityActions).toEqual([{ name: 'expand' }]);
  await fireEvent(target, 'accessibilityAction', action('expand'));
  expect(screen.queryByText('Access')).toBeNull();
  expect(screen.getByText('CSV')).toBeOnTheScreen();
  expect(target.props.accessibilityActions).toEqual([{ name: 'collapse' }]);
  await fireEvent(target, 'accessibilityAction', action('expand'));
  await fireEvent(target, 'accessibilityAction', action('collapse'));
  expect(notify.mock.calls).toEqual([[{ open: true }], [{ open: false }]]);
  expect(screen.queryByText('CSV')).toBeNull();
});

it('R2 Android compact stepper expand and collapse actions reveal and hide its links', async () => {
  android();
  await renderNavigation(
    <KiStepper label="Setup">
      <KiStep state="done" href="/account">
        Account
      </KiStep>
    </KiStepper>,
    navigationGroups,
  );
  const target = screen.getByRole('button');
  expect(target.props.accessibilityActions).toEqual([{ name: 'expand' }]);
  await fireEvent(target, 'accessibilityAction', action('expand'));
  expect(screen.getByRole('link')).toBeOnTheScreen();
  await fireEvent(target, 'accessibilityAction', action('expand'));
  expect(state(target).expanded).toBe(true);
  await fireEvent(target, 'accessibilityAction', action('collapse'));
  expect(screen.queryByRole('link')).toBeNull();
});

it('R11 the tappable disclosure itself has a width floor inside a narrow parent', async () => {
  await renderNavigation(
    <View style={{ width: 40 }}>
      <KiDetails summary="Exports" />
    </View>,
    navigationGroups,
  );
  expect(styles(screen.getByRole('button', { name: 'Exports' }))).toMatchObject({
    minWidth: 44,
    minHeight: 44,
  });
});
