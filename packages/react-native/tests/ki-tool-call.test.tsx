// @native:ki-tool-call
// @spec:129-ki-tool-call
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Fragment, Suspense, use, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, I18nManager, Modal, Platform, Pressable, Text, TextInput } from 'react-native';
import { hosts, renderThemed, styles, themed } from './support.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { KiToolCall } from '@kimen/react-native/ki-tool-call';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiToolCallTokens } from '@kimen/react-native/theme/onmars/ki-tool-call';

jest.mock('react-native/Libraries/Modal/Modal', () =>
  jest.requireActual('react-native/Libraries/Modal/Modal'),
);

const options = {
  groups: [KiButtonTokens, KiIconTokens, KiIconButtonTokens, KiSpinnerTokens, KiToolCallTokens],
};

const errorOverlay = () => screen.queryByTestId('error-overlay', { includeHiddenElements: true });

async function expectErrorOverlayClosed() {
  const dismissing = errorOverlay();
  if (dismissing) {
    expect(dismissing).toHaveProp('visible', false);
    await fireEvent(dismissing, 'dismiss');
  }
  expect(errorOverlay()).toBeNull();
}

it('S1 S4 S5 S8 S11 S12 S13 opens named payloads and exposes status, expansion and localized duration', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const view = await renderThemed(
    <KiToolCall
      name="search_docs"
      toolTitle="Search docs"
      status="done"
      duration={1200}
      input="query"
      output="result"
    />,
    {
      ...options,
      tokens: { 'ki-tool-call-code-bg': '#123456' },
    },
  );
  const button = screen.getByRole('button', { name: /Search docs.*search_docs.*Done.*1.2/ });
  await fireEvent(button, 'accessibilityTap');
  expect(button.props.accessibilityState).toMatchObject({ expanded: true });
  for (const text of ['Input', 'query', 'Output', 'result'])
    expect(screen.getByText(text)).toBeOnTheScreen();
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#123456')).toBe(true);
  expect(styles(button)).toMatchObject({ direction: 'rtl', minHeight: 44, minWidth: 44 });
  await view.rerender(
    themed(<KiToolCall name="search_docs" status="approval" duration={1200} />, options),
  );
  expect(screen.getByRole('button', { name: 'search_docs Needs approval' })).toBeOnTheScreen();
});

it('S2 S3 S6 S7 S14 opens automatic failures, preserves explicit collapse and sends host callbacks once', async () => {
  const onKiToolStatusChange = jest.fn();
  const onKiToolRetry = jest.fn();
  const tool = {
    name: 'deploy',
    error: 'Unavailable',
    retryable: true,
    onKiToolStatusChange,
    onKiToolRetry,
  };
  const view = await renderThemed(<KiToolCall {...tool} status="running" />, options);
  await view.rerender(themed(<KiToolCall {...tool} status="failed" />, options));
  expect(screen.getByText('Unavailable')).toBeOnTheScreen();
  expect(onKiToolStatusChange).toHaveBeenCalledTimes(1);
  expect(onKiToolStatusChange).toHaveBeenCalledWith({
    name: 'deploy',
    status: 'failed',
    label: 'Failed',
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onKiToolRetry).toHaveBeenCalledWith({ name: 'deploy' });
  expect(
    screen.getByRole('button', { name: 'deploy Failed' }).props.accessibilityState,
  ).toMatchObject({ expanded: true });
  await view.rerender(themed(<KiToolCall {...tool} status="failed" open={false} />, options));
  expect(screen.queryByText('Unavailable')).toBeNull();
  await view.unmount();
  await renderThemed(<KiToolCall {...tool} status="failed" />, options);
  expect(screen.getByText('Unavailable')).toBeOnTheScreen();
});

it('S5 S9 S10 S15 keeps running text and a static hidden spinner under reduced motion', async () => {
  const loop = jest.spyOn(Animated, 'loop');
  await renderThemed(<KiToolCall name="run_tests" status="running" />, {
    ...options,
    theme: (input) => selectNativeTheme({ ...input, reducedMotion: true, increasedContrast: true }),
  });
  const summary = screen.getByRole('button', { name: 'run_tests Running' });
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(loop).not.toHaveBeenCalled();
  await fireEvent(summary, 'focus');
  expect(styles(summary).outlineWidth).toBeGreaterThan(0);
  await fireEvent.press(summary);
  await fireEvent.press(summary);
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
});

it('S3 S4 closes a host-owned overlay gated by the same open prop as the disclosure', async () => {
  function call(open: boolean) {
    return (
      <KiToolCall
        name="deploy"
        status="failed"
        open={open}
        error={
          <Modal visible={open} testID="error-overlay">
            <Text>Error details</Text>
          </Modal>
        }
      />
    );
  }

  const view = await renderThemed(call(true), options);
  expect(errorOverlay()).toBeOnTheScreen();
  await view.rerender(themed(call(false), options));
  expect(screen.getByRole('button', { name: 'deploy Failed', expanded: false })).toBeOnTheScreen();
  await expectErrorOverlayClosed();
});

it.each(['android', 'ios'] as const)(
  'S3 S4 retains a consumer draft and dismisses its host-owned modal on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const press = jest.fn();
    function ConsumerBody({ open }: { open: boolean }) {
      const [draft, setDraft] = useState('');
      return (
        <>
          <TextInput accessibilityLabel="Draft note" value={draft} onChangeText={setDraft} />
          <Modal visible={open} testID="error-overlay">
            <Pressable accessibilityRole="button" onPress={press}>
              <Text>Inspect error</Text>
            </Pressable>
          </Modal>
        </>
      );
    }
    function Host() {
      const [open, setOpen] = useState(true);
      return (
        <KiToolCall
          name="deploy"
          status="failed"
          open={open}
          onKiToolToggle={({ open: next }) => {
            setOpen(next);
          }}
          error={<ConsumerBody open={open} />}
        />
      );
    }
    await renderThemed(<Host />, options);
    const summary = screen.getByRole('button', { name: 'deploy Failed' });
    expect(errorOverlay()).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Inspect error' }));
    await fireEvent.changeText(screen.getByLabelText('Draft note'), 'Retry after review');

    await fireEvent.press(summary);
    await expectErrorOverlayClosed();
    expect(screen.queryByRole('button', { name: 'Inspect error' })).toBeNull();
    expect(screen.queryByLabelText('Draft note')).toBeNull();

    await fireEvent.press(summary);
    expect(errorOverlay()).toBeOnTheScreen();
    expect(screen.getByLabelText('Draft note')).toHaveProp('value', 'Retry after review');
    expect(press).toHaveBeenCalledTimes(1);
  },
);

