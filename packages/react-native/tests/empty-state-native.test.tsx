// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { AccessibilityInfo, Platform, Text } from 'react-native';

import { KiEmptyState } from '@kimen/react-native/ki-empty-state';
import { tokens } from '@kimen/react-native/theme/onmars/ki-empty-state';
import { renderThemed, themed } from './support.js';

it('S3 announces each mounted or changed message and leaves actions out', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speak = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => undefined);
  const theme = { groups: [tokens] };
  const view = await renderThemed(
    <KiEmptyState heading="No projects" announce actions={<Text>Reset filters</Text>}>
      Try changing the filters.
    </KiEmptyState>,
    theme,
  );
  expect(speak.mock.calls).toEqual([['No projects Try changing the filters.', { queue: true }]]);
  await view.rerender(
    themed(
      <KiEmptyState heading="No archived projects" announce>
        Change filters.
      </KiEmptyState>,
      theme,
    ),
  );
  expect(speak.mock.calls).toHaveLength(2);
  expect(speak).toHaveBeenLastCalledWith('No archived projects Change filters.', { queue: true });
});
