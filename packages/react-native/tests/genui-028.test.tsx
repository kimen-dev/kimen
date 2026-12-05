// @spec:028-guarded-renderer
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { Linking, Text } from 'react-native';

import { readHttpSource } from '#kimen-shared/sources-hostname';
import {
  invalidJoinerHost,
  numericSiblingOrigin,
  numericSiblingUrls,
  uncheckedJoinerOrigin,
} from '../../elements/browser-tests/fixtures/idna-hosts.js';

import { KiGenUiStreamView } from '@kimen/react-native/genui';
import {
  createTestGenUiStream as createGenUiStream,
  TestGenUiView as KiGenUiView,
} from './genui-support.js';
import type { ActionEvent, RenderDiagnostic } from '@kimen/react-native/genui';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as alert } from '@kimen/react-native/theme/onmars/ki-alert';
import { tokens as avatarTokens } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as toggle } from '@kimen/react-native/theme/onmars/ki-switch';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-tab';
import { tokens as tabPanel } from '@kimen/react-native/theme/onmars/ki-tab-panel';
import { tokens as tabs } from '@kimen/react-native/theme/onmars/ki-tabs';

import {
  allowedUrlOrigins,
  avatar,
  executableUrls,
  hostileMarkup,
  hostileTextSpec,
  internationalAvatarUrls,
  internationalOrigin,
  payAction,
  payButton,
  streamChunk,
  tabsSpec,
  toggleAction,
  toggleSpec,
} from '../../catalog/tests/fixtures/guarded-specs.js';
import { hosts, paint, renderThemed, state, styles, themed as themedView } from './support.js';

import { messageGroups } from './message-support.js';
import { tokens as markdownCode } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as markdownCopy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as markdownDivider } from '@kimen/react-native/theme/onmars/ki-divider';
import { tokens as markdownNote } from '@kimen/react-native/theme/onmars/ki-note';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';

const groups = [
  alert,
  avatarTokens,
  button,
  card,
  link,
  icon,
  checkbox,
  spinner,
  toggle,
  tab,
  tabPanel,
  tabs,
];
const spec = (component: string, props?: Record<string, unknown>) => ({
  version: 1,
  root: { component, props: props ?? {} },
});

