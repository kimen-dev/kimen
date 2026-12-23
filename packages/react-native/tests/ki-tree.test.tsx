// @native:ki-tree
// @native:ki-tree-item
// @spec:122-ki-tree
// @spec:285-react-native-navigation-composites
import { KiTree } from '@kimen/react-native/ki-tree';
import { KiTreeItem } from '@kimen/react-native/ki-tree-item';
import type { KiTreeItemProps } from '@kimen/react-native/ki-tree-item';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as tree } from '@kimen/react-native/theme/onmars/ki-tree';
import { tokens as materialTree } from '@kimen/react-native/theme/material3/ki-tree';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Platform, Pressable } from 'react-native';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { hosts, state, styles } from './support.js';

const actOn = async (label: string, actionName: string) => {
  await fireEvent(screen.getByLabelText(label), 'accessibilityAction', {
    nativeEvent: { actionName },
  });
};

it('[122 S1] [122 S2] [122 S4] [122 S8] [122 S9] [122 S10] [122 S12] [122 S13] keeps equal sibling React keys distinct for tree-wide selection, expansion and loading', async () => {
  const select = jest.fn();
  const expand = jest.fn();
  const collapse = jest.fn();
  const load = jest.fn();
  function branch(key: string) {
    return (
      <KiTreeItem key={key} itemKey={key} expanded>
        {key}
        <KiTreeItem
          key="index"
          itemKey={`${key}/index`}
          accessibilityLabel={`${key} index`}
          lazy
          onKiExpand={expand}
          onKiCollapse={collapse}
          onKiLoad={load}
        >
          index
        </KiTreeItem>
      </KiTreeItem>
    );
  }
  const view = await renderNavigation(
    <KiTree label="Files" onKiSelectionChange={select}>
      {branch('src')}
      {branch('test')}
    </KiTree>,
    [tree, spinner],
  );
  const src = screen.getByRole('button', { name: 'src index' });
  const test = screen.getByRole('button', { name: 'test index' });
  expect(src.props.accessibilityValue).toEqual({ text: 'Level 2' });
  expect(state(src)).toMatchObject({ selected: false, expanded: false });
  await fireEvent(src, 'focus');
  expect(select).not.toHaveBeenCalled();
  await fireEvent(src, 'accessibilityTap');
  await fireEvent.press(test);
  expect(select.mock.calls).toEqual([
    [{ selectedItems: [{ key: 'src/index' }] }],
    [{ selectedItems: [{ key: 'test/index' }] }],
  ]);
  await actOn('src index', 'expand');
  await actOn('src index', 'collapse');
  await actOn('src index', 'expand');
  await actOn('test index', 'expand');
  expect(expand.mock.calls).toEqual([
    [{ item: { key: 'src/index' } }],
    [{ item: { key: 'src/index' } }],
    [{ item: { key: 'test/index' } }],
  ]);
  expect(collapse.mock.calls).toEqual([[{ item: { key: 'src/index' } }]]);
  expect(load.mock.calls).toEqual([
    [{ item: { key: 'src/index' } }],
    [{ item: { key: 'test/index' } }],
  ]);
  expect(screen.getAllByText('Loading')).toHaveLength(2);
  expect(state(screen.getByLabelText('test index'))).toMatchObject({
    selected: true,
    expanded: true,
  });
  await view.rerender(
    navigationThemed(
      <KiTree label="Files" onKiSelectionChange={select}>
        {branch('test')}
        {branch('src')}
      </KiTree>,
      [tree, spinner],
    ),
  );
  await actOn('test index', 'collapse');
  expect(collapse.mock.calls).toEqual([
    [{ item: { key: 'src/index' } }],
    [{ item: { key: 'test/index' } }],
  ]);
  expect(load).toHaveBeenCalledTimes(2);
  expect(select).toHaveBeenCalledTimes(2);
  expect(state(screen.getByLabelText('test index'))).toMatchObject({
    selected: true,
    expanded: false,
  });
});

