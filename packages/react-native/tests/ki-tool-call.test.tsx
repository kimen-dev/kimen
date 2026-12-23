// @native:ki-tool-call
// @spec:129-ki-tool-call
import { KiCodeBlock } from '@kimen/react-native/ki-code-block';
import { tokens as codeGroup } from '@kimen/react-native/theme/onmars/ki-code-block';
import { increasedTheme } from './visual-contrast.fixture.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Fragment, Suspense, use, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, I18nManager, Modal, Platform, Pressable, Text, TextInput } from 'react-native';
import { first, hosts, renderThemed, styles, svgStrokeColor, themed } from './support.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { setLocale } from '@kimen/react-native/locale';
import { KiToolCall } from '@kimen/react-native/ki-tool-call';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiToolCallTokens } from '@kimen/react-native/theme/onmars/ki-tool-call';

import { formContrast } from '../src/form-contrast.js';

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
  'S3 S4 closes a consumer-owned window from the window and retains the draft on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    function ConsumerBody() {
      const [draft, setDraft] = useState('');
      const [visible, setVisible] = useState(false);
      function close() {
        setVisible(false);
      }
      return (
        <>
          <TextInput accessibilityLabel="Draft note" value={draft} onChangeText={setDraft} />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setVisible(true);
            }}
          >
            <Text>Inspect error</Text>
          </Pressable>
          <Modal visible={visible} onRequestClose={close} testID="error-overlay">
            <Pressable accessibilityRole="button" onPress={close}>
              <Text>Close error details</Text>
            </Pressable>
          </Modal>
        </>
      );
    }
    const call = (open: boolean) => (
      <KiToolCall name="deploy" status="failed" open={open} error={<ConsumerBody />} />
    );
    const view = await renderThemed(call(true), options);
    await fireEvent.changeText(screen.getByLabelText('Draft note'), 'Retry after review');
    await fireEvent.press(screen.getByRole('button', { name: 'Inspect error' }));

    await view.rerender(themed(call(false), options));
    expect(
      screen.getByRole('button', { name: 'deploy Failed', expanded: false }),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText('Draft note')).toBeNull();
    const overlay = screen.getByTestId('error-overlay', { includeHiddenElements: true });
    expect(overlay).toHaveProp('visible', true);
    if (platform === 'android') {
      await fireEvent(overlay, 'requestClose');
    } else {
      // Jest nests the modal under the hidden view. iOS presents it in front of that view.
      await fireEvent.press(
        screen.getByRole('button', { name: 'Close error details', includeHiddenElements: true }),
      );
    }
    await expectErrorOverlayClosed();

    await fireEvent.press(screen.getByRole('button', { name: 'deploy Failed' }));
    expect(screen.getByLabelText('Draft note')).toHaveProp('value', 'Retry after review');
    expect(errorOverlay()).toBeNull();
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

it('S19 discloses a failed passive call with an error message', async () => {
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
});

it('S10 keeps the passive running indicator visible and static under reduced motion', async () => {
  const loop = jest.spyOn(Animated, 'loop');
  await renderThemed(<KiToolCall name="run_tests" status="running" passive />, {
    ...options,
    theme: (input) => selectNativeTheme({ ...input, reducedMotion: true }),
  });
  const row = screen.getByLabelText('run_tests Running');
  expect(row).toBeOnTheScreen();
  expect(screen.getByText('Running')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
  const indicator = first(hosts('RNSVGCircle').filter(({ props }) => props.strokeDasharray));
  expect(Number(indicator.props.r)).toBeGreaterThan(0);
  expect(Number(indicator.props.strokeWidth)).toBeGreaterThan(0);
  const surface = row.parent && styles(row.parent).backgroundColor;
  if (typeof surface !== 'string') throw new Error('Expected the passive row surface');
  const arc = svgStrokeColor(indicator);
  expect(formContrast(arc, surface, '#ffffff')).toBeGreaterThanOrEqual(3);
  expect(loop).not.toHaveBeenCalled();
});

it('S11 places the passive tool identity before its status in RTL reading order', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(<KiToolCall name="search_docs" status="done" passive />, options);
  const row = screen.getByLabelText('search_docs Done');
  const identity = screen.getByText('search_docs');
  const status = screen.getByText('Done');
  expect(screen.queryByRole('button')).toBeNull();
  expect(styles(first([row.parent].filter((parent) => parent !== null))).direction).toBe('rtl');
  expect(styles(row).flexDirection).toBe('row');
  expect(row.children.indexOf(identity)).toBeGreaterThanOrEqual(0);
  expect(row.children.indexOf(status)).toBeGreaterThan(row.children.indexOf(identity));
});

