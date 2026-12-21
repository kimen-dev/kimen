// @native:ki-wizard
// @native:ki-wizard-step
// @spec:218-ki-wizard
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { AccessibilityInfo, Text, TextInput, View } from 'react-native';
import { useKiFormField } from '@kimen/react-native/ki-form';
import type { KiNativeFormFile, KiNativeFormField } from '@kimen/react-native/ki-form';
import { KiWizard } from '@kimen/react-native/ki-wizard';
import { KiWizardStep } from '@kimen/react-native/ki-wizard-step';
import type { KiWizardStepProps } from '@kimen/react-native/ki-wizard-step';
import { wizards } from './navigation-workflows-support.js';
import { action, material, mockScreenReaderTarget, styles } from './overlay-support.js';

const { renderOverlay, overlayTheme } = wizards;

it('S1 S2 S3 advances, focuses Review after it is visible, and returns to a mounted Workspace', async () => {
  const hardware = jest.spyOn(
    (View as unknown as { prototype: { focus: () => void } }).prototype,
    'focus',
  );
  const target = mockScreenReaderTarget('Review');
  const onKiStepChange = jest.fn();
  try {
    await renderOverlay(
      <KiWizard onKiStepChange={onKiStepChange}>
        <KiWizardStep stepId="workspace" label="Workspace">
          <Text>Studio</Text>
        </KiWizardStep>
        <KiWizardStep stepId="review" label="Review">
          <Text>Ready</Text>
        </KiWizardStep>
      </KiWizard>,
    );
    expect(target.focus).not.toHaveBeenCalled();
    await fireEvent(action('Next'), 'accessibilityTap');
    expect(screen.getByRole('header', { name: 'Review' })).toBeOnTheScreen();
    expect(await screen.findByRole('listitem', { name: 'Workspace, Completed' })).toBeOnTheScreen();
    expect(screen.getByRole('listitem', { name: 'Review, Current' })).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Setup' })).toHaveAccessibilityValue({
      min: 0,
      max: 2,
      now: 2,
      text: 'Step 2 of 2',
    });
    expect(target.focus).toHaveBeenCalledWith(target.nativeTag);
    expect(hardware).not.toHaveBeenCalled();
    expect(onKiStepChange).toHaveBeenNthCalledWith(1, { current: 'review' });

    await fireEvent.press(action('Back'));
    expect(screen.getByText('Studio')).toBeOnTheScreen();
    expect(screen.queryByText('Ready')).toBeNull();
    expect(screen.getByRole('listitem', { name: 'Workspace, Current' })).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Setup' })).toHaveAccessibilityValue({
      min: 0,
      max: 2,
      now: 1,
      text: 'Step 1 of 2',
    });
    expect(onKiStepChange).toHaveBeenNthCalledWith(2, { current: 'workspace' });
    expect(onKiStepChange).toHaveBeenCalledTimes(2);
  } finally {
    target.restore();
  }
});

