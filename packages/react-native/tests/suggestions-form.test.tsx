// @native:ki-suggestions
// @native:ki-suggestion
// @spec:117-ki-suggestions
import { KiSuggestion } from '@kimen/react-native/ki-suggestion';
import { KiSuggestions } from '@kimen/react-native/ki-suggestions';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AuthoredField, renderAuthoredForm } from './authored-form-support.js';

it('S5 reports a suggestion in send mode separately and keeps only the draft in the form', async () => {
  const select = jest.fn<(detail: { text: string }) => void>();
  const { form, onKiSubmit } = await renderAuthoredForm(
    <>
      <AuthoredField name="draft" value="My draft" />
      <KiSuggestions label="Starters" mode="send" onKiSelect={select}>
        <KiSuggestion>Review the report</KiSuggestion>
      </KiSuggestions>
    </>,
    'ki-button',
    'ki-icon',
    'ki-icon-button',
    'ki-spinner',
    'ki-suggestions',
    'ki-suggestion',
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Review the report' }));
  expect(select.mock.calls).toEqual([[{ text: 'Review the report' }]]);
  expect(onKiSubmit).not.toHaveBeenCalled();
  expect(await form.getFormData()).toEqual([['draft', 'My draft']]);
});
