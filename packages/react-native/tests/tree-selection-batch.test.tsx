// @native:ki-tree
// @native:ki-tree-item
// @spec:122-ki-tree
import { KiTree } from '@kimen/react-native/ki-tree';
import { KiTreeItem } from '@kimen/react-native/ki-tree-item';
import { tokens as tree } from '@kimen/react-native/theme/onmars/ki-tree';
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { state } from './support.js';

it('S3 keeps a child override in the same authored cascade', async () => {
  const treeView = (branch: boolean, child: boolean) => (
    <KiTree selection="multiple">
      <KiTreeItem itemKey="src" expanded selected={branch}>
        Source
        <KiTreeItem itemKey="src/a" selected={child}>
          a.ts
        </KiTreeItem>
        <KiTreeItem itemKey="src/b">b.ts</KiTreeItem>
      </KiTreeItem>
    </KiTree>
  );
  const view = await renderNavigation(treeView(false, true), [tree]);
  expect(state(screen.getByRole('checkbox', { name: 'Source' })).checked).toBe('mixed');
  await view.rerender(navigationThemed(treeView(true, false), [tree]));
  expect(state(screen.getByRole('checkbox', { name: 'Source' })).checked).toBe('mixed');
  expect(screen.getByRole('checkbox', { name: 'a.ts' })).not.toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'b.ts' })).toBeChecked();
});
