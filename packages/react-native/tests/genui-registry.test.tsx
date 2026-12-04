// @spec:294-react-native-genui-renderer
import { expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiStreamView, KiGenUiView } from '@kimen/react-native/genui';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { KiCard } from '@kimen/react-native/ki-card';
import { renderThemed } from './support.js';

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
