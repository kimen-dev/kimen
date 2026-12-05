// @spec:032-catalog-registration
import { expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiStreamView, KiGenUiView } from '@kimen/react-native/genui';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { options, tag } from './fixtures/genui-consumer.js';
import { renderThemed } from './support.js';

const root = {
  component: tag,
  props: { heading: 'Delivery window', destination: 'https://docs.example/delivery' },
};
const groups = [badge];

it('S13 renders a registered native view with its declared prop', async () => {
  await renderThemed(<KiGenUiView spec={{ version: 1, root }} options={options} />, { groups });
  expect(screen.getByRole('header', { name: 'Delivery window' })).toBeVisible();
});

it('S16 attaches a registered view only after a validated subtree is pushed', async () => {
  const stream = createGenUiStream(options);
  await renderThemed(<KiGenUiStreamView stream={stream} />, { groups });
  expect(screen.toJSON()).toBeNull();
  await act(() => {
    expect(stream.push(root).ok).toBe(true);
  });
  expect(screen.getByRole('header', { name: 'Delivery window' })).toBeVisible();
});

it.each([
  ['S11', 'unknown-prop', { ...root, props: { ...root.props, unexpected: 'extra' } }],
  ['S12', 'unknown-component', { ...root, component: 'example-invoice' }],
  ['S14', 'url-scheme', { ...root, props: { ...root.props, destination: 'javascript:example()' } }],
  ['S18', 'missing-required-prop', { component: tag }],
])('%s applies the registered catalog constraint (%s)', (_, rule, invalid) => {
  expect(createGenUiStream(options).push(invalid)).toMatchObject({
    ok: false,
    diagnostics: expect.arrayContaining([expect.objectContaining({ rule })]),
  });
});

it('S15 rejects a complete replacement with an unsupported catalog schema', async () => {
  const onDiagnostic = jest.fn();
  await renderThemed(
    <KiGenUiView
      spec={{ version: 1, root, catalogSchemaVersion: '999.0.0' }}
      options={options}
      onDiagnostic={onDiagnostic}
    />,
    { groups },
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ rule: 'unsupported-version' }),
  );
});
