// @spec:285-react-native-navigation-composites
import { KiBreadcrumb } from '@kimen/react-native/ki-breadcrumb';
import { KiBreadcrumbItem } from '@kimen/react-native/ki-breadcrumb-item';

import { tokens as trail } from '@kimen/react-native/theme/onmars/ki-breadcrumb';

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { renderNavigation } from './navigation-support.js';
import { action, modal, modalContainer } from './overlay-support.js';
import { state } from './support.js';

it('S1 dismisses on accessibility escape and requests screen-reader focus on the opener', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
      props.accessibilityLabel === 'Show 2 more levels' ? 101 : 102,
    );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  await renderNavigation(
    <KiBreadcrumb maxItems={4}>
      {['A', 'B', 'C', 'D', 'E'].map((level) => (
        <KiBreadcrumbItem key={level} href={`/${level}`}>
          {level}
        </KiBreadcrumbItem>
      ))}
    </KiBreadcrumb>,
    [trail],
  );
  await fireEvent.press(action('Show 2 more levels'));
  await fireEvent(modal(), 'show');
  expect(focus).toHaveBeenCalledTimes(1);
  expect(focus).toHaveBeenLastCalledWith(102);
  const dismiss = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await act(() => {
    dismiss();
  });
  expect(focus).toHaveBeenCalledTimes(2);
  expect(focus).toHaveBeenLastCalledWith(101);
  expect(state(action('Show 2 more levels')).expanded).toBe(false);
});

it('S2 S12 exposes a destinationless overflow level as unavailable', async () => {
  await renderNavigation(
    <KiBreadcrumb maxItems={4}>
      <KiBreadcrumbItem href="/workspace">Workspace</KiBreadcrumbItem>
      <KiBreadcrumbItem>Unavailable project</KiBreadcrumbItem>
      <KiBreadcrumbItem href="/packages">Packages</KiBreadcrumbItem>
      <KiBreadcrumbItem href="/releases">Releases</KiBreadcrumbItem>
      <KiBreadcrumbItem>Current</KiBreadcrumbItem>
    </KiBreadcrumb>,
    [trail],
  );
  await fireEvent.press(action('Show 2 more levels'));
  const unavailable = screen.getByRole('text', { name: 'Unavailable project' });
  expect(state(unavailable).disabled).toBe(true);
  expect(unavailable.props.onPress).toBeUndefined();
});
