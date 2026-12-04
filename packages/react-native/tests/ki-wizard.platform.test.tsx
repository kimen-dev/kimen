// @native:ki-wizard
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { KiWizard } from '@kimen/react-native/ki-wizard';
import { KiWizardStep } from '@kimen/react-native/ki-wizard-step';
import { wizards } from './navigation-workflows-support.js';
import { action, queuedSpeech } from './overlay-support.js';

it('S3 announces the newly current wizard step in words', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const spoken = queuedSpeech();
  await wizards.renderOverlay(
    <KiWizard>
      <KiWizardStep stepId="workspace" label="Workspace" />
      <KiWizardStep stepId="review" label="Review" />
    </KiWizard>,
  );
  expect(spoken).not.toHaveBeenCalled();
  await fireEvent.press(action('Next'));
  expect(spoken).toHaveBeenCalledWith('Review, Current, Step 2 of 2', { queue: true });
});
