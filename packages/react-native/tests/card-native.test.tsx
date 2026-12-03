// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { Pressable, Text, View } from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiCard } from '@kimen/react-native/ki-card';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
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

it.each([2, 3])(
  'S1 bubbles passive touches through an authored layout at depth %i',
  async (depth) => {
    function Layout({ children }: PropsWithChildren) {
      return (
        <View>
          <View>{children}</View>
        </View>
      );
    }
    const activate = jest.fn();
    const edit = jest.fn();
    const copy = <Text>Project detail</Text>;
    await renderThemed(
      <KiCard interactive header="Open project" onKiActivate={activate}>
        <Layout>
          {depth === 3 ? <View>{copy}</View> : copy}
          <KiButton onClick={edit}>Edit project</KiButton>
        </Layout>
      </KiCard>,
      { groups: [tokens, button, spinner] },
    );
    const user = userEvent.setup();
    // Testing Library walks the host ancestors looking for the first responder.
    await user.press(screen.getByText('Project detail'));
    expect(activate).toHaveBeenCalledTimes(1);
    expect(edit).not.toHaveBeenCalled();
    await user.press(screen.getByText('Edit project'));
    expect(edit).toHaveBeenCalledTimes(1);
    expect(activate).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button')).toHaveLength(2);
  },
);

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
  const user = userEvent.setup();
  for (const hit of [
    screen.getByText('Project title', { includeHiddenElements: true }),
    screen.getByTestId('media'),
    screen.getByText('Project detail'),
  ]) {
    await user.press(hit);
  }
  expect(activate).toHaveBeenCalledTimes(3);
  await user.press(screen.getByRole('button', { name: 'Archive' }));
  expect(activate).toHaveBeenCalledTimes(3);
  expect(archive).toHaveBeenCalledTimes(1);
});
