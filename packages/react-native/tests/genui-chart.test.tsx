// @spec:294-react-native-genui-renderer
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { TestGenUiView as KiGenUiView } from './genui-support.js';
import { tokens as chart } from '@kimen/react-native/theme/onmars/ki-chart';
import { chartSpec } from '../../catalog/tests/fixtures/guarded-specs.js';
import { renderThemed } from './support.js';

it('S1 exposes the row in the same serialized chart fixture as web', async () => {
  await renderThemed(<KiGenUiView spec={chartSpec()} />, { groups: [chart] });
  await fireEvent.press(screen.getByRole('button', { name: 'View data' }));
  expect(screen.getByRole('button', { name: /April.*revenue.*52/i })).toBeVisible();
});