it('S4 blocks progress and focuses the invalid required field', async () => {
  const hardware = jest
    .spyOn((TextInput as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue((node: { props: { accessibilityLabel?: string } }) =>
      node.props.accessibilityLabel === 'Workspace name Required' ? 705 : undefined,
    );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  await renderOverlay(
    <KiWizard>
      <KiWizardStep
        stepId="workspace"
        label="Workspace"
        schema={{
          type: 'object',
          properties: { workspace: { type: 'string', title: 'Workspace name' } },
          required: ['workspace'],
        }}
      />
      <KiWizardStep stepId="review" label="Review">
        <Text>Ready</Text>
      </KiWizardStep>
    </KiWizard>,
  );
  await screen.findByLabelText('Workspace name Required');
  await fireEvent.press(action('Next'));
  expect(screen.queryByText('Ready')).toBeNull();
  expect(screen.getByRole('header', { name: 'Workspace' })).toBeOnTheScreen();
  expect(screen.getByText('Check the following fields')).toBeOnTheScreen();
  expect(focus).toHaveBeenCalledWith(705);
  expect(hardware).toHaveBeenCalledTimes(1);
});

it('S1 S6 loads schema-authored steps and submits the answers from both steps', async () => {
  const onKiFinish = jest.fn();
  await renderOverlay(
    <KiWizard
      onKiFinish={onKiFinish}
      steps={[
        {
          id: 'workspace',
          label: 'Workspace',
          schema: {
            type: 'object',
            properties: { workspace: { type: 'string', title: 'Workspace name' } },
            required: ['workspace'],
          },
        },
        { id: 'review', label: 'Review' },
      ]}
    />,
  );
  const workspace = await screen.findByLabelText('Workspace name Required');
  await fireEvent.changeText(workspace, 'Studio');
  await fireEvent.press(action('Next'));
  expect(screen.getByRole('header', { name: 'Review' })).toBeOnTheScreen();
  await fireEvent.press(action('Finish'));
  expect(onKiFinish).toHaveBeenCalledTimes(1);
  expect(onKiFinish).toHaveBeenCalledWith({ values: { workspace: 'Studio' } });
});

it('S5 respects the native footer boundary token and allows the status text to scale', async () => {
  await renderOverlay(
    <KiWizard statusLabel="Saved">
      <KiWizardStep label="Workspace" />
    </KiWizard>,
    { theme: material, scheme: 'dark', tokens: { 'ki-wizard-footer-border': '#fafafa' } },
  );
  const status = screen.getByText('Step 1 of 1 · Saved');
  const boundary = status.parent?.queryAll((node) => styles(node).borderBottomColor === '#fafafa');
  expect(boundary).toHaveLength(1);
  expect(status.props.allowFontScaling).not.toBe(false);
});

const firstFile: KiNativeFormFile = {
  name: 'workspace.csv',
  type: 'text/csv',
  size: 23,
  uri: 'file:///workspace.csv',
};
const secondFile: KiNativeFormFile = {
  name: 'review.png',
  type: 'image/png',
  size: 813,
  uri: 'file:///review.png',
};

function AuthoredField(props: KiNativeFormField) {
  useKiFormField(props);
  return <Text>{props.name}</Text>;
}

it('S6 finishes with ordered repeated files and preserves their MIME types and byte sizes', async () => {
  const onKiFinish = jest.fn();
  const validate = jest.fn(() => undefined);
  await renderOverlay(
    <KiWizard onKiFinish={onKiFinish}>
      <KiWizardStep stepId="workspace" label="Workspace">
        <AuthoredField name="workspace" value="Studio" validate={validate} />
        <AuthoredField name="files" value={[firstFile, 'note']} />
      </KiWizardStep>
      <KiWizardStep stepId="review" label="Review">
        <AuthoredField name="files" value={secondFile} validate={validate} />
      </KiWizardStep>
    </KiWizard>,
  );
  await fireEvent.press(action('Next'));
  expect(onKiFinish).not.toHaveBeenCalled();
  await fireEvent(action('Finish'), 'accessibilityTap');
  expect(validate).toHaveBeenCalledTimes(3);
  expect(onKiFinish).toHaveBeenCalledTimes(1);
  expect(onKiFinish).toHaveBeenCalledWith({
    values: { workspace: 'Studio', files: [firstFile, 'note', secondFile] },
  });
});

it('S7 makes the first late-arriving step current without moving focus', async () => {
  const target = mockScreenReaderTarget('Workspace');
  try {
    const view = await renderOverlay(<KiWizard />);
    await view.rerender(
      overlayTheme(
        <KiWizard>
          <KiWizardStep label="Workspace" />
        </KiWizard>,
      ),
    );
    expect(screen.getByRole('header', { name: 'Workspace' })).toBeOnTheScreen();
    expect(await screen.findByRole('listitem', { name: 'Workspace, Current' })).toBeOnTheScreen();
    expect(target.focus).not.toHaveBeenCalled();
  } finally {
    target.restore();
  }
});

it('keeps stable step methods that read newly committed values on the same instance', async () => {
  const ref =
    createRef<
      NonNullable<Extract<KiWizardStepProps['wizardStepRef'], { current: unknown }>>['current']
    >();
  const viewFor = (value: string) => (
    <KiWizardStep label="Workspace" wizardStepRef={ref}>
      <AuthoredField name="workspace" value={value} />
    </KiWizardStep>
  );
  const view = await renderOverlay(viewFor('Studio'));
  const controller = ref.current;
  expect(controller).not.toBeNull();
  await view.rerender(overlayTheme(viewFor('New Studio')));
  expect(ref.current).toBe(controller);
  await expect(controller?.getFormData()).resolves.toEqual([['workspace', 'New Studio']]);
});

it('S1 advances when Return submits an answered schema field', async () => {
  await renderOverlay(
    <KiWizard>
      <KiWizardStep
        stepId="workspace"
        label="Workspace"
        schema={{
          type: 'object',
          properties: { workspace: { type: 'string', title: 'Workspace name', default: 'Studio' } },
          required: ['workspace'],
        }}
      />
      <KiWizardStep stepId="review" label="Review" />
    </KiWizard>,
  );
  await fireEvent(await screen.findByLabelText('Workspace name Required'), 'submitEditing');
  expect(screen.getByRole('header', { name: 'Review' })).toBeOnTheScreen();
});

it('S1 advances from an authored submit without validating a non-linear step', async () => {
  const validate = jest.fn(() => 'Required');
  function FieldSubmit() {
    const { submit } = useKiFormField({ name: 'workspace', validate });
    return <Text onPress={submit}>Submit from field</Text>;
  }
  await renderOverlay(
    <KiWizard linear={false}>
      <KiWizardStep stepId="workspace" label="Workspace">
        <FieldSubmit />
      </KiWizardStep>
      <KiWizardStep stepId="review" label="Review" />
    </KiWizard>,
  );
  await fireEvent.press(screen.getByText('Submit from field'));
  expect(validate).not.toHaveBeenCalled();
  expect(screen.getByRole('header', { name: 'Review' })).toBeOnTheScreen();
});

it('S4 keeps the current step and exposes its localized progress error', async () => {
  await renderOverlay(
    <KiWizard errorLabel="Fix Workspace">
      <KiWizardStep
        stepId="workspace"
        label="Workspace"
        schema={{
          type: 'object',
          properties: { workspace: { type: 'string', title: 'Workspace name' } },
          required: ['workspace'],
        }}
      />
      <KiWizardStep stepId="review" label="Review" />
    </KiWizard>,
  );
  await screen.findByLabelText('Workspace name Required');
  await fireEvent.press(action('Next'));
  expect(screen.getByRole('header', { name: 'Workspace' })).toBeOnTheScreen();
  expect(screen.getByRole('listitem', { name: 'Workspace, Current' }).props.accessibilityHint).toBe(
    'Fix Workspace',
  );
});

it('S1 S5 presents a numbered progress list, a bounded card and a visibly disabled Back action', async () => {
  await renderOverlay(
    <KiWizard testID="wizard">
      <KiWizardStep stepId="workspace" label="Workspace" />
      <KiWizardStep stepId="review" label="Review" />
    </KiWizard>,
  );
  expect(await screen.findByRole('listitem', { name: 'Workspace, Current' })).toBeVisible();
  expect(screen.getByRole('listitem', { name: 'Review, Not started' })).toBeVisible();
  const back = action('Back');
  expect(back).toBeDisabled();
  expect(styles(back).backgroundColor).toBe('#f3f0eb');
  expect(styles(back).backgroundColor).not.toBe(styles(action('Next')).backgroundColor);
  expect(styles(screen.getByTestId('wizard')).borderWidth).toBeGreaterThan(0);
  expect(screen.getByText('1', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('2', { includeHiddenElements: true })).toBeOnTheScreen();
  const heading = screen.getByRole('header', { name: 'Workspace' });
  expect(
    heading.queryAll((node) => styles(node).fontSize === 18 && styles(node).fontWeight === 700),
  ).not.toHaveLength(0);
});
