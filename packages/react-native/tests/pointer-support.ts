import { jest } from '@jest/globals';
import type { screen } from '@testing-library/react-native';
import { fireEvent } from '@testing-library/react-native';

export function enablePressabilityPointerHover(): void {
  const flags = jest.requireActual<{
    shouldPressibilityUseW3CPointerEventsForHover: () => boolean;
  }>('react-native/src/private/featureflags/ReactNativeFeatureFlags');
  jest.spyOn(flags, 'shouldPressibilityUseW3CPointerEventsForHover').mockReturnValue(true);
}

export async function dispatchPointer(
  control: ReturnType<typeof screen.getByRole>,
  name: 'pointerEnter' | 'pointerLeave',
  pointerType: 'mouse' | 'pen' | 'touch',
): Promise<void> {
  const target = {};
  const event = { target, currentTarget: target, nativeEvent: { pointerType } };
  // Fabric delivers capture before the target handler for pointer enter and leave.
  await fireEvent(control, `${name}Capture`, event);
  await fireEvent(control, name, event);
}
