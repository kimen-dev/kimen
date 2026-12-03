// @spec:279-react-native-display-content
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { KiStat } from '@kimen/react-native/ki-stat';
import { tokens } from '@kimen/react-native/theme/onmars/ki-stat';
import { renderThemed } from './support.js';

it('S9 includes the directional words and comparison period in one summary', async () => {
  await renderThemed(
    <KiStat label="Latency" value={12} unit="ms" delta={-3} deltaLabel="from last week" />,
    { groups: [tokens] },
  );
  expect(screen.getAllByLabelText('Latency, 12 ms, down 3 ms from last week')).toHaveLength(1);
  expect(screen.queryByRole('image')).toBeNull();
});
