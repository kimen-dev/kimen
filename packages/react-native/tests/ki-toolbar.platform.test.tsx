// @native:ki-toolbar
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { useEffect, useLayoutEffect, useState } from 'react';
import { Text } from 'react-native';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';
import { toolbarWidths, toolbars } from './navigation-workflows-support.js';
import { action, first, hosts } from './overlay-support.js';

const menuNames = () =>
  screen.getAllByRole('menuitem').map((item) => item.props.accessibilityLabel);

it('S1 sends statically named trailing actions to More actions in authored order', async () => {
  const italicize = jest.fn();
  await toolbars.renderOverlay(
    <KiToolbar label="Formatting">
      <KiButton>Bold</KiButton>
      <KiIconButton label="Italicize" onClick={italicize} />
      <KiButton>Insert link</KiButton>
      <KiButton>{42}</KiButton>
    </KiToolbar>,
  );
  await toolbarWidths(118, [44, 44, 44, 44]);
  expect(action('Bold')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Italicize' })).toBeNull();
  await fireEvent(action('More actions'), 'accessibilityTap');
  expect(menuNames()).toEqual(['Italicize', 'Insert link', '42']);
  await fireEvent(screen.getByRole('menuitem', { name: 'Italicize' }), 'accessibilityTap');
  expect(italicize).toHaveBeenCalledTimes(1);
});

it('S1 moves a composed action to More actions and keeps its latest callback', async () => {
  function ActionLabel() {
    return <Text>Italicize</Text>;
  }
  const italicize = jest.fn();
  const toolbar = (label: string) => (
    <KiToolbar label={label}>
      <KiButton>Bold</KiButton>
      <KiButton onClick={() => italicize(label)}>
        <ActionLabel />
      </KiButton>
      <KiButton>Insert link</KiButton>
    </KiToolbar>
  );
  const view = await toolbars.renderOverlay(toolbar('Formatting'));
  await toolbarWidths(118, [44, 120, 44]);
  const strip = screen.getByTestId('kimen-toolbar-scroll');
  const measuredLabel = first(
    hosts('Text').filter((node) => typeof node.props.onTextLayout === 'function'),
  );
  await fireEvent(measuredLabel, 'textLayout', {
    nativeEvent: { lines: [{ text: 'Italicize' }] },
  });
  expect(within(strip).queryByRole('button', { name: 'Italicize' })).toBeNull();
  await fireEvent.press(action('More actions'));
  expect(menuNames()).toEqual(['Italicize', 'Insert link']);
  await view.rerender(toolbars.overlayTheme(toolbar('Text formatting')));
  await fireEvent(screen.getByRole('menuitem', { name: 'Italicize' }), 'accessibilityTap');
  expect(italicize.mock.calls).toEqual([['Text formatting']]);
});

it('S1 delegates a composed overflow toggle to the controlled button', async () => {
  const onKiActivate = jest.fn();
  const onKiChange = jest.fn();
  const toolbar = (selected: boolean) => (
    <KiToolbar label="Formatting">
      <KiButton>Bold</KiButton>
      <KiButton
        {...{ controlled: true, onKiActivate }}
        toggle
        selected={selected}
        onKiChange={onKiChange}
      >
        <Text>Italicize</Text>
      </KiButton>
    </KiToolbar>
  );
  const view = await toolbars.renderOverlay(toolbar(false));
  await toolbarWidths(118, [44, 80]);
  const measuredLabel = first(
    hosts('Text').filter((node) => typeof node.props.onTextLayout === 'function'),
  );
  await fireEvent(measuredLabel, 'textLayout', {
    nativeEvent: { lines: [{ text: 'Italicize' }] },
  });
  await fireEvent.press(action('More actions'));
  const row = () => screen.getByRole('checkbox', { name: 'Italicize' });
  await fireEvent(row(), 'accessibilityTap');
  expect(onKiActivate).toHaveBeenCalledWith({ current: false, proposed: true });
  expect(onKiChange).not.toHaveBeenCalled();
  expect(row().props.accessibilityState).toMatchObject({ checked: false });
  await view.rerender(toolbars.overlayTheme(toolbar(true)));
  expect(row().props.accessibilityState).toMatchObject({ checked: true });
});

it('S1 keeps the explicitly named Archive row active when a parent recreates its inline callback', async () => {
  const archive = jest.fn();
  const mounted = jest.fn();
  function ActionLabel() {
    useEffect(() => {
      mounted();
    }, []);
    return <Text>Archive</Text>;
  }
  const toolbar = (label: string) => (
    <KiToolbar label={label}>
      <KiButton>Open</KiButton>
      <KiButton {...{ accessibilityLabel: 'Archive' }} onClick={() => archive('record-1', label)}>
        <ActionLabel />
      </KiButton>
    </KiToolbar>
  );
  const view = await toolbars.renderOverlay(toolbar('Record actions'));
  await toolbarWidths(118, [44, 80]);
  await fireEvent.press(action('More actions'));
  expect(screen.getByRole('menuitem', { name: 'Archive' })).toBeEnabled();
  await view.rerender(toolbars.overlayTheme(toolbar('Record tools')));
  const row = screen.getByRole('menuitem', { name: 'Archive' });
  expect(row).toBeEnabled();
  expect(mounted).toHaveBeenCalledTimes(1);
  await fireEvent.press(row);
  expect(archive.mock.calls).toEqual([['record-1', 'Record tools']]);
});

it('S1 publishes the replacement name and activation together at the same key', async () => {
  const archive = jest.fn();
  const remove = jest.fn();
  const namesAtCommit = jest.fn();
  function ObserveCommit({ deleting }: { deleting: boolean }) {
    useLayoutEffect(() => {
      if (deleting) namesAtCommit(menuNames());
    }, [deleting]);
    return null;
  }
  const toolbar = (deleting: boolean) => (
    <>
      <KiToolbar label="Record actions">
        <KiButton>Open</KiButton>
        <KiButton key="record-action" onClick={deleting ? remove : archive}>
          {deleting ? 'Delete' : 'Archive'}
        </KiButton>
      </KiToolbar>
      <ObserveCommit deleting={deleting} />
    </>
  );
  const view = await toolbars.renderOverlay(toolbar(false));
  await toolbarWidths(118, [44, 80]);
  await fireEvent.press(action('More actions'));
  expect(menuNames()).toEqual(['Archive']);

  await view.rerender(toolbars.overlayTheme(toolbar(true)));
  expect(namesAtCommit.mock.calls).toEqual([[['Delete']]]);
  expect(menuNames()).toEqual(['Delete']);
  const replacement = screen.getByRole('menuitem', { name: 'Delete' });
  expect(replacement).toBeEnabled();
  await fireEvent(replacement, 'accessibilityTap');
  expect(archive).not.toHaveBeenCalled();
  expect(remove).toHaveBeenCalledTimes(1);
});

it('S1 preserves a visible vertical link label when the destination query changes', async () => {
  let loadTitle: (() => void) | undefined;
  function ReportLabel() {
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
      loadTitle = () => {
        setLoaded(true);
      };
      return () => {
        loadTitle = undefined;
      };
    }, []);
    return <Text>{loaded ? 'Review quarterly report' : 'Loading report'}</Text>;
  }
  const route = jest.fn();
  const toolbar = (href: string) => (
    <KiToolbar label="Reports" orientation="vertical">
      <KiButton href={href}>
        <ReportLabel />
      </KiButton>
    </KiToolbar>
  );
  const settings = { onNavigate: route };
  const view = await toolbars.renderOverlay(toolbar('/reports?tab=overview'), settings);
  await act(() => loadTitle?.());
  expect(screen.getByRole('link', { name: 'Review quarterly report' })).toBeOnTheScreen();
  await view.rerender(toolbars.overlayTheme(toolbar('/reports?tab=review'), settings));
  await fireEvent(
    screen.getByRole('link', { name: 'Review quarterly report' }),
    'accessibilityTap',
  );
  expect(route.mock.calls).toEqual([['/reports?tab=review']]);
});
