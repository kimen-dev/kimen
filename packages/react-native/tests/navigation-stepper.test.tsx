// @native:ki-stepper
// @spec:284-react-native-navigation
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiStep } from '@kimen/react-native/ki-step';
import { KiStepper } from '@kimen/react-native/ki-stepper';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-step';
import { tokens as stepper } from '@kimen/react-native/theme/onmars/ki-stepper';
import { renderNavigation } from './navigation-support.js';

it('S2 the native progress value reports the current position and the total', async () => {
  await renderNavigation(
    <KiStepper label="Setup progress" orientation="vertical">
      <KiStep state="done">Account</KiStep>
      <KiStep state="current">Invite</KiStep>
      <KiStep>Review</KiStep>
    </KiStepper>,
    [step, stepper],
  );
  expect(
    screen.getByRole('progressbar', { name: 'Setup progress' }).props.accessibilityValue,
  ).toEqual({ min: 0, now: 2, max: 3, text: 'Step 2 of 3' });
});
