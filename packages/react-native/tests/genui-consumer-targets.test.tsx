// @spec:311-native-genui-consumer-entries
import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { DeliverySurface, tag } from './fixtures/genui-consumer.js';

it.each([{}, { label: [] }])(
  'S5 names and sizes a confirmation with missing or empty slot text (%j)',
  async (slots) => {
    await render(
      <DeliverySurface
        spec={{ version: 1, root: { component: tag, props: { heading: 'Delivery' }, slots } }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Confirm delivery' })).toHaveStyle({
      minHeight: 44,
      minWidth: 44,
    });
    expect(screen.getByText('Confirm delivery')).toHaveProp('allowFontScaling', true);
  },
);