it('[122 S3] [122 S14] [122 S15] [122 S23] [285 S4] cascades enabled checks and leaves sibling branches independently mixed', async () => {
  const change = jest.fn();
  await renderNavigation(
    <KiTree selection="multiple" onKiSelectionChange={change}>
      <KiTreeItem itemKey="app" expanded>
        App
        <KiTreeItem key="index" itemKey="app/index" accessibilityLabel="App index">
          index
        </KiTreeItem>
        <KiTreeItem itemKey="app/button">Button</KiTreeItem>
        <KiTreeItem itemKey="app/archived" disabled>
          Archived
        </KiTreeItem>
      </KiTreeItem>
      <KiTreeItem itemKey="test" expanded>
        Test
        <KiTreeItem key="index" itemKey="test/index" accessibilityLabel="Test index">
          index
        </KiTreeItem>
      </KiTreeItem>
    </KiTree>,
    [tree],
  );
  await fireEvent.press(screen.getByRole('checkbox', { name: 'App' }));
  expect(change).toHaveBeenLastCalledWith({
    selectedItems: [{ key: 'app' }, { key: 'app/index' }, { key: 'app/button' }],
  });
  await actOn('App index', 'select');
  expect(state(screen.getByRole('checkbox', { name: 'App' })).checked).toBe('mixed');
  expect(state(screen.getByRole('checkbox', { name: 'Archived' }))).toMatchObject({
    checked: false,
    disabled: true,
  });
  await actOn('Test index', 'select');
  expect(change).toHaveBeenLastCalledWith({
    selectedItems: [{ key: 'app/button' }, { key: 'test' }, { key: 'test/index' }],
  });
  expect(styles(screen.getByRole('checkbox', { name: 'App' })).gap).toBeDefined();
});

it('[122 S5] [122 S18] [122 S22] reveals loaded children and clears completed empty lazy branches', async () => {
  const load = jest.fn();
  const expand = jest.fn();
  const content = (lazy: boolean, child: boolean) => (
    <KiTree>
      <KiTreeItem itemKey="tokens" lazy={lazy} onKiLoad={load} onKiExpand={expand}>
        Tokens
        {child && <KiTreeItem itemKey="tokens/semantic">semantic.json</KiTreeItem>}
      </KiTreeItem>
    </KiTree>
  );
  const view = await renderNavigation(content(true, false), [tree, spinner], {
    tokens: { 'ki-tree-row-gap': 11 },
  });
  await fireEvent.press(screen.getByLabelText('Expand', { includeHiddenElements: true }));
  expect(state(screen.getByRole('progressbar', { name: 'Loading' })).busy).toBe(true);
  expect(load).toHaveBeenCalledTimes(1);
  await view.rerender(
    navigationThemed(content(true, true), [tree, spinner], { tokens: { 'ki-tree-row-gap': 11 } }),
  );
  expect(screen.queryByText('Loading')).toBeNull();
  expect(screen.getByRole('button', { name: 'semantic.json' })).toBeOnTheScreen();
  expect(screen.container.queryAll((node) => styles(node).gap === 11).length).toBeGreaterThan(0);
  await view.rerender(navigationThemed(content(false, false), [tree, spinner]));
  expect(screen.queryByText('Loading')).toBeNull();
  expect(state(screen.getByRole('button', { name: 'Tokens' })).expanded).toBeUndefined();
  expect(expand).toHaveBeenCalledTimes(1);
});

