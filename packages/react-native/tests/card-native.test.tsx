// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';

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

it('S1 passes Android touch hits for title, media and body and keeps footer independent', async () => {
  const activate = jest.fn();
  const archive = jest.fn();
  await renderThemed(
    <KiCard
      interactive
      header={<Text>Project title</Text>}
      media={
        <View testID="media">
          <Text>Preview</Text>
        </View>
      }
      onKiActivate={activate}
      footer={
        <Pressable accessibilityRole="button" onPress={archive}>
          <Text>Archive</Text>
        </Pressable>
      }
    >
      <Text>Project detail</Text>
    </KiCard>,
    { groups: [tokens] },
  );
  const action = screen.getByRole('button', { name: 'Project title' });
  const user = userEvent.setup();
  for (const hit of [
    screen.getByText('Project title', { includeHiddenElements: true }),
    screen.getByTestId('media'),
    screen.getByText('Project detail'),
  ]) {
    // The top sibling cannot win the Android target search when an ancestor
    // has pointerEvents=none. Jest dispatches the remaining hit explicitly.
    let candidate: typeof hit | null = hit;
    while (candidate && candidate.props.pointerEvents !== 'none') candidate = candidate.parent;
    await user.press(candidate ? action : hit);
  }
  expect(activate).toHaveBeenCalledTimes(3);
  await user.press(screen.getByRole('button', { name: 'Archive' }));
  expect(activate).toHaveBeenCalledTimes(3);
  expect(archive).toHaveBeenCalledTimes(1);
});
