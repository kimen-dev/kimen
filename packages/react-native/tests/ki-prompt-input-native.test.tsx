// @spec:308-react-native-ai-conversation
import { KiPromptInput } from '@kimen/react-native/ki-prompt-input';
import { tokens } from '@kimen/react-native/theme/onmars/ki-prompt-input';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';

it('S4 validates the host picker byte sizes before the draft is sent', async () => {
  const csv = { name: 'exact.csv', type: 'text/csv', size: 10, uri: 'file:///exact.csv' };
  const submit = jest.fn();
  await renderNavigation(
    <KiPromptInput
      label="Draft"
      accept=".csv"
      maxSize={10}
      pickAttachments={() => Promise.resolve([csv, { ...csv, name: 'extra.csv', size: 11 }])}
      onKiSubmit={submit}
    />,
    [tokens],
  );
  await fireEvent.press(action('Attach files'));
  expect(action('Remove exact.csv')).toBeOnTheScreen();
  expect(screen.getByText('extra.csv exceeds the file size limit.')).toBeOnTheScreen();
  await fireEvent.press(action('Send'));
  expect(submit.mock.calls).toEqual([[{ text: '', files: [csv] }]]);
});