it('[122 S6] [122 S7] [122 S24] [122 S25] [122 S26] [122 S27] [122 S28] keeps one routable row and blocks disabled routes on Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const route = jest.fn();
  const change = jest.fn();
  await renderNavigation(
    <KiTree selection="none" onKiSelectionChange={change}>
      <KiTreeItem itemKey="README" href="#readme">
        Read me
      </KiTreeItem>
      <KiTreeItem itemKey="archive" href="#archive" disabled accessibilityLabel="Archive">
        Old files
      </KiTreeItem>
    </KiTree>,
    [tree],
    { onNavigate: route },
  );
  expect(screen.getAllByRole('link')).toHaveLength(1);
  const archive = screen.getByLabelText('Archive');
  expect(archive.props.accessibilityRole).toBe('link');
  expect(archive.props.screenReaderFocusable).toBe(true);
  expect(archive.props.focusable).toBe(false);
  expect(archive).toBeDisabled();
  await fireEvent(archive, 'accessibilityTap');
  expect(route).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('link', { name: 'Read me' }));
  expect(route).toHaveBeenCalledWith('#readme');
  expect(change).not.toHaveBeenCalled();
});

it('[122 S16] [122 S17] [122 S19] restyles a selected RTL row and reports authored expansion changes in place', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const change = jest.fn();
  const expanded = jest.fn();
  const collapsed = jest.fn();
  function content(props: Pick<KiTreeItemProps, 'selected' | 'expanded'>) {
    return (
      <KiTree onKiSelectionChange={change}>
        <KiTreeItem itemKey="src" onKiExpand={expanded} onKiCollapse={collapsed} {...props}>
          Source<KiTreeItem itemKey="src/a">a.ts</KiTreeItem>
        </KiTreeItem>
      </KiTree>
    );
  }
  const options = {
    theme: material,
    scheme: 'dark',
    tokens: { 'ki-tree-selected-fg': 'yellow' },
  } as const;
  const view = await renderNavigation(content({}), [materialTree], options);
  await view.rerender(
    navigationThemed(content({ selected: true, expanded: true }), [materialTree], options),
  );
  const source = screen.getByRole('button', { name: 'Source' });
  expect(state(source)).toMatchObject({ selected: true, expanded: true });
  expect(styles(screen.getByText('Source')).color).toBe('yellow');
  expect(styles(source).minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(source, 'focus');
  expect(styles(source).outlineWidth).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: 'a.ts' }).props.accessibilityValue).toEqual({
    text: 'Level 2',
  });
  expect(change).not.toHaveBeenCalled();
  expect(expanded.mock.calls).toEqual([[{ item: { key: 'src' } }]]);
  await view.rerender(
    navigationThemed(content({ selected: false, expanded: false }), [materialTree], options),
  );
  expect(state(source)).toMatchObject({ selected: false, expanded: false });
  expect(screen.queryByText('a.ts')).toBeNull();
  expect(collapsed.mock.calls).toEqual([[{ item: { key: 'src' } }]]);
  expect(expanded).toHaveBeenCalledTimes(1);
});

