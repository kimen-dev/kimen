import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiButtonGroup } from '@kimen/react-native/ki-button-group';
import { KiDetails } from '@kimen/react-native/ki-details';
import { KiStep } from '@kimen/react-native/ki-step';
import { KiStepper } from '@kimen/react-native/ki-stepper';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { renderNavigation } from './navigation-support.js';
import { android, navigationGroups } from './review-support.js';
import { first, hosts, state } from './support.js';

function named(name: string) {
  return first(hosts('View').filter(({ props }) => props.accessibilityLabel === name));
}

it('R5 Android passive steps and disabled native controls separate screen-reader and hardware focus', async () => {
  android();
  await renderNavigation(
    <>
      <KiStepper label="Setup" orientation="vertical">
        <KiStep state="current">Invite</KiStep>
      </KiStepper>
      <KiTabs>
        <KiTab disabled>Billing</KiTab>
      </KiTabs>
      <KiDetails disabled summary="Unavailable disclosure" />
      <KiButtonGroup label="Files">
        <KiButton disabled>Delete</KiButton>
      </KiButtonGroup>
    </>,
    navigationGroups,
  );
  const passive = {
    accessible: false,
    focusable: false,
    screenReaderFocusable: true,
    importantForAccessibility: 'yes',
  };
  expect(named('Invite, Current').props).toMatchObject(passive);
  expect(named('Billing').props).toMatchObject(passive);
  for (const label of ['Unavailable disclosure', 'Delete']) {
    const button = first(
      hosts('View').filter(
        (node) =>
          node.props.accessibilityRole === 'button' &&
          node.queryAll((child) => child.children.includes(label)).length > 0,
      ),
    );
    expect(button.props).toMatchObject(passive);
  }
});

const containers = (
  <>
    <KiTabs>
      <KiTab value="inbox">Inbox</KiTab>
      <KiTabPanel value="inbox">
        <Pressable accessibilityRole="button">
          <Text>Archive</Text>
        </Pressable>
      </KiTabPanel>
    </KiTabs>
    <KiButtonGroup label="Files">
      <KiButton>Save</KiButton>
    </KiButtonGroup>
  </>
);

it('R6 iOS names panels and groups independently of their interactive descendants', async () => {
  await renderNavigation(containers, navigationGroups);
  expect(named('Inbox').props).toBeDefined();
  const panel = first(hosts('View').filter(({ props }) => props.role === 'tabpanel'));
  expect(panel.props).toMatchObject({
    accessibilityLabel: 'Inbox',
    accessible: true,
    focusable: false,
  });
  expect(panel.queryAll((node) => node.props.accessibilityRole === 'button')).toHaveLength(0);
  expect(named('Files').props).toMatchObject({ accessible: true, focusable: false });
  expect(screen.getByRole('button', { name: 'Archive' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();
});

it('R6 Android gives unsupported roles a named native alternative with reachable descendants', async () => {
  android();
  await renderNavigation(containers, navigationGroups);
  const panel = first(
    hosts('View').filter(
      ({ props }) => props.accessibilityLabel === 'Inbox' && props.accessibilityRole !== 'tab',
    ),
  );
  expect(panel.props).toMatchObject({
    accessible: false,
    screenReaderFocusable: true,
    focusable: false,
  });
  expect(panel.props.role).toBeUndefined();
  expect(named('Files').props.role).toBeUndefined();
  expect(screen.getByRole('button', { name: 'Archive' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();
});

it('verification 4 a current authored link keeps other state while overriding aria-selected', async () => {
  await renderNavigation(
    <KiStepper orientation="vertical" label="Setup">
      <KiStep state="current">
        <Pressable
          accessibilityRole="link"
          aria-selected={false}
          accessibilityState={{ selected: false, busy: true }}
        >
          <Text>Account</Text>
        </Pressable>
      </KiStep>
    </KiStepper>,
    navigationGroups,
  );
  expect(state(screen.getByRole('link', { name: 'Account' }))).toMatchObject({
    selected: true,
    busy: true,
  });
});
