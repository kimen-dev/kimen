// @native:ki-card
// @spec:279-react-native-display-content
// @spec:009-ki-card
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiCard } from '@kimen/react-native/ki-card';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/x';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { renderThemed, styles } from './support.js';

it.each([
  {
    title: (
      <>
        <Text>Release</Text>
        <Text>notes</Text>
      </>
    ),
    name: 'Release notes',
  },
  {
    title: (
      <Text>
        Release<Text>notes</Text>
      </Text>
    ),
    name: 'Releasenotes',
  },
])('[279 S1] names and activates a generated Card link as $name', async ({ title, name }) => {
  const onNavigate = jest.fn();
  await renderThemed(<KiCard href="/release" header={title} />, { groups: [tokens], onNavigate });
  const card = screen.getByRole('link', { name });
  await fireEvent(card, 'accessibilityTap');
  expect(onNavigate.mock.calls).toEqual([['/release']]);
});

it('[279 S1] isolates a tap in the glyph area of a disabled footer icon button', async () => {
  const open = jest.fn();
  const archive = jest.fn();
  await renderThemed(
    <KiCard
      interactive
      header="Open project"
      onKiActivate={open}
      footer={
        <KiIconButton disabled label="Archive" onClick={archive}>
          <View testID="archive-glyph">
            <KiIcon name="x" />
          </View>
        </KiIconButton>
      }
    />,
    { groups: [tokens, button, spinner, icon, iconButton] },
  );
  const target = screen.getByRole('button', { name: 'Archive' });
  expect(target).toBeDisabled();
  expect(target.props.focusable).toBe(false);
  await userEvent
    .setup()
    .press(screen.getByTestId('archive-glyph', { includeHiddenElements: true }));
  expect(open).not.toHaveBeenCalled();
  expect(archive).not.toHaveBeenCalled();
});

it('[279 S1] runs one card action and preserves the independent footer', async () => {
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
  '[279 S1] bubbles passive touches through an authored layout at depth %i',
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

it('[279 S1] passes Android touch hits for title, media and body and keeps footer independent', async () => {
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

it.each(['string', 'native text'] as const)(
  '[009 S1] underlines a generated action title supplied as %s',
  async (kind) => {
    const title = 'Read report';
    await renderThemed(
      <KiCard
        interactive
        header={kind === 'string' ? title : <Text style={{ fontWeight: '700' }}>{title}</Text>}
      />,
      { groups: [tokens] },
    );
    expect(screen.getByRole('button', { name: title })).toBeVisible();
    const text = screen.getByText(title, { includeHiddenElements: true });
    expect(styles(text).textDecorationLine).toBe('underline');
    if (kind === 'native text') expect(styles(text).fontWeight).toBe('700');
  },
);

it('[009 S3] [009 S6] draws only the default and outlined resting hairlines', async () => {
  await renderThemed(
    <>
      <KiCard testID="default" />
      <KiCard testID="outlined" variant="outlined" />
      <KiCard testID="raised" variant="elevated" />
      <KiCard testID="tinted" variant="filled" />
    </>,
    { groups: [tokens] },
  );
  expect(styles(screen.getByTestId('default')).borderWidth).toBe(1);
  expect(styles(screen.getByTestId('outlined')).borderWidth).toBe(1);
  expect(styles(screen.getByTestId('raised')).borderWidth).toBe(0);
  expect(styles(screen.getByTestId('raised')).boxShadow).toEqual(
    expect.arrayContaining([expect.objectContaining({ blurRadius: expect.any(Number) })]),
  );
  expect(styles(screen.getByTestId('tinted')).borderWidth).toBe(0);
  expect(styles(screen.getByTestId('tinted')).boxShadow).toBeUndefined();
});

it('[009 S1] renders generated supporting copy as selectable reading text', async () => {
  await renderThemed(<KiCard>Storage is almost full.</KiCard>, { groups: [tokens] });
  const body = screen.getByText('Storage is almost full.');
  expect(styles(body)).toMatchObject({ fontSize: 15, fontWeight: 500, lineHeight: 24 });
  expect(body).toHaveProp('selectable', true);
});

it('[009 S1] [009 S8] keeps a long press on selectable supporting text from activating the card', async () => {
  const activate = jest.fn();
  await renderThemed(
    <KiCard interactive header="Report" onKiActivate={activate}>
      Read the quarterly report.
    </KiCard>,
    { groups: [tokens] },
  );
  const body = screen.getByText('Read the quarterly report.');
  expect(body).toHaveProp('selectable', true);
  await userEvent.setup().longPress(body);
  expect(activate).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Report' }));
  expect(activate).toHaveBeenCalledTimes(1);
});

it('[009 S1] fits authored image media to its inset and rounds the media corners', async () => {
  await renderThemed(
    <KiCard
      media={
        <Image
          accessible
          accessibilityRole="image"
          accessibilityLabel="Report preview"
          source={{ uri: 'https://example.test/preview.png', width: 480, height: 270 }}
        />
      }
    />,
    { groups: [tokens] },
  );
  const image = screen.getByRole('image', { name: 'Report preview' });
  expect(styles(image)).toMatchObject({ width: '100%', aspectRatio: 480 / 270, borderRadius: 20 });
});
