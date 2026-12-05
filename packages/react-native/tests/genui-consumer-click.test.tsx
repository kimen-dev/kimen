// @spec:311-native-genui-consumer-entries
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiStreamView, KiGenUiView } from '@kimen/react-native/genui';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { createCatalog } from '../../catalog/dist/register.js';
import { definition, options, registration, tag } from './fixtures/genui-consumer.js';
import { renderThemed } from './support.js';

const registered = createCatalog({
  components: { [tag]: { ...definition, events: {}, actionDetails: {} } },
});
if (!registered.ok) throw new Error(JSON.stringify(registered.issues));
const catalogEntry = registered.catalog.components[tag];
if (!catalogEntry) throw new Error('Missing delivery catalog entry.');
const settings = {
  ...options,
  catalog: registered.catalog,
  registry: {
    [tag]: {
      ...registration,
      consumer: { ...registration.consumer, catalogEntry, events: { click: 'onConfirm' } },
    },
  },
};
const actions = ['confirm'];
const root = {
  component: tag,
  props: { heading: 'Delivery' },
  slots: { label: ['Confirm delivery'] },
  action: 'confirm',
};

it.each(['complete', 'streamed'])('S10 maps implicit click on a %s surface', async (mode) => {
  const onAction = jest.fn();
  const stream = createGenUiStream({ ...settings, actions });
  const surface =
    mode === 'complete' ? (
      <KiGenUiView options={settings} spec={{ version: 1, actions, root }} onAction={onAction} />
    ) : (
      <KiGenUiStreamView stream={stream} onAction={onAction} />
    );
  if (mode === 'streamed') expect(stream.push(root).ok).toBe(true);
  await renderThemed(surface, { groups: [badge] });
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm delivery' }));
  expect(onAction).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'confirm', data: { heading: 'Delivery' } }),
  );
});

it('S10 keeps implicit click unavailable in per-event bindings', () => {
  const stream = createGenUiStream({ ...settings, actions });
  expect(stream.push({ ...root, action: { click: 'confirm' } })).toMatchObject({
    ok: false,
    diagnostics: [expect.objectContaining({ rule: 'undeclared-event', value: 'click' })],
  });
});
