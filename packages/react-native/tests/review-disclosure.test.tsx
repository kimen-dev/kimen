import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { KiAccordion } from '@kimen/react-native/ki-accordion';
import { KiDetails } from '@kimen/react-native/ki-details';
import { KiStep } from '@kimen/react-native/ki-step';
import { KiStepper } from '@kimen/react-native/ki-stepper';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { android, navigationGroups } from './review-support.js';
import { first, hosts, state, styles } from './support.js';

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

function exportsSummary() {
  return first(
    hosts('View').filter(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.queryAll((child) => child.children.includes('Exports')).length > 0,
    ),
  );
}

function expectPassiveSummary(target: ReturnType<typeof exportsSummary>) {
  expect(state(target).disabled).toBe(true);
  expect(state(target).expanded).toBeUndefined();
  expect(target.props.accessibilityActions).toBeUndefined();
  expect(target.props.onAccessibilityAction).toBeUndefined();
}

it('verification 2 an initially disabled Android summary has no expanded tag or actions', async () => {
  android();
  await renderNavigation(
    <KiDetails summary="Exports" disabled>
      <Text>CSV</Text>
    </KiDetails>,
    navigationGroups,
  );
  expectPassiveSummary(exportsSummary());
  expect(screen.queryByText('CSV')).toBeNull();
});

it('verification 2 disabling a mounted Android summary drops its actionable native surface', async () => {
  android();
  const notify = jest.fn();
  const details = (disabled: boolean) => (
    <KiDetails summary="Exports" open disabled={disabled} onKiToggle={notify}>
      <Text>CSV</Text>
    </KiDetails>
  );
  const view = await renderNavigation(details(false), navigationGroups);
  const active = exportsSummary();
  expect(state(active).expanded).toBe(true);
  expect(active.props.accessibilityActions).toEqual([{ name: 'collapse' }]);
  await view.rerender(navigationThemed(details(true), navigationGroups));
  const passive = exportsSummary();
  expectPassiveSummary(passive);
  expect(passive).not.toBe(active);
  expect(screen.getByText('CSV')).toBeOnTheScreen();
  expect(notify).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(details(false), navigationGroups));
  await fireEvent(exportsSummary(), 'accessibilityAction', action('collapse'));
  expect(screen.queryByText('CSV')).toBeNull();
  expect(notify.mock.calls).toEqual([[{ open: false }]]);
});
