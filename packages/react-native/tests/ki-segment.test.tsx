// @native:ki-segment
// @spec:082-ki-segmented-control

import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiSegment } from '@kimen/react-native/ki-segment';
import { KiSegmentedControl } from '@kimen/react-native/ki-segmented-control';
import { tokens } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { renderThemed, styles } from './support.js';

it('S5 S11 S15 S17 names the icon-only option and keeps the label scalable', async () => {
  await renderThemed(
    <KiSegmentedControl label="View" size="xs">
      <KiSegment value="grid" accessibleLabel="Grid" start={<Text>◆</Text>} />
      <KiSegment value="long">A choice with a long label</KiSegment>
    </KiSegmentedControl>,
    { groups: [tokens] },
  );
  const grid = screen.getByRole('radio', { name: 'Grid' });
  expect(styles(grid)).toMatchObject({ minWidth: 44, minHeight: 44 });
  expect(styles(grid).borderColor).toBeDefined();
  expect(screen.getByText('A choice with a long label').props.numberOfLines).toBeUndefined();
});
