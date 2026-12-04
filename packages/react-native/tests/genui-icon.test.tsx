// @spec:069-ki-icon
// @native:ki-icon
import { expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { KiGenUiView } from '@kimen/react-native/genui';
import '@kimen/react-native/icons/circle-check';
import { renderThemed, svgHost } from './support.js';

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
