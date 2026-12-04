// @spec:294-react-native-genui-renderer
import { expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { TestGenUiView as KiGenUiView } from './genui-support.js';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { themed } from './support.js';

it('S1 withdraws a superseded draft while the keyed input stays mounted', async () => {
  const groups = [input];
  const view = (value: string) =>
    themed(
      <KiGenUiView
        spec={{
          version: 1,
          root: {
            component: 'ki-input',
            id: 'keyed',
            props: { label: 'Message', value },
          },
        }}
      />,
      { groups },
    );
  const result = await render(view('original'));
  const field = screen.getByLabelText('Message');
  await fireEvent.changeText(field, 'draft');
  expect(screen.getByDisplayValue('draft')).toBe(field);
  await result.rerender(view('replacement'));
  expect(screen.getByDisplayValue('replacement')).toBe(field);
  await result.rerender(view('original'));
  expect(screen.getByDisplayValue('original')).toBe(field);
});
