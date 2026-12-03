// @spec:285-react-native-navigation-composites

import { KiTree } from '@kimen/react-native/ki-tree';
import { KiTreeItem } from '@kimen/react-native/ki-tree-item';

import { tokens as tree } from '@kimen/react-native/theme/onmars/ki-tree';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { renderNavigation } from './navigation-support.js';

it('S4 expands a branch from its accessibility action while leaving selection unchanged', async () => {
  const selected = jest.fn();
  await renderNavigation(
    <KiTree onKiSelectionChange={selected}>
      <KiTreeItem itemKey="src" accessibilityLabel="src">
        src<KiTreeItem itemKey="src/index">index</KiTreeItem>
      </KiTreeItem>
    </KiTree>,
    [tree],
  );
  const row = screen.getByRole('button', { name: 'src' });
  expect(row.props.accessibilityActions).toEqual([
    { name: 'expand', label: 'Expand' },
    { name: 'select', label: 'Select' },
  ]);
  await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
  expect(screen.getByText('index')).toBeOnTheScreen();
  expect(selected).not.toHaveBeenCalled();
});
