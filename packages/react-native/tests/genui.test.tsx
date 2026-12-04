// @spec:294-react-native-genui-renderer
import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { TestGenUiView as KiGenUiView } from './genui-support.js';
import { nativeGenUiTags } from '@kimen/react-native/genui-inventory';
import '@kimen/react-native/icons/circle-check';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { payAction, payButton } from '../../catalog/tests/fixtures/guarded-specs.js';
import { renderThemed, themed } from './support.js';

const groups = [card, link, button, spinner, input];

it('S1 keeps the same input and its edit across a keyed replacement', async () => {
  const email = { component: 'ki-input', id: 'email', props: { label: 'Email' } };
  const tree = (children: unknown[]) => ({
    version: 1,
    root: { component: 'ki-card', slots: { '': children } },
  });
  const result = await renderThemed(<KiGenUiView spec={tree([email])} />, { groups });
  const field = screen.getByLabelText('Email');
  await fireEvent.changeText(field, 'hello');
  await result.rerender(themed(<KiGenUiView spec={tree(['New sibling', email])} />, { groups }));
  expect(screen.getByLabelText('Email')).toBe(field);
  expect(screen.getByDisplayValue('hello')).toBe(field);
});

it('S2 clears the existing surface on a valid catalog tag without a native view', async () => {
  const onDiagnostic = jest.fn();
  const result = await renderThemed(
    <KiGenUiView spec={payButton()} onDiagnostic={onDiagnostic} />,
    { groups },
  );
  await result.rerender(
    themed(
      <KiGenUiView
        spec={{ version: 1, root: { component: 'ki-card', slots: { '': [{ component: 'div' }] } } }}
        onDiagnostic={onDiagnostic}
      />,
      { groups },
    ),
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic.mock.lastCall?.[0]).toMatchObject({
    rule: 'unsupported-native-tag',
    path: 'root.slots.[0].component',
    value: 'div',
  });
});

it('S3 publishes the closed catalog inventory independently of the view', () => {
  expect(nativeGenUiTags).toEqual(expect.arrayContaining(['ki-button', 'ki-icon']));
  expect(nativeGenUiTags).not.toContain('ki-data-table');
  expect(nativeGenUiTags).not.toContain('div');
});

it('S4 rejects the tree when a component-internal glyph was not offered', async () => {
  const onDiagnostic = jest.fn();
  await render(
    <KiGenUiView
      options={{ icons: ['circle-check'] }}
      onDiagnostic={onDiagnostic}
      spec={{
        version: 1,
        root: {
          component: 'ki-card',
          slots: {
            '': [
              { component: 'ki-icon', props: { name: 'circle-check' } },
              { component: 'ki-icon', props: { name: 'triangle-alert' } },
            ],
          },
        },
      }}
    />,
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic.mock.lastCall?.[0]).toMatchObject({
    rule: 'unavailable-icon',
    path: 'root.slots.[1].props.name',
    value: 'triangle-alert',
  });
});

it('S5 dispatches once from the native accessibility activation', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const onAction = jest.fn();
  await renderThemed(<KiGenUiView spec={payButton()} onAction={onAction} />, { groups });
  await fireEvent(screen.getByRole('button', { name: 'Pay now' }), 'accessibilityTap');
  expect(onAction.mock.calls).toEqual([[payAction]]);
});
