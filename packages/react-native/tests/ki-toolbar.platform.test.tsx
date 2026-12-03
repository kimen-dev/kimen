// @native:ki-toolbar
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { Text } from 'react-native';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';
import { toolbarWidths, toolbars } from './navigation-workflows-support.js';
import { action } from './overlay-support.js';

it('S1 sends the trailing toolbar actions to More actions in authored order', async () => {
  function ItalicsLabel() {
    return <Text>Italicize</Text>;
  }
  const italicize = jest.fn();
  await toolbars.renderOverlay(
    <KiToolbar label="Formatting">
      <KiButton>Bold</KiButton>
      <KiButton onClick={italicize}>
        <ItalicsLabel />
      </KiButton>
      <KiButton>Insert link</KiButton>
    </KiToolbar>,
  );
  expect(action('Italicize')).toBeOnTheScreen();
  await toolbarWidths(118, [44, 44, 44]);
  expect(action('Italicize')).toBeOnTheScreen();
  const label = screen.getByText('Italicize').parent;
  if (!label) throw new Error('Expected the control label');
  await fireEvent(label, 'textLayout', {
    nativeEvent: { lines: [{ text: 'Italicize' }] },
  });
  expect(screen.queryByRole('button', { name: 'Italicize' })).toBeNull();
  expect(action('Bold')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Insert link' })).toBeNull();
  await fireEvent(action('More actions'), 'accessibilityTap');
  expect(screen.getAllByRole('menuitem').map((item) => item.props.accessibilityLabel)).toEqual([
    'Italicize',
    'Insert link',
  ]);
  await fireEvent(screen.getByRole('menuitem', { name: 'Italicize' }), 'accessibilityTap');
  expect(italicize).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('menuitem', { name: 'Insert link' })).toBeNull();
});

it('S1 keeps the composed action in the open menu across parent renders and updates its name', async () => {
  function ActionLabel({ text }: { text: string }) {
    return <Text>{text}</Text>;
  }
  const italicize = jest.fn();
  const toolbar = (label: string, text = 'Italicize') => (
    <KiToolbar label={label}>
      <KiButton>Bold</KiButton>
      <KiButton onClick={italicize}>
        <ActionLabel text={text} />
      </KiButton>
      <KiButton>Insert link</KiButton>
    </KiToolbar>
  );
  const view = await toolbars.renderOverlay(toolbar('Formatting'));
  await toolbarWidths(118, [44, 44, 44]);
  const label = screen.getByText('Italicize').parent;
  if (!label) throw new Error('Expected the control label');
  await fireEvent(label, 'textLayout', { nativeEvent: { lines: [{ text: 'Italicize' }] } });
  await fireEvent.press(action('More actions'));
  const labels = () => screen.getAllByRole('menuitem').map((item) => item.props.accessibilityLabel);
  expect(labels()).toEqual(['Italicize', 'Insert link']);
  await view.rerender(toolbars.overlayTheme(toolbar('Text formatting')));
  expect(labels()).toEqual(['Italicize', 'Insert link']);
  await view.rerender(toolbars.overlayTheme(toolbar('Text formatting', 'Apply italics')));
  const updated = screen.getByText('Apply italics', { includeHiddenElements: true }).parent;
  if (!updated) throw new Error('Expected the updated control label');
  await fireEvent(updated, 'textLayout', { nativeEvent: { lines: [{ text: 'Apply italics' }] } });
  expect(labels()).toEqual(['Apply italics', 'Insert link']);
  await fireEvent(screen.getByRole('menuitem', { name: 'Apply italics' }), 'accessibilityTap');
  expect(italicize).toHaveBeenCalledTimes(1);
});
