// @spec:294-react-native-genui-renderer
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { TestGenUiView as KiGenUiView } from './genui-support.js';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as dialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as tooltip } from '@kimen/react-native/theme/onmars/ki-tooltip';
import { messageGroups } from './message-support.js';
import { announce, reducedMotionTheme, renderThemed, themed } from './support.js';

it('S6 paints supported dialog footer text inside native text', async () => {
  const spec = {
    version: 1,
    root: {
      component: 'ki-dialog',
      props: { open: true, heading: 'Review' },
      slots: { footer: ['Footer message'] },
    },
  };
  await renderThemed(<KiGenUiView spec={spec} />, {
    groups: [dialog],
    theme: reducedMotionTheme,
  });
  expect(screen.getByText('Footer message')).toBeOnTheScreen();
});

it('S6 paints supported icon button counter text inside native text', async () => {
  const spec = {
    version: 1,
    root: {
      component: 'ki-icon-button',
      props: { label: 'Inbox, two unread' },
      slots: { counter: ['2'] },
    },
  };
  await renderThemed(<KiGenUiView spec={spec} />, { groups: [button, iconButton, spinner] });
  expect(screen.getByText('2', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S6 rejects component content in a text-only Markdown slot before mounting', async () => {
  const spec = {
    version: 1,
    root: {
      component: 'ki-markdown',
      slots: { '': ['Markdown', { component: 'ki-badge' }] },
    },
  };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} onDiagnostic={onDiagnostic} />, {
    groups: [markdown, checkbox, badge],
  });
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({
      rule: 'unsupported-native-slot-content',
      path: 'root.slots.[1]',
    }),
  );
});

it('S6 rejects a second tooltip trigger before mounting either trigger', async () => {
  const trigger = (label: string) => ({ component: 'ki-button', slots: { '': [label] } });
  const spec = {
    version: 1,
    root: {
      component: 'ki-tooltip',
      props: { label: 'Details' },
      slots: { '': [trigger('Open'), trigger('Other')] },
    },
  };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} onDiagnostic={onDiagnostic} />, {
    groups: [button, spinner, tooltip],
  });
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({
      rule: 'unsupported-native-slot-content',
      path: 'root.slots.[1]',
    }),
  );
});

it('S6 keeps canonical messages readable when a GenUI conversation reply completes', async () => {
  const spoken = announce();
  const reply = (streaming: boolean, text: string) => (
    <KiGenUiView
      spec={{
        version: 1,
        root: {
          component: 'ki-conversation',
          slots: {
            '': [
              {
                id: 'release',
                component: 'ki-message',
                props: { streaming },
                slots: { '': [text] },
              },
            ],
          },
        },
      }}
    />
  );
  const view = await renderThemed(reply(true, 'Build'), { groups: messageGroups });
  expect(screen.getByText('Build')).toBeOnTheScreen();
  await view.rerender(themed(reply(false, 'Build ready'), { groups: messageGroups }));
  expect(screen.getByText('Build ready')).toBeOnTheScreen();
  expect(spoken.mock.calls).toEqual([['Assistant said. Build ready', { queue: true }]]);
});