it('S3 S4 uses a host-owned trigger for a tool overlay', async () => {
  function Host() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <KiToolCall name="deploy" status="failed" open={false} error="Unavailable" />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setOpen(true);
          }}
        >
          <Text>Show error details</Text>
        </Pressable>
        <Modal visible={open} testID="error-overlay">
          <Text>Overlay error details</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
            }}
          >
            <Text>Close error details</Text>
          </Pressable>
        </Modal>
      </>
    );
  }

  await renderThemed(<Host />, options);
  await fireEvent.press(screen.getByRole('button', { name: 'deploy Failed' }));
  expect(screen.getByRole('button', { name: 'deploy Failed', expanded: true })).toBeOnTheScreen();
  expect(screen.queryByText('Overlay error details')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Show error details' }));
  expect(screen.getByText('Overlay error details')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Close error details' }));
  await expectErrorOverlayClosed();
});

it('S4 preserves the output of a one-shot iterator across disclosure activation', async () => {
  function* output() {
    yield <Text key="label">First</Text>;
    yield 'one pass';
  }

  await renderThemed(<KiToolCall name="deploy" open output={output()} />, options);
  const summary = screen.getByRole('button', { name: /deploy/ });
  expect(screen.getByText('Output')).toBeOnTheScreen();
  expect(screen.getByText('one pass')).toBeOnTheScreen();
  await fireEvent.press(summary);
  expect(screen.queryByText('one pass')).toBeNull();
  await fireEvent.press(summary);
  expect(screen.getByText('one pass')).toBeOnTheScreen();
});

it('S4 keeps authored payloads separate when they share an iterator cursor', async () => {
  let nextPayload: string | undefined;
  const cursor: Iterator<string> = {
    next() {
      const payload = nextPayload;
      nextPayload = undefined;
      return payload === undefined
        ? { done: true, value: undefined }
        : { done: false, value: payload };
    },
  };
  function output(label: string): Iterable<string> {
    return {
      [Symbol.iterator]() {
        nextPayload = label;
        return cursor;
      },
    };
  }

  await renderThemed(
    <>
      <KiToolCall name="alpha" open output={output('Payload Alpha')} />
      <KiToolCall name="beta" open output={output('Payload Beta')} />
    </>,
    options,
  );
  expect(screen.getAllByText(/^Payload /).map(({ props }) => props.children)).toEqual([
    'Payload Alpha',
    'Payload Beta',
  ]);
});

