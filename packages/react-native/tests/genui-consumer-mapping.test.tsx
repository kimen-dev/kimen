// @spec:311-native-genui-consumer-entries
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiView } from '@kimen/react-native/genui';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { options, registration, tag } from './fixtures/genui-consumer.js';
import { renderThemed } from './support.js';

it.each(['hidden', 'inherited'])('S3 rejects a %s event mapping on both surfaces', async (kind) => {
  const events: Record<string, string> = {};
  if (kind === 'hidden') Object.defineProperty(events, 'delivery-confirm', { value: 'onConfirm' });
  else Object.setPrototypeOf(events, { 'delivery-confirm': 'onConfirm' });
  const settings = {
    ...options,
    registry: { [tag]: { ...registration, consumer: { ...registration.consumer, events } } },
  };
  const root = { component: tag, props: { heading: 'Delivery' }, action: 'confirm' };
  const actions = ['confirm'];
  const onDiagnostic = jest.fn();
  await renderThemed(
    <KiGenUiView
      spec={{ version: 1, actions, root }}
      options={settings}
      onDiagnostic={onDiagnostic}
    />,
    { groups: [badge] },
  );
  const rejection = expect.objectContaining({
    rule: 'incompatible-native-registration',
    value: tag,
    message: expect.stringContaining('delivery-confirm'),
  });
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(rejection);
  expect(createGenUiStream({ ...settings, actions }).push(root)).toMatchObject({
    ok: false,
    diagnostics: [rejection],
  });
});