it('S1 S4 matches the shared web fixture tree, variant and action report', async () => {
  const onAction = jest.fn<(event: ActionEvent) => void>();
  const onDiagnostic = jest.fn<(diagnostic: RenderDiagnostic) => void>();
  await renderThemed(
    <KiGenUiView spec={payButton()} onAction={onAction} onDiagnostic={onDiagnostic} />,
    { groups },
  );
  const panel = hosts('View').find(
    (view) => styles(view).borderRadius === card.select({ scheme: 'light' })['ki-card-radius'],
  );
  expect(panel && within(panel).getByRole('button', { name: 'Pay now' })).toBeVisible();
  expect(
    hosts('View').some(
      (view) =>
        paint(styles(view).backgroundColor) ===
        paint(button.select({ scheme: 'light' })['ki-button-primary-neutral-rest-bg']),
    ),
  ).toBe(true);
  expect(screen.getByRole('button', { name: 'Pay now' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Pay now' }));
  expect(onAction.mock.calls).toEqual([[payAction]]);
  expect(onDiagnostic).not.toHaveBeenCalled();
});

it('S6 displays the shared markup fixture as literal text', async () => {
  await renderThemed(<KiGenUiView spec={hostileTextSpec} />, { groups });
  expect(screen.getByText(hostileMarkup)).toBeVisible();
  expect(screen.queryByRole('image')).toBeNull();
});

it.each([
  ['S2', spec('iframe'), 'unknown-component'],
  ['S3', spec('ki-button', { onclick: 'alert(1)' }), 'unknown-prop'],
  [
    'S5',
    {
      ...spec('ki-button'),
      actions: ['pick'],
      root: { component: 'ki-button', action: { onPwn: 'pick' } },
    },
    'undeclared-event',
  ],
  ['S7', { version: 1, root: avatar(executableUrls[0] ?? '') }, 'url-scheme'],
  ['S7', { version: 1, root: avatar(executableUrls[1] ?? '') }, 'url-scheme'],
  [
    'S8',
    '{"version":1,"root":{"component":"ki-button","props":{"__proto__":{"polluted":true}}}}',
    'forbidden-key',
  ],
  [
    'S8',
    '{"version":1,"root":{"component":"ki-button","props":{"constructor":{"polluted":true}}}}',
    'forbidden-key',
  ],
  [
    'S8',
    '{"version":1,"root":{"component":"ki-button","props":{"prototype":{"polluted":true}}}}',
    'forbidden-key',
  ],
  [
    'S8',
    '{"version":1,"root":{"component":"ki-button","data":{"__proto__":{"polluted":true}}}}',
    'forbidden-key',
  ],
  ['S13', { ...payButton(), catalogSchemaVersion: '99.0.0' }, 'unsupported-version'],
  [
    'S19',
    {
      version: 1,
      actions: ['pick'],
      root: {
        component: 'ki-confirmation',
        action: 'pick',
        props: {
          action: 'pay',
          heading: 'Confirm',
          'approve-label': 'Approve',
          'deny-label': 'Deny',
        },
      },
    },
    'ambiguous-activation-event',
  ],
  ['S20', spec('valueOf'), 'unknown-component'],
  [
    'S20',
    { version: 1, root: { component: 'ki-card', slots: { toString: ['Unexpected'] } } },
    'unknown-slot',
  ],
  [
    'S20',
    { version: 1, root: { component: 'ki-card', slots: { hasOwnProperty: ['Unexpected'] } } },
    'unknown-slot',
  ],
  ['S20', spec('ki-badge', { isPrototypeOf: 'Unexpected' }), 'unknown-prop'],
  ['S21', spec('ki-textarea'), 'missing-required-prop'],
  ['S22', spec('ki-indicator', { count: 1000000, label: 'Position' }), 'prop-out-of-range'],
  ['S23', { version: 1, root: avatar('https://tracker.example.net/p.gif') }, 'url-origin'],
  ['S23', { version: 1, root: avatar('/avatars/ana.png') }, 'url-origin'],
  ['S23', { version: 1, root: avatar('//tracker.example.net/p.gif') }, 'url-origin'],
  ['S4', { ...payButton(), actions: [] }, 'undeclared-action'],
] as const)('%s rejects the full shared contract input with %s', async (_sid, input, rule) => {
  const onDiagnostic = jest.fn<(diagnostic: RenderDiagnostic) => void>();
  const onAction = jest.fn();
  await render(
    <KiGenUiView
      spec={input}
      options={{ allowedUrlOrigins }}
      onDiagnostic={onDiagnostic}
      onAction={onAction}
    />,
  );
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic.mock.calls.map(([diagnostic]) => diagnostic.rule)).toContain(rule);
  expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false);
  expect(onAction).not.toHaveBeenCalled();
});

it('S9 S14 applies the shared byte, depth and node boundaries exactly', async () => {
  const input = payButton();
  const maxBytes = Buffer.byteLength(JSON.stringify(input));
  const budgets = { maxDepth: 2, maxNodes: 2, maxBytes };
  const onDiagnostic = jest.fn<(diagnostic: RenderDiagnostic) => void>();
  await renderThemed(
    <KiGenUiView spec={input} options={{ budgets }} onDiagnostic={onDiagnostic} />,
    { groups },
  );
  expect(screen.getByRole('button', { name: 'Pay now' })).toBeVisible();
  const rendered = await render(
    <KiGenUiView
      spec={input}
      options={{ budgets: { ...budgets, maxBytes: maxBytes - 1 } }}
      onDiagnostic={onDiagnostic}
    />,
  );
  expect(screen.toJSON()).toBeNull();
  for (const [limited, rule] of [
    [{ maxDepth: 1 }, 'depth-budget'],
    [{ maxNodes: 1 }, 'node-count-budget'],
  ] as const) {
    await rendered.rerender(
      <KiGenUiView spec={input} options={{ budgets: limited }} onDiagnostic={onDiagnostic} />,
    );
    expect(screen.toJSON()).toBeNull();
    expect(onDiagnostic.mock.lastCall?.[0].rule).toBe(rule);
  }
  expect(onDiagnostic.mock.calls.map(([issue]) => issue.rule)).toEqual([
    'size-budget',
    'depth-budget',
    'node-count-budget',
  ]);
});

it('S10 S16 reports the rule, path and hostile value as inert text', async () => {
  const input = {
    version: 1,
    root: {
      component: 'ki-card',
      slots: { '': [spec('ki-badge').root, spec('ki-badge').root, spec(hostileMarkup).root] },
    },
  };
  const onDiagnostic = jest.fn<(diagnostic: RenderDiagnostic) => void>();
  await render(<KiGenUiView spec={input} onDiagnostic={onDiagnostic} />);
  const issue = onDiagnostic.mock.lastCall?.[0];
  expect(issue).toMatchObject({ rule: 'unknown-component', value: hostileMarkup });
  expect(issue?.path).toContain('[2]');
  await render(<Text>{issue?.value}</Text>);
  expect(screen.getByText(hostileMarkup)).toBeVisible();
  expect(screen.queryByRole('image')).toBeNull();
});

it('S11 S12 S15 implements the shared complete-subtree stream', async () => {
  const stream = createGenUiStream({
    budgets: { maxBytes: Buffer.byteLength(JSON.stringify(streamChunk)) + 5 },
  });
  await renderThemed(<KiGenUiStreamView stream={stream} />, { groups });
  await act(() => {
    expect(stream.push(streamChunk).ok).toBe(true);
  });
  expect(screen.getByText('padding text for the chunk')).toBeVisible();
  await act(() => {
    expect(stream.push(streamChunk).diagnostics[0]?.rule).toBe('size-budget');
  });
  expect(stream.push({ component: 'ki-badge' }).ok).toBe(false);

  const other = createGenUiStream();
  await renderThemed(<KiGenUiStreamView stream={other} />, { groups });
  await act(() => {
    expect(other.push(streamChunk).ok).toBe(true);
  });
  await act(() => {
    expect(other.push({ component: 'script' }).diagnostics[0]?.rule).toBe('unknown-component');
  });
  expect(other.push(streamChunk).ok).toBe(false);
  expect(screen.getAllByText('padding text for the chunk')).toHaveLength(1);
});

it.each([
  ['ki-checkbox', 'checkbox'],
  ['ki-switch', 'switch'],
] as const)('S17 %s commits and reports the same toggle data as web', async (tag, role) => {
  const onAction = jest.fn();
  await renderThemed(<KiGenUiView spec={toggleSpec(tag)} onAction={onAction} />, { groups });
  await fireEvent.press(screen.getByRole(role, { name: 'OK' }));
  expect(state(screen.getByRole(role, { name: 'OK' })).checked).toBe(true);
  expect(onAction.mock.calls).toEqual([[toggleAction]]);
});

it('S17 S18 delivers tab selection and ignores activity inside the panel', async () => {
  const onAction = jest.fn();
  await renderThemed(<KiGenUiView spec={tabsSpec()} onAction={onAction} />, { groups });
  await fireEvent.press(screen.getByText('panel a'));
  expect(onAction).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('tab', { name: 'B' }));
  expect(screen.getByText('panel b')).toBeVisible();
  expect(onAction.mock.calls).toEqual([
    [{ action: 'pick', data: { label: 'T', value: 'b' }, path: 'root' }],
  ]);
});