it.each(['generator', 'nested generator', 'one-shot wrapper'] as const)(
  'S4 preserves %s output after initial suspension',
  async (shape) => {
    let reveal: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => {
      reveal = resolve;
    });
    if (!reveal) throw new Error('Expected the output to be pending');
    const started = jest.fn();

    function WaitingLine() {
      started();
      use(pending);
      return <Text>Ready</Text>;
    }

    function* output() {
      yield <WaitingLine key="waiting" />;
      yield 'one pass';
    }

    const entries = output();
    const requestIterator = jest
      .fn<() => Iterator<ReactNode>>(() => [][Symbol.iterator]())
      .mockReturnValueOnce(entries);
    const payloads = {
      generator: entries,
      'nested generator': [<Fragment key="payload">{[entries]}</Fragment>],
      'one-shot wrapper': { [Symbol.iterator]: requestIterator },
    };
    await renderThemed(
      <Suspense fallback={<Text>Loading</Text>}>
        <KiToolCall name="deploy" open output={payloads[shape]} />
      </Suspense>,
      options,
    );
    expect(started).toHaveBeenCalled();
    expect(screen.queryByText('Ready')).toBeNull();
    await act(reveal);
    expect(screen.getByText('Output')).toBeOnTheScreen();
    expect(screen.getByText('Ready')).toBeOnTheScreen();
    expect(screen.getByText('one pass')).toBeOnTheScreen();
    if (shape === 'one-shot wrapper') expect(requestIterator).toHaveBeenCalledTimes(1);
  },
);

it.each(['ios', 'android'] as const)(
  'S16 S17 reports reader toggles on %s and stays silent for host states',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const onKiToolToggle = jest.fn();
    const tool = { name: 'deploy', error: 'Unavailable', onKiToolToggle };
    const view = await renderThemed(<KiToolCall {...tool} status="failed" />, options);
    await view.rerender(themed(<KiToolCall {...tool} status="running" />, options));
    await view.rerender(themed(<KiToolCall {...tool} status="failed" />, options));
    await view.rerender(themed(<KiToolCall {...tool} status="failed" open={false} />, options));
    expect(onKiToolToggle).not.toHaveBeenCalled();

    const summary = screen.getByRole('button', { name: 'deploy Failed', expanded: false });
    if (platform === 'android') {
      await fireEvent(summary, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
      await fireEvent(summary, 'accessibilityAction', { nativeEvent: { actionName: 'collapse' } });
    } else {
      await fireEvent(summary, 'accessibilityTap');
      await fireEvent.press(summary);
    }
    expect(onKiToolToggle.mock.calls).toEqual([[{ open: true }], [{ open: false }]]);
  },
);

it('S18 reads a passive status row without offering a hardware stop until output arrives', async () => {
  const tool = { name: 'deploy', status: 'done' as const, passive: true };
  const view = await renderThemed(<KiToolCall {...tool} output=" " />, options);
  expect(screen.queryByRole('button')).toBeNull();
  const row = screen.getByLabelText('deploy Done');
  expect(row.props.focusable).toBe(false);
  expect(row.props.accessibilityState).not.toEqual(
    expect.objectContaining({ expanded: expect.any(Boolean) }),
  );

  await view.rerender(themed(<KiToolCall {...tool} output={<> </>} />, options));
  expect(screen.queryByRole('button')).toBeNull();

  await view.rerender(themed(<KiToolCall {...tool} output="Late result" />, options));
  await fireEvent.press(screen.getByRole('button', { name: 'deploy Done', expanded: false }));
  expect(screen.getByText('Late result')).toBeOnTheScreen();

  await view.rerender(themed(<KiToolCall {...tool} />, options));
  expect(screen.queryByRole('button')).toBeNull();
});

it('S19 S20 discloses a failed passive call with either an error message or Retry alone', async () => {
  const tool = { name: 'deploy', passive: true };
  const view = await renderThemed(
    <KiToolCall {...tool} status="running" error="Unavailable" />,
    options,
  );
  expect(screen.queryByRole('button')).toBeNull();
  await view.rerender(
    themed(<KiToolCall {...tool} status="failed" error="Unavailable" />, options),
  );
  expect(screen.getByRole('button', { name: 'deploy Failed', expanded: true })).toBeOnTheScreen();
  expect(screen.getByText('Unavailable')).toBeOnTheScreen();

  const onKiToolRetry = jest.fn();
  await view.rerender(
    themed(
      <KiToolCall {...tool} status="failed" retryable onKiToolRetry={onKiToolRetry} />,
      options,
    ),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onKiToolRetry).toHaveBeenCalledWith({ name: 'deploy' });
});
