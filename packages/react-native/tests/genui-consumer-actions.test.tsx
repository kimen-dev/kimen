// @spec:311-native-genui-consumer-entries
import { expect, it, jest } from '@jest/globals';
import { act } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiStreamView, KiGenUiView } from '@kimen/react-native/genui';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { DeliveryCard, options, registration, tag } from './fixtures/genui-consumer.js';
import { renderThemed, themed } from './support.js';

const root = { component: tag, id: 'delivery', props: { heading: 'Delivery' }, action: 'confirm' };
const groups = [badge];

it('S5 accepts a deferred callback after an unrelated streamed sibling mounts', async () => {
  const view = jest.fn(DeliveryCard);
  const registry = { [tag]: { ...registration, component: view } };
  const stream = createGenUiStream({ ...options, registry, actions: ['confirm'] });
  const onAction = jest.fn();
  expect(stream.push(root).ok).toBe(true);
  await renderThemed(<KiGenUiStreamView stream={stream} onAction={onAction} />, { groups });
  const confirm = view.mock.lastCall?.[0].onConfirm;
  expect(confirm).toBeDefined();
  await act(() => {
    expect(stream.push({ component: tag, props: { heading: 'Pickup' } }).ok).toBe(true);
  });
  await act(() => {
    confirm?.({ quantity: 2 });
  });
  expect(onAction).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'confirm', path: 'stream[0]', data: { quantity: 2 } }),
  );
});

it('S5 retires a deferred callback when its action is rebound or its view is removed', async () => {
  const view = jest.fn(DeliveryCard);
  const settings = { ...options, registry: { [tag]: { ...registration, component: view } } };
  const onAction = jest.fn();
  const surface = (action: string, id = root.id) => (
    <KiGenUiView
      options={settings}
      spec={{ version: 1, actions: ['confirm', 'cancel'], root: { ...root, action, id } }}
      onAction={onAction}
    />
  );
  const rendered = await renderThemed(surface('confirm'), { groups });
  const confirm = view.mock.lastCall?.[0].onConfirm;
  expect(confirm).toBeDefined();
  await rendered.rerender(themed(surface('cancel'), { groups }));
  await rendered.rerender(themed(surface('confirm'), { groups }));
  confirm?.({ quantity: 2 });
  expect(onAction).not.toHaveBeenCalled();

  const active = view.mock.lastCall?.[0].onConfirm;
  await rendered.rerender(themed(surface('confirm', 'new-delivery'), { groups }));
  active?.({ quantity: 2 });
  expect(onAction).not.toHaveBeenCalled();
});
