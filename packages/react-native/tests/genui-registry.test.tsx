// @spec:294-react-native-genui-renderer
import { expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiStreamView, KiGenUiView } from '@kimen/react-native/genui';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiButtonGroup } from '@kimen/react-native/ki-button-group';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as buttonGroup } from '@kimen/react-native/theme/onmars/ki-button-group';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { KiCard } from '@kimen/react-native/ki-card';
import { KiRadio } from '@kimen/react-native/ki-radio';
import type { KiRadioProps } from '@kimen/react-native/ki-radio';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { tokens as radio } from '@kimen/react-native/theme/onmars/ki-radio';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { first, renderThemed, styles } from './support.js';

it('S7 renders the surface’s registered view for an offered tag', async () => {
  const Badge = () => <KiBadge>From this surface</KiBadge>;
  const options = {
    registry: { 'ki-badge': { component: Badge, themeGroups: ['ki-badge'] as const } },
  };
  await renderThemed(
    <KiGenUiView spec={{ version: 1, root: { component: 'ki-badge' } }} options={options} />,
    { groups: [badge] },
  );
  expect(screen.getByText('From this surface')).toBeVisible();
});

it('S7 joins canonical buttons offered by a surface with only the used theme groups', async () => {
  const options = {
    registry: {
      'ki-button-group': { component: KiButtonGroup, themeGroups: ['ki-button-group'] as const },
      'ki-button': { component: KiButton, themeGroups: ['ki-button', 'ki-spinner'] as const },
    },
  };
  const spec = {
    version: 1,
    root: {
      component: 'ki-button-group',
      props: { label: 'Editing', attached: true },
      slots: {
        '': [
          { component: 'ki-button', props: { variant: 'primary' }, slots: { '': ['Undo'] } },
          { component: 'ki-button', slots: { '': ['Redo'] } },
        ],
      },
    },
  };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} options={options} onDiagnostic={onDiagnostic} />, {
    groups: [button, buttonGroup, spinner],
  });
  const undo = screen.getByRole('button', { name: 'Undo' });
  const redo = screen.getByRole('button', { name: 'Redo' });
  const undoPaint = styles(first(undo.children.filter((child) => typeof child !== 'string')));
  const redoPaint = styles(first(redo.children.filter((child) => typeof child !== 'string')));
  expect(onDiagnostic).not.toHaveBeenCalled();
  expect(undoPaint.borderTopEndRadius).toBe(0);
  expect(redoPaint.borderTopStartRadius).toBe(0);
  expect(redoPaint.backgroundColor).toBe(undoPaint.backgroundColor);
});

it.each([false, true])('S9 guards a nested radio registration (wrapped: %s)', async (wrapped) => {
  const WrappedRadio = (props: KiRadioProps) => <KiRadio {...props} />;
  const options = {
    registry: {
      'ki-card': { component: KiCard, themeGroups: ['ki-card', 'ki-link'] as const },
      'ki-radio-group': { component: KiRadioGroup, themeGroups: ['ki-radio-group'] as const },
      'ki-radio': {
        component: wrapped ? WrappedRadio : KiRadio,
        themeGroups: ['ki-radio'] as const,
      },
    },
  };
  const spec = {
    version: 1,
    root: {
      component: 'ki-card',
      slots: {
        '': [
          {
            component: 'ki-radio-group',
            props: { label: 'Region' },
            slots: {
              '': [{ component: 'ki-radio', props: { value: 'eu' }, slots: { '': ['Europe'] } }],
            },
          },
        ],
      },
    },
  };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} options={options} onDiagnostic={onDiagnostic} />, {
    groups: [card, link, radio, radioGroup],
  });
  if (wrapped) {
    expect(onDiagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        rule: 'incompatible-native-registration',
        path: 'root.slots.[0].slots.[0].component',
        value: 'ki-radio',
      }),
    );
    expect(screen.toJSON()).toBeNull();
  } else {
    expect(screen.getByRole('radio', { name: 'Europe' })).toBeVisible();
    expect(onDiagnostic).not.toHaveBeenCalled();
  }
});

it('S7 rejects an unregistered component even when its theme is available', async () => {
  const options = {
    icons: [],
    registry: { 'ki-card': { component: KiCard, themeGroups: ['ki-card'] as const } },
  };
  const spec = { version: 1, root: { component: 'ki-badge', slots: { '': ['Badge'] } } };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} options={options} onDiagnostic={onDiagnostic} />, {
    groups: [card, badge],
  });
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({
      rule: 'unsupported-native-tag',
      path: 'root.component',
      value: 'ki-badge',
    }),
  );
});

it('S8 reports a missing registered theme group before the native component runs', async () => {
  const options = {
    icons: [],
    registry: { 'ki-badge': { component: KiBadge, themeGroups: ['ki-badge'] as const } },
  };
  const spec = { version: 1, root: { component: 'ki-badge', slots: { '': ['Badge'] } } };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} options={options} onDiagnostic={onDiagnostic} />, {
    groups: [card],
  });
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({
      rule: 'missing-native-theme-group',
      path: 'root.component',
      value: 'ki-badge',
    }),
  );
});

it('S8 retains accepted stream content and halts a push with missing theme groups', async () => {
  const stream = createGenUiStream({
    registry: {
      'ki-card': { component: KiCard, themeGroups: ['ki-card', 'ki-link'] },
      'ki-badge': { component: KiBadge, themeGroups: ['ki-badge'] },
    },
  });
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiStreamView stream={stream} onDiagnostic={onDiagnostic} />, {
    groups: [card, link],
  });
  await act(() => {
    expect(stream.push({ component: 'ki-card', slots: { '': ['First'] } }).ok).toBe(true);
    expect(stream.push({ component: 'ki-badge' }).ok).toBe(false);
  });
  expect(screen.getByText('First')).toBeVisible();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({
      rule: 'missing-native-theme-group',
      path: 'stream[1].component',
      value: 'ki-badge',
    }),
  );
  expect(stream.push({ component: 'ki-card' }).ok).toBe(false);
});

it('S8 checks buffered subtrees before mounting the first native view', async () => {
  const stream = createGenUiStream({
    registry: { 'ki-badge': { component: KiBadge, themeGroups: ['ki-badge'] } },
  });
  expect(stream.push({ component: 'ki-badge' }).ok).toBe(true);
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiStreamView stream={stream} onDiagnostic={onDiagnostic} />, {
    groups: [card],
  });
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({
      rule: 'missing-native-theme-group',
      path: 'stream[0].component',
      value: 'ki-badge',
    }),
  );
  expect(stream.push({ component: 'ki-badge' }).ok).toBe(false);
});

it('S7 identifies the rejected stream chunk and nested registry path', () => {
  const stream = createGenUiStream({
    registry: { 'ki-card': { component: KiCard, themeGroups: ['ki-card', 'ki-link'] } },
  });
  expect(stream.push({ component: 'ki-card' }).ok).toBe(true);
  expect(
    stream.push({ component: 'ki-card', slots: { '': [{ component: 'ki-badge' }] } }),
  ).toMatchObject({
    ok: false,
    diagnostics: [
      {
        rule: 'unsupported-native-tag',
        value: 'ki-badge',
        path: 'stream[1].slots.[0].component',
      },
    ],
  });
});