it('S23 accepts an allowed origin', async () => {
  const onDiagnostic = jest.fn();
  await renderThemed(
    <KiGenUiView
      spec={{ version: 1, root: avatar('https://cdn.example.com/a.png') }}
      options={{ allowedUrlOrigins }}
      onDiagnostic={onDiagnostic}
    />,
    { groups },
  );
  expect(onDiagnostic).not.toHaveBeenCalled();
  expect(screen.toJSON()).not.toBeNull();
});

it('S4 consumes a named click without also navigating to its href', async () => {
  const onAction = jest.fn();
  const onNavigate = jest.fn();
  const authored = payButton();
  const child = authored.root.slots?.['']?.[0];
  if (!child || typeof child === 'string') throw new Error('Expected the payment button.');
  const input = {
    ...authored,
    root: {
      ...authored.root,
      slots: { '': [{ ...child, props: { ...child.props, href: '/receipt' } }] },
    },
  };
  await renderThemed(<KiGenUiView spec={input} onAction={onAction} />, { groups, onNavigate });
  await fireEvent.press(screen.getByRole('link', { name: 'Pay now' }));
  expect(onAction.mock.calls).toEqual([
    [{ ...payAction, data: { ...payAction.data, href: '/receipt' } }],
  ]);
  expect(onNavigate).not.toHaveBeenCalled();
});

