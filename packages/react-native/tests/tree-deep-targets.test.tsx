// @native:ki-tree
// @native:ki-tree-item
// @spec:122-ki-tree
import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { KiTree } from '@kimen/react-native/ki-tree';
import { KiTreeItem } from '@kimen/react-native/ki-tree-item';
import { tokens as tree } from '@kimen/react-native/theme/onmars/ki-tree';
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderNavigation } from './navigation-support.js';
import { first, styles } from './support.js';

it('S19 budgets a level-15 row and both actions inside a measured 320 dp host', async () => {
  let branch = (
    <KiTreeItem itemKey="deep" accessibilityLabel="Deep folder">
      <KiTreeItem itemKey="deep/leaf">File</KiTreeItem>
    </KiTreeItem>
  );
  for (let i = 14; i > 0; i--)
    branch = (
      <KiTreeItem expanded itemKey={String(i)}>
        Folder {i}
        {branch}
      </KiTreeItem>
    );
  await renderNavigation(<KiTree>{branch}</KiTree>, [tree]);
  const row = screen.getByRole('button', { name: 'Deep folder' });
  const box = row.parent;
  const root = screen.getByLabelText('Tree').parent;
  if (!box?.parent || !root) throw new Error('Expected the tree and its branch');
  await fireEvent(root, 'layout', { nativeEvent: { layout: { width: 320, height: 900 } } });
  const disclosure = first(box.queryAll(({ props }) => props.accessibilityLabel === 'Expand'));
  const indent = Number(styles(box.parent).marginStart);
  expect(row.props.accessibilityValue).toEqual({ text: 'Level 15' });
  expect(styles(disclosure)).toMatchObject({ minWidth: 44, minHeight: 44 });
  expect(styles(row)).toMatchObject({ minWidth: 44, minHeight: 44 });
  const insets = 2 * (Number(styles(root).padding) + Number(styles(root).borderWidth));
  expect(indent + 88 + insets).toBeLessThanOrEqual(320);
});

it('S23 uses the same indicator-to-label gap as the standard checkbox', async () => {
  await renderNavigation(
    <>
      <KiTree selection="multiple">
        <KiTreeItem itemKey="one">Tree choice</KiTreeItem>
      </KiTree>
      <KiCheckbox>Separate choice</KiCheckbox>
    </>,
    [tree, checkbox],
  );
  const treeChoice = screen.getByRole('checkbox', { name: 'Tree choice' });
  const separate = screen.getByRole('checkbox', { name: 'Separate choice' });
  expect(Number(styles(separate).gap)).toBeGreaterThan(0);
  expect(styles(treeChoice).gap).toBe(styles(separate).gap);
});
