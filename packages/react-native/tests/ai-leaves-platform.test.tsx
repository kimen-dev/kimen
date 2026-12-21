// @spec:286-react-native-ai-leaves
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { KiCheckpoint } from '@kimen/react-native/ki-checkpoint';
import { KiCodeBlock } from '@kimen/react-native/ki-code-block';
import { KiContextMeter } from '@kimen/react-native/ki-context-meter';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import { KiPlanStep } from '@kimen/react-native/ki-plan-step';
import { KiSource } from '@kimen/react-native/ki-source';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as checkpoint } from '@kimen/react-native/theme/onmars/ki-checkpoint';
import { tokens as code } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as meter } from '@kimen/react-native/theme/onmars/ki-context-meter';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-plan-step';
import { tokens as source } from '@kimen/react-native/theme/onmars/ki-source';
import { tokens as sources } from '@kimen/react-native/theme/onmars/ki-sources';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { first, hosts, renderThemed, styles } from './support.js';
import { KiToolCall } from '@kimen/react-native/ki-tool-call';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as toolCall } from '@kimen/react-native/theme/onmars/ki-tool-call';

const base = [button, icon, spinner];

it('S1 writes the exact payload through the host clipboard callback', async () => {
  const writeClipboard = jest.fn<(value: string) => void>();
  const onKiCopy = jest.fn();
  await renderThemed(
    <KiCopyButton value="invite token" writeClipboard={writeClipboard} onKiCopy={onKiCopy} />,
    { groups: [...base, copy] },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy' }));
  expect(writeClipboard.mock.calls).toEqual([['invite token']]);
  expect(onKiCopy.mock.calls).toEqual([[{ value: 'invite token' }]]);
});

it('S2 reports one copy failure when the application supplies no writer', async () => {
  const onKiCopyError = jest.fn();
  await renderThemed(<KiCodeBlock onKiCopyError={onKiCopyError}>source</KiCodeBlock>, {
    groups: [...base, copy, code],
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
  expect(onKiCopyError).toHaveBeenCalledTimes(1);
});

it('S3 opens the named usage breakdown inline', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(
    <KiContextMeter used={10} max={100} segments={[{ label: 'Files', value: 10 }]} />,
    {
      groups: [meter],
    },
  );
  const button = screen.getByRole('button', { name: 'Context used: 10%' });
  expect(button.props.accessibilityActions).toEqual([{ name: 'expand' }]);
  await fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
  expect(button.props.accessibilityState).toMatchObject({ expanded: true });
  expect(screen.getByRole('header', { name: 'Context window' })).toBeOnTheScreen();
  expect(screen.getByText('Files')).toBeOnTheScreen();
  expect(screen.getByText('Free')).toBeOnTheScreen();
});

it('S4 confirms restoration through the host and closes the decision', async () => {
  const onKiRestore = jest.fn();
  await renderThemed(
    <KiCheckpoint label="Before edits" checkpointId="c42" restorable onKiRestore={onKiRestore} />,
    {
      groups: [...base, checkpoint],
    },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Restore' }));
  const [, confirm] = screen.getAllByRole('button', { name: 'Restore' });
  if (!confirm) throw new Error('Expected the confirmation action');
  await fireEvent.press(confirm);
  expect(onKiRestore.mock.calls).toEqual([[{ id: 'c42' }]]);
  expect(screen.queryByText('Restore this checkpoint?')).toBeNull();
});

it('S5 routes a native source through the application router', async () => {
  const onNavigate = jest.fn();
  await renderThemed(<KiSource sourceTitle="Study" href="/studies/42" />, {
    groups: [source, sources],
    onNavigate,
  });
  await fireEvent.press(screen.getByRole('link', { name: 'Study' }));
  expect(onNavigate.mock.calls).toEqual([['/studies/42']]);
});

it('S6 exposes a plan step’s detail only after native disclosure', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(<KiPlanStep text="Read" detail="Check the inputs" />, {
    groups: [...base, step],
  });
  const button = screen.getByRole('button', { name: 'Read To do' });
  expect(screen.queryByText('Check the inputs')).toBeNull();
  expect(button.props.accessibilityActions).toEqual([{ name: 'expand' }]);
  await fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
  expect(button.props.accessibilityState).toMatchObject({ expanded: true });
  expect(screen.getByText('Check the inputs')).toBeOnTheScreen();
});

it('S9 gives each payload one matching code surface and shows the status as a badge', async () => {
  await renderThemed(
    <KiToolCall
      name="search_docs"
      status="done"
      open
      input={
        <KiCodeBlock language="json" copyable={false} testID="input-code">
          {'{"query": "Validation"}'}
        </KiCodeBlock>
      }
      output="[]"
    />,
    {
      groups: [button, icon, iconButton, spinner, toolCall, badge, code],
      tokens: { 'ki-tool-call-code-bg': '#e5e9f0' },
    },
  );
  const badgeTheme = badge.select({});
  const frames = hosts('View').filter((node) => styles(node).backgroundColor === '#e5e9f0');
  const input = screen.getByTestId('input-code');
  expect(frames).toHaveLength(2);
  expect(frames).toContain(input);
  const output = first(frames.filter((node) => node !== input));
  expect(within(output).getByText('[]')).toBeOnTheScreen();
  expect(input.queryAll((node) => node !== input && frames.includes(node))).toHaveLength(0);
  const pill = hosts('View').filter(
    (node) => styles(node).backgroundColor === badgeTheme['ki-badge-success-bg'],
  );
  expect(pill).toHaveLength(1);
});