it('S20 opens Retry-only when the mounted passive call changes only its status', async () => {
  const onKiToolRetry = jest.fn();
  const onKiToolToggle = jest.fn();
  const tool = { name: 'deploy', passive: true, retryable: true, onKiToolRetry, onKiToolToggle };
  const view = await renderThemed(<KiToolCall {...tool} status="running" />, options);
  expect(screen.getByLabelText('deploy Running')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();

  await view.rerender(themed(<KiToolCall {...tool} status="failed" />, options));

  expect(screen.getByRole('button', { name: 'deploy Failed', expanded: true })).toBeOnTheScreen();
  const retry = screen.getByRole('button', { name: 'Retry' });
  expect(screen.getAllByRole('button')).toHaveLength(2);
  expect(screen.queryByText('Error')).toBeNull();
  await fireEvent.press(retry);
  expect(onKiToolRetry.mock.calls).toEqual([[{ name: 'deploy' }]]);
  expect(onKiToolToggle).not.toHaveBeenCalled();
});

it('S9 keeps the focused call outline and running status legible in increased contrast', async () => {
  await renderThemed(<KiToolCall name="run_tests" status="running" />, {
    ...options,
    theme: increasedTheme,
  });
  const summary = screen.getByRole('button', { name: 'run_tests Running' });
  await fireEvent(summary, 'focus');
  const page = increasedTheme().tokens['ki-surface-base'];
  const style = styles(summary);
  expect(
    formContrast(
      String(style.outlineColor),
      String(KiToolCallTokens.select({ increasedContrast: true })['ki-tool-call-bg']),
      page,
    ),
  ).toBeGreaterThanOrEqual(3);
  expect(
    formContrast(
      String(styles(screen.getByText('Running')).color),
      String(KiToolCallTokens.select({ increasedContrast: true })['ki-tool-call-bg']),
      page,
    ),
  ).toBeGreaterThanOrEqual(4.5);
});

it('S8 scopes the payload surface to authored code blocks', async () => {
  await renderThemed(
    <>
      <KiToolCall
        name="search"
        open
        input={
          <KiCodeBlock testID="input-code" copyable={false}>
            query
          </KiCodeBlock>
        }
        output={
          <KiCodeBlock testID="output-code" copyable={false}>
            result
          </KiCodeBlock>
        }
      />
      <KiCodeBlock testID="standalone" copyable={false}>
        other
      </KiCodeBlock>
    </>,
    {
      ...options,
      groups: [...options.groups, codeGroup],
      tokens: { 'ki-tool-call-code-bg': '#f3f0eb' },
    },
  );
  expect(screen.getByTestId('input-code')).toHaveStyle({ backgroundColor: '#f3f0eb' });
  expect(screen.getByTestId('output-code')).toHaveStyle({ backgroundColor: '#f3f0eb' });
  expect(styles(screen.getByTestId('standalone')).backgroundColor).not.toBe('#f3f0eb');
});

it('S9 strengthens the dark disclosure enclosure in increased contrast', async () => {
  await renderThemed(<KiToolCall name="search" testID="call" />, {
    ...options,
    scheme: 'dark',
    theme: (input) => selectNativeTheme({ ...input, increasedContrast: true }),
  });
  const style = styles(screen.getByTestId('call'));
  expect(
    formContrast(String(style.borderColor), String(style.backgroundColor), '#22201d'),
  ).toBeGreaterThanOrEqual(3);
});

it('S5 rounds the duration and writes it in the page language', async () => {
  setLocale('es');
  try {
    await renderThemed(<KiToolCall name="search_docs" status="done" duration={1234} />, options);
    expect(screen.getByRole('button', { name: /search_docs Done · 1,2\ss/u })).toBeOnTheScreen();
  } finally {
    setLocale(undefined);
  }
});
