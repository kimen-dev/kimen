// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { KiCard } from '@kimen/react-native/ki-card';
import { tokens } from '@kimen/react-native/theme/onmars/ki-card';
import { renderThemed, styles } from './support.js';

it('S1 runs one card action and preserves the independent footer', async () => {
  const activate = jest.fn();
  const archive = jest.fn();
  await renderThemed(
    <KiCard
      header="Open project"
      interactive
      onKiActivate={activate}
      footer={
        <Pressable accessibilityRole="button" onPress={archive}>
          <Text>Archive</Text>
        </Pressable>
      }
    />,
    { groups: [tokens] },
  );
  const card = screen.getByRole('button', { name: 'Open project' });
  expect(styles(card).minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(card, 'accessibilityTap');
  expect(activate).toHaveBeenCalledTimes(1);
  await userEvent.setup().press(screen.getByRole('button', { name: 'Archive' }));
  expect(activate).toHaveBeenCalledTimes(1);
  expect(archive).toHaveBeenCalledTimes(1);
});