it('S4 coalesces held actions and drops them when a replacement removes their binding', async () => {
  jest.useFakeTimers();
  try {
    const onAction = jest.fn();
    const onDiagnostic = jest.fn();
    const options = { budgets: { maxActionBurst: 1, actionRefillMs: 200 } };
    const screenView = (input: unknown) => (
      <KiGenUiView spec={input} options={options} onAction={onAction} onDiagnostic={onDiagnostic} />
    );
    const tree = payButton();
    const result = await renderThemed(screenView(tree), { groups });
    const button = screen.getByRole('button', { name: 'Pay now' });
    await fireEvent.press(button);
    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onDiagnostic).toHaveBeenCalledTimes(1);
    expect(onDiagnostic.mock.lastCall?.[0]).toMatchObject({ rule: 'action-rate-budget' });
    await act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(onAction).toHaveBeenCalledTimes(2);
    await fireEvent.press(button);
    await result.rerender(themedView(screenView(spec('ki-card')), { groups }));
    await act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(onAction).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

it.each([
  ['https://cdn.example.com?size=2', true],
  ['HTTPS://user@CDN.example.com:0443?size=2', true],
  ['https://cdn.example.com@tracker.example.net?size=2', false],
  ['https://cdn.example.com:65536?size=2', false],
  ...internationalAvatarUrls,
  ...numericSiblingUrls.map((url) => [url, true] as const),
  ['https://نامه‌ای.example?size=2', true],
  ['https://نامه%E2%80%8Cای.example?size=2', true],
  [`https://${invalidJoinerHost}?size=2`, false],
] as const)(
  'S23 applies the origin allowlist to %s with the native URL runtime',
  async (source, allowed) => {
    const { URL: NativeURL } = jest.requireActual<{ URL: typeof URL }>(
      'react-native/Libraries/Blob/URL',
    );
    expect(new NativeURL('https://cdn.example.com?size=2').origin).toBe(
      'https://cdn.example.com?size=2',
    );
    const original = Object.getOwnPropertyDescriptor(globalThis, 'URL');
    Object.defineProperty(globalThis, 'URL', { configurable: true, value: NativeURL });
    try {
      if (source.includes(invalidJoinerHost)) expect(readHttpSource(source)).toBeUndefined();
      const onDiagnostic = jest.fn();
      await renderThemed(
        <KiGenUiView
          spec={{ version: 1, root: avatar(source) }}
          options={{
            allowedUrlOrigins: [
              ...allowedUrlOrigins,
              internationalOrigin,
              numericSiblingOrigin,
              'https://xn--mgba3gch31f060k.example',
              uncheckedJoinerOrigin,
            ],
          }}
          onDiagnostic={onDiagnostic}
        />,
        { groups },
      );
      if (allowed) {
        expect(onDiagnostic).not.toHaveBeenCalled();
        expect(screen.toJSON()).not.toBeNull();
      } else {
        expect(onDiagnostic).toHaveBeenCalledWith(
          expect.objectContaining({ rule: 'url-origin', path: 'root.props.src' }),
        );
        expect(screen.toJSON()).toBeNull();
      }
    } finally {
      if (original) Object.defineProperty(globalThis, 'URL', original);
      else Reflect.deleteProperty(globalThis, 'URL');
    }
  },
);

it('S23 scopes explicitly composed Message Markdown and keeps sibling slot text literal', async () => {
  const allowedOrigin = 'https://docs.example';
  const refused = 'https://outside.example/guide';
  const raw = `[Literal destination](${refused})`;
  const source = `[Approved guide](${allowedOrigin}/guide) [Outside guide](${refused})`;
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const onNavigate = jest.fn();
  const options = { allowedUrlOrigins: [allowedOrigin] };
  const themedOptions = {
    groups: [
      ...messageGroups,
      markdown,
      checkbox,
      link,
      markdownCode,
      markdownCopy,
      markdownDivider,
      markdownNote,
    ],
    onNavigate,
  };
  const reply = (content: string | { component: string; slots: { '': string[] } }) => ({
    version: 1,
    root: { component: 'ki-message', slots: { '': [content] } },
  });
  const view = await renderThemed(
    <KiGenUiView spec={reply(raw)} options={options} />,
    themedOptions,
  );
  expect(screen.getByText(raw)).toBeOnTheScreen();
  expect(screen.queryByRole('link')).toBeNull();

  const formatted = (text: string) => reply({ component: 'ki-markdown', slots: { '': [text] } });
  await view.rerender(
    themedView(<KiGenUiView spec={formatted(source)} options={options} />, themedOptions),
  );
  expect(screen.getByText('Outside guide')).toBeOnTheScreen();
  expect(screen.queryByRole('link', { name: 'Outside guide' })).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: 'Approved guide' }));
  expect(open.mock.calls).toEqual([[allowedOrigin + '/guide']]);
  expect(onNavigate).not.toHaveBeenCalled();

  await view.rerender(
    themedView(<KiGenUiView spec={formatted('[Local guide](/guide)')} />, themedOptions),
  );
  await fireEvent.press(screen.getByRole('link', { name: 'Local guide' }));
  expect(onNavigate.mock.calls).toEqual([['/guide']]);
  expect(open).toHaveBeenCalledTimes(1);
});
