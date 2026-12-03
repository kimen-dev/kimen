import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { KiCodeBlock } from '@kimen/react-native/ki-code-block';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as code } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { announce, renderThemed, styles, svgHost, themed } from './support.js';

const options = { groups: [button, icon, spinner, copy, code] };

function deferredWrite() {
  let settle: { resolve: () => void; reject: (reason: Error) => void } | undefined;
  const promise = new Promise<void>((resolve, reject) => {
    settle = { resolve, reject };
  });
  if (!settle) throw new Error('Expected the clipboard write to be pending');
  return { promise, ...settle };
}

it.each([
  ['Copy', <KiCopyButton />],
  ['Copy code', <KiCodeBlock>source</KiCodeBlock>],
])(
  'gives the %s Pressable a 44 dp square with the documented token groups',
  async (name, component) => {
    await renderThemed(component, options);
    const pressable = screen.getByRole('button', { name });
    expect(styles(pressable)).toMatchObject({ minWidth: 44, minHeight: 44 });
    expect(pressable.props.focusable).toBe(true);
  },
);

it('uses the captured clipboard writer and value but the latest committed completion settings', async () => {
  jest.useFakeTimers();
  try {
    const finish = deferredWrite();
    const oldWriter = jest.fn<(value: string) => Promise<void>>().mockReturnValue(finish.promise);
    const newWriter = jest.fn<(value: string) => void>();
    const oldCallback = jest.fn();
    const newCallback = jest.fn();
    const spoken = announce();
    const view = await renderThemed(
      <KiCopyButton
        value=" original "
        writeClipboard={oldWriter}
        onKiCopy={oldCallback}
        copiedLabel="Old success"
        feedbackDuration={10}
      />,
      options,
    );
    const control = screen.getByRole('button', { name: 'Copy' });
    const ink = svgHost().props.color;
    await fireEvent.press(control);
    await view.rerender(
      themed(
        <KiCopyButton
          value="replacement"
          writeClipboard={newWriter}
          onKiCopy={newCallback}
          copiedLabel="New success"
          feedbackDuration={100}
        />,
        options,
      ),
    );
    await act(() => {
      finish.resolve();
    });
    expect(oldWriter.mock.calls).toEqual([[' original ']]);
    expect(newWriter).not.toHaveBeenCalled();
    expect(oldCallback).not.toHaveBeenCalled();
    expect(newCallback.mock.calls).toEqual([[{ value: ' original ' }]]);
    expect(spoken.mock.calls).toEqual([['New success', { queue: true }]]);
    await act(() => {
      jest.advanceTimersByTime(10);
    });
    expect(svgHost().props.color).not.toBe(ink);
    await act(() => {
      jest.advanceTimersByTime(90);
    });
    expect(svgHost().props.color).toBe(ink);
  } finally {
    jest.useRealTimers();
  }
});

it.each(['button', 'code'] as const)(
  'reports an asynchronously rejected %s write via the current error handler',
  async (kind) => {
    const write = deferredWrite();
    const writeClipboard = jest
      .fn<(value: string) => Promise<void>>()
      .mockReturnValue(write.promise);
    const oldError = jest.fn();
    const newError = jest.fn();
    const success = jest.fn();
    const spoken = announce();
    const control = (onKiCopyError: () => void, copyErrorLabel: string) =>
      kind === 'button' ? (
        <KiCopyButton
          value="text"
          {...{ writeClipboard, onKiCopyError, copyErrorLabel }}
          onKiCopy={success}
        />
      ) : (
        <KiCodeBlock {...{ writeClipboard, onKiCopyError, copyErrorLabel }} onKiCopy={success}>
          text
        </KiCodeBlock>
      );
    const view = await renderThemed(control(oldError, 'Old error'), options);
    await fireEvent.press(
      screen.getByRole('button', { name: kind === 'button' ? 'Copy' : 'Copy code' }),
    );
    expect(oldError).not.toHaveBeenCalled();
    await view.rerender(themed(control(newError, 'New error'), options));
    await act(() => {
      write.reject(new Error('Host declined'));
    });
    expect(oldError).not.toHaveBeenCalled();
    expect(newError).toHaveBeenCalledTimes(1);
    expect(success).not.toHaveBeenCalled();
    expect(spoken.mock.calls).toEqual([['New error', { queue: true }]]);
  },
);
