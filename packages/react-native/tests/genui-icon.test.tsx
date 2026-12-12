// @spec:069-ki-icon
// @native:ki-icon
import { expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { TestGenUiView as KiGenUiView } from './genui-support.js';
import '@kimen/react-native/icons/circle-check';
import '@kimen/react-native/icons/house';
import '@kimen/react-native/icons/triangle-alert';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as emptyState } from '@kimen/react-native/theme/onmars/ki-empty-state';
import { tokens as iconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { renderThemed, svgHost, themed } from './support.js';

const icon = (name: string) => ({ component: 'ki-icon', props: { name } });
const options = { icons: ['circle-check'] };

it('S6 rejects an unknown or unselected glyph before drawing it', async () => {
  const onDiagnostic = jest.fn();
  await render(
    <KiGenUiView
      spec={{ version: 1, root: icon('missing-glyph') }}
      options={options}
      onDiagnostic={onDiagnostic}
    />,
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic.mock.lastCall?.[0]).toMatchObject({
    rule: 'unavailable-icon',
    value: 'missing-glyph',
  });
});

it('S11 keeps guarded icons passive', async () => {
  const onDiagnostic = jest.fn();
  await render(
    <KiGenUiView
      spec={{ version: 1, actions: ['pick'], root: { ...icon('circle-check'), action: 'pick' } }}
      options={options}
      onDiagnostic={onDiagnostic}
    />,
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic.mock.lastCall?.[0]).toMatchObject({ rule: 'action-not-allowed' });
});

it('S14 only offers a registered glyph when the host also selects it', async () => {
  const onDiagnostic = jest.fn();
  await renderThemed(
    <KiGenUiView
      spec={{ version: 1, root: icon('circle-check') }}
      options={options}
      onDiagnostic={onDiagnostic}
    />,
  );
  expect(svgHost()).toBeTruthy();
  expect(onDiagnostic).not.toHaveBeenCalled();
  await render(
    <KiGenUiView spec={{ version: 1, root: icon('circle-check') }} onDiagnostic={onDiagnostic} />,
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic.mock.lastCall?.[0]).toMatchObject({
    rule: 'unavailable-icon',
    value: 'circle-check',
  });
});

it('S18 keeps the host selection when the app registers another glyph', async () => {
  const onDiagnostic = jest.fn();
  // The house glyph is registered by this file's import, but the host selects only circle-check.
  await render(
    <KiGenUiView
      spec={{ version: 1, root: icon('house') }}
      options={options}
      onDiagnostic={onDiagnostic}
    />,
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic.mock.lastCall?.[0]).toMatchObject({
    rule: 'unavailable-icon',
    value: 'house',
  });
});

it('S14 accepts an offered component icon-name independently of a realm-wide selection', async () => {
  const key = Symbol.for('kimen.spec-icons.v1');
  const previous = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: new Set(['triangle-alert']),
  });
  try {
    const onDiagnostic = jest.fn();
    const make = (name: string) => (
      <KiGenUiView
        options={options}
        spec={{
          version: 1,
          root: { component: 'ki-empty-state', props: { heading: 'Ready', 'icon-name': name } },
        }}
        onDiagnostic={onDiagnostic}
      />
    );
    const groups = [emptyState, card, iconTokens];
    const result = await renderThemed(make('circle-check'), { groups });
    expect(screen.getByText('Ready')).toBeVisible();
    expect(svgHost()).toBeTruthy();
    expect(onDiagnostic).not.toHaveBeenCalled();
    await result.rerender(themed(make('triangle-alert'), { groups }));
    expect(onDiagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        rule: 'unavailable-icon',
        path: 'root.props.icon-name',
        value: 'triangle-alert',
      }),
    );
  } finally {
    if (previous) Object.defineProperty(globalThis, key, previous);
    else Reflect.deleteProperty(globalThis, key);
  }
});
