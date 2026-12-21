// @native:ki-wizard
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { KiWizard } from '@kimen/react-native/ki-wizard';
import type { KiWizardItem } from '@kimen/react-native/ki-wizard';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { wizards } from './navigation-workflows-support.js';
import { action } from './overlay-support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S5 shows the initial step while loading and submits both schema answers', async () => {
  const release = holdLazyImports();
  const onKiFinish = jest.fn();
  const steps: readonly KiWizardItem[] = [
    {
      id: 'workspace',
      label: 'Workspace',
      description: 'Choose a name',
      schema: {
        type: 'object',
        properties: { workspace: { type: 'string', title: 'Workspace name' } },
        required: ['workspace'],
      },
    },
    {
      id: 'review',
      label: 'Review',
      schema: {
        type: 'object',
        properties: { review: { type: 'string', title: 'Review note' } },
        required: ['review'],
      },
    },
  ];
  await wizards.renderOverlay(<KiWizard steps={steps} onKiFinish={onKiFinish} />);
  expect(screen.getByRole('header', { name: 'Workspace' })).toBeOnTheScreen();
  expect(screen.getByText('Choose a name')).toBeOnTheScreen();
  expect(screen.getByRole('progressbar').props.accessibilityValue).toMatchObject({
    text: 'Step 1 of 2',
  });
  expect(action('Next')).toBeDisabled();
  await act(release);
  await fireEvent.changeText(await screen.findByLabelText('Workspace name Required'), 'Studio');
  await fireEvent.press(action('Next'));
  await fireEvent.changeText(await screen.findByLabelText('Review note Required'), 'Ready');
  await fireEvent.press(action('Finish'));
  expect(onKiFinish).toHaveBeenCalledTimes(1);
  expect(onKiFinish).toHaveBeenCalledWith({ values: { workspace: 'Studio', review: 'Ready' } });
});