it('[122 S5] [122 S21] [285 S5] exposes a separate label Copy action and keeps activation on the row', async () => {
  const copy = jest.fn();
  const select = jest.fn();
  await renderNavigation(
    <KiTree selection="single" onKiSelectionChange={select}>
      <KiTreeItem
        itemKey="primary"
        copyAction={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copy Primary"
            onPress={() => copy('Primary')}
          />
        }
      >
        Primary
      </KiTreeItem>
    </KiTree>,
    [tree],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy Primary' }));
  expect(copy.mock.calls).toEqual([['Primary']]);
  expect(select).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Primary' }));
  expect(select).toHaveBeenCalledTimes(1);
  expect(copy).toHaveBeenCalledTimes(1);
});

it('[122 S20] two activations of the branch label close it and leave its label nonselectable', async () => {
  await renderNavigation(
    <KiTree label="Folders" selection="none">
      <KiTreeItem itemKey="docs">
        Docs
        <KiTreeItem itemKey="readme">README</KiTreeItem>
      </KiTreeItem>
    </KiTree>,
    [tree],
  );
  const branch = () => screen.getByRole('button', { name: 'Docs' });
  const label = () => screen.getByText('Docs');
  expect(state(branch()).expanded).toBe(false);
  await fireEvent.press(label());
  expect(screen.getByText('README')).toBeOnTheScreen();
  await fireEvent.press(label());
  expect(screen.queryByText('README')).toBeNull();
  expect(state(branch()).expanded).toBe(false);
  expect(label().props.selectable).not.toBe(true);
});

it('[122 S29] paints the native tree on the onmars card surface', async () => {
  await renderNavigation(
    <KiTree>
      <KiTreeItem itemKey="source">Source</KiTreeItem>
    </KiTree>,
    [tree],
  );
  expect(hosts('View').map(styles)).toContainEqual(expect.objectContaining({ borderRadius: 14 }));
});

it('[122 S7] [122 S16] [122 S19] centers and indents row contents within a full-width selected surface and mutes disabled rows', async () => {
  await renderNavigation(
    <KiTree>
      <KiTreeItem itemKey="docs" expanded>
        Docs
        <KiTreeItem itemKey="setup" selected>
          Setup
        </KiTreeItem>
        <KiTreeItem itemKey="archive" disabled>
          Archive
        </KiTreeItem>
      </KiTreeItem>
    </KiTree>,
    [tree],
  );
  const selected = screen.getByRole('button', { name: 'Setup' });
  expect(styles(selected).alignContent).toBe('center');
  const row = selected.parent;
  if (!row?.parent) throw new Error('Expected the selected tree row');
  expect(styles(row)).toMatchObject({ paddingStart: 20, backgroundColor: '#ffebe5' });
  expect(styles(row.parent).marginStart).toBeUndefined();
  expect(styles(screen.getByText('Setup')).fontWeight).toBe(600);
  expect(styles(screen.getByText('Archive')).color).toBe('#5e5953');
  expect(screen.getByRole('button', { name: 'Archive' })).toBeDisabled();
});

it('[122 S1] reports user and authored branch transitions once, even when the host mirrors activation', async () => {
  const expand = jest.fn();
  const collapse = jest.fn();
  const content = (expanded: boolean) => (
    <KiTree selection="none">
      <KiTreeItem itemKey="docs" expanded={expanded} onKiExpand={expand} onKiCollapse={collapse}>
        Docs<KiTreeItem itemKey="file">File</KiTreeItem>
      </KiTreeItem>
    </KiTree>
  );
  const view = await renderNavigation(content(false), [tree]);
  expect(expand).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Docs' }));
  await view.rerender(navigationThemed(content(true), [tree]));
  expect(expand.mock.calls).toEqual([[{ item: { key: 'docs' } }]]);
  await view.rerender(navigationThemed(content(false), [tree]));
  expect(collapse.mock.calls).toEqual([[{ item: { key: 'docs' } }]]);
});

it('[122 S47] paints tree boxes as the checkbox in the same state', async () => {
  await renderNavigation(
    <KiTree selection="multiple">
      <KiTreeItem itemKey="app" expanded>
        App
        <KiTreeItem itemKey="app/one" selected>
          One
        </KiTreeItem>
        <KiTreeItem itemKey="app/two">Two</KiTreeItem>
      </KiTreeItem>
    </KiTree>,
    [tree],
  );
  const colors = selectNativeTheme().tokens;
  const box = (name: string) => {
    const [node] = screen
      .getByRole('checkbox', { name })
      .queryAll((host) => Number(styles(host).borderWidth) > 0);
    if (!node) throw new Error('Missing tree box');
    return styles(node);
  };
  expect(box('One')).toMatchObject({
    backgroundColor: colors['ki-surface-primary-med-em'],
    borderColor: colors['ki-surface-primary-med-em'],
  });
  expect(box('Two')).toMatchObject({
    backgroundColor: colors['ki-surface-s0'],
    borderColor: colors['ki-outline-control'],
  });
  expect(box('App')).toMatchObject({
    backgroundColor: colors['ki-surface-primary-med-em'],
    borderColor: colors['ki-surface-primary-med-em'],
  });
});
