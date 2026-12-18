// @native:ki-tree
// @native:ki-tree-item
// @spec:122-ki-tree
import { KiTree } from '@kimen/react-native/ki-tree';
import type { KiTreeProps } from '@kimen/react-native/ki-tree';
import { KiTreeItem } from '@kimen/react-native/ki-tree-item';
import type { KiTreeItemProps } from '@kimen/react-native/ki-tree-item';
import { tokens as tree } from '@kimen/react-native/theme/onmars/ki-tree';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Text } from 'react-native';

import { renderNavigation } from './navigation-support.js';
import { announce } from './support.js';

type Move = Parameters<NonNullable<KiTreeProps['onKiMove']>>[0];

function files(tree: Partial<KiTreeProps> = {}, item: Partial<KiTreeItemProps> = {}): ReactElement {
  return (
    <KiTree label="Files" reorderable {...tree}>
      <KiTreeItem itemKey="src" accessibilityLabel="src" expanded>
        src
        <KiTreeItem itemKey="src/dialog" accessibilityLabel="ki-dialog.ts">
          ki-dialog.ts
        </KiTreeItem>
      </KiTreeItem>
      <KiTreeItem itemKey="package" accessibilityLabel="package.json" {...item}>
        package.json
      </KiTreeItem>
      <KiTreeItem itemKey="readme" accessibilityLabel="README.md">
        README.md
      </KiTreeItem>
      <KiTreeItem itemKey="archive" accessibilityLabel="archive" disabled>
        archive
      </KiTreeItem>
    </KiTree>
  );
}

const names = (label: string) =>
  (screen.getByLabelText(label).props.accessibilityActions as { name: string }[]).map(
    ({ name }) => name,
  );

const act = async (label: string, actionName: string) => {
  await fireEvent(screen.getByLabelText(label), 'accessibilityAction', {
    nativeEvent: { actionName },
  });
};

it('S32 offers each reachable move as an accessibility action and reports the chosen one', async () => {
  const moved = jest.fn<(detail: Move) => void>();
  await renderNavigation(files({ onKiMove: moved }), [tree]);

  expect(screen.getByLabelText('package.json').props.accessibilityActions).toEqual([
    { name: 'select', label: 'Select' },
    { name: 'moveUp', label: 'Move up' },
    { name: 'moveDown', label: 'Move down' },
    { name: 'moveIn', label: 'Move in' },
  ]);
  await act('package.json', 'moveIn');
  await act('ki-dialog.ts', 'moveOut');

  expect(moved.mock.calls.map(([detail]) => detail)).toEqual([
    {
      item: { key: 'package' },
      from: { parent: null, index: 1 },
      to: { parent: { key: 'src' }, index: 1 },
    },
    {
      item: { key: 'src/dialog' },
      from: { parent: { key: 'src' }, index: 0 },
      to: { parent: null, index: 1 },
    },
  ]);
});

it('S33 offers no move that would leave the position unchanged', async () => {
  await renderNavigation(files(), [tree]);

  expect(names('src')).not.toContain('moveUp');
  expect(names('src')).not.toContain('moveOut');
  expect(names('src')).toContain('moveDown');
  expect(names('ki-dialog.ts')).not.toContain('moveUp');
  expect(names('ki-dialog.ts')).not.toContain('moveDown');
  expect(names('ki-dialog.ts')).toContain('moveOut');
});

it('S34 announces a requested move politely', async () => {
  const spoken = announce();
  await renderNavigation(files(), [tree]);

  await act('package.json', 'moveUp');

  expect(spoken).toHaveBeenCalledWith('Move requested: package.json to Files, position 1', {
    queue: true,
  });
});

it('S36 lets a callback refuse the move and announces the cancellation', async () => {
  const spoken = announce();
  const refuse = jest.fn<(detail: Move) => false>(() => false);
  await renderNavigation(files({ onKiMove: refuse }), [tree]);

  await act('package.json', 'moveDown');

  expect(refuse).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Move cancelled: package.json', { queue: true });
});

it('S37 offers no reordering to a tree that is not reorderable', async () => {
  const moved = jest.fn<(detail: Move) => void>();
  await renderNavigation(files({ reorderable: false, onKiMove: moved }), [tree]);

  expect(names('package.json')).toEqual(['select']);
  await act('package.json', 'moveUp');
  expect(moved).not.toHaveBeenCalled();
});

it('S39 still selects a pressed row in a reorderable tree', async () => {
  const moved = jest.fn<(detail: Move) => void>();
  const selected = jest.fn();
  await renderNavigation(files({ onKiMove: moved, onKiSelectionChange: selected }), [tree]);

  await fireEvent(screen.getByLabelText('README.md'), 'accessibilityTap');

  expect(selected).toHaveBeenCalledWith({ selectedItems: [{ key: 'readme' }] });
  expect(moved).not.toHaveBeenCalled();
});

it('S40 names the move actions with the localized labels', async () => {
  await renderNavigation(
    files(
      {},
      {
        moveUpLabel: 'Subir',
        moveDownLabel: 'Bajar',
        moveInLabel: 'Meter',
      },
    ),
    [tree],
  );

  expect(screen.getByLabelText('package.json').props.accessibilityActions).toEqual([
    { name: 'select', label: 'Select' },
    { name: 'moveUp', label: 'Subir' },
    { name: 'moveDown', label: 'Bajar' },
    { name: 'moveIn', label: 'Meter' },
  ]);
});

it('S41 offers no move action on a disabled row', async () => {
  await renderNavigation(files(), [tree]);

  expect(names('archive')).toEqual([]);
});

it('S43 shows the end content after the label', async () => {
  await renderNavigation(
    <KiTree label="Documents">
      <KiTreeItem itemKey="intro" accessibilityLabel="Introduction" end={<Text>draft</Text>}>
        Introduction
      </KiTreeItem>
    </KiTree>,
    [tree],
  );

  const texts = screen.getAllByText(/^(Introduction|draft)$/u, { includeHiddenElements: true });
  expect(texts.map((node) => String(node.props.children))).toEqual(['Introduction', 'draft']);
});

it('S44 reads the end content as a hint and keeps it out of the name', async () => {
  await renderNavigation(
    <KiTree label="Documents">
      <KiTreeItem itemKey="intro" accessibilityLabel="Introduction" end={<Text>draft</Text>}>
        Introduction
      </KiTreeItem>
    </KiTree>,
    [tree],
  );

  const row = screen.getByLabelText('Introduction');
  expect(row.props.accessibilityHint).toBe('draft');
  expect(screen.queryByText('draft')).toBeNull();
});

it('S46 gives a row without end content no hint', async () => {
  await renderNavigation(
    <KiTree label="Documents">
      <KiTreeItem itemKey="setup" accessibilityLabel="Setup">
        Setup
      </KiTreeItem>
    </KiTree>,
    [tree],
  );

  expect(screen.getByLabelText('Setup').props.accessibilityHint).toBeUndefined();
});
