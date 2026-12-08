// @spec:127-ki-code-block
// @spec:086-ki-copy-button
import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { KiCodeBlock } from '../src/ki-code-block';
import { KiCopyButton } from '../src/ki-copy-button';

const browserWrite = vi.fn<(value: string) => Promise<void>>();
const firstWriter = () => vi.fn<(value: string) => Promise<void>>().mockResolvedValue(undefined);
const rejectingWriter = () =>
  vi.fn<(value: string) => Promise<void>>().mockRejectedValue(new Error('Host denied access'));

let container: HTMLElement;
let root: ReturnType<typeof hydrateRoot> | undefined;
let clipboardDescriptor: PropertyDescriptor | undefined;

beforeEach(() => {
  container = document.createElement('main');
  document.body.append(container);
  clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  browserWrite.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: browserWrite },
  });
});

afterEach(() => {
  root?.unmount();
  root = undefined;
  container.remove();
  if (clipboardDescriptor) Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
  else Reflect.deleteProperty(navigator, 'clipboard');
});

async function hydrate(view: ReactElement, label: string) {
  container.innerHTML = renderToString(view);
  const original = container.firstElementChild;
  const onRecoverableError = vi.fn();
  expect(original?.hasAttribute('defer-hydration')).toBe(true);
  root = hydrateRoot(container, view, { onRecoverableError });

  const button = page.getByRole('button', { name: label, exact: true });
  await expect.element(button).toBeVisible();
  // The custom element can paint its own button before React's layout effect
  // installs the writer and releases the server hydration marker.
  await expect.poll(() => original?.hasAttribute('defer-hydration')).toBe(false);
  expect(container.firstElementChild).toBe(original);
  expect(onRecoverableError).not.toHaveBeenCalled();

  return {
    button,
    status: page.getByRole('status'),
    update(next: ReactElement) {
      flushSync(() => root?.render(next));
      expect(container.firstElementChild).toBe(original);
      expect(onRecoverableError).not.toHaveBeenCalled();
    },
  };
}

it('S22 S23 CodeBlock hydrates its source writer and reports rejection from its replacement', async () => {
  const write = firstWriter();
  const rejected = rejectingWriter();
  const onKiCopy = vi.fn();
  const onKiCopyError = vi.fn();
  const source = '  const value = "<tag>";\n\treturn value;\n';
  const next = '\tconst value = "<updated>";\n';
  const fixture = (code: string, writeClipboard: typeof write) => (
    <KiCodeBlock
      {...{ 'defer-hydration': '' }}
      language="javascript"
      lineNumbers
      writeClipboard={writeClipboard}
      copyErrorLabel="Host clipboard unavailable"
      onKiCopy={onKiCopy}
      onKiCopyError={onKiCopyError}
    >
      {code}
    </KiCodeBlock>
  );
  const view = await hydrate(fixture(source, write), 'Copy code');
  const code = page.getByRole('group', { name: 'JavaScript' });
  await expect.element(code).toMatchTextContent(/return value;/u);

  await view.button.click();

  await expect.element(view.status).toHaveTextContent('Copied');
  expect(write.mock.calls).toEqual([[source]]);
  expect(onKiCopy).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ detail: { value: source }, target: container.firstElementChild }),
  );
  expect(onKiCopyError).not.toHaveBeenCalled();
  expect(browserWrite).not.toHaveBeenCalled();

  view.update(fixture(next, rejected));
  await expect.element(code).toMatchTextContent(/<updated>/u);
  await view.button.click();

  await expect.element(view.status).toHaveTextContent('Host clipboard unavailable');
  expect(rejected.mock.calls).toEqual([[next]]);
  expect(write.mock.calls).toEqual([[source]]);
  expect(onKiCopy).toHaveBeenCalledTimes(1);
  expect(onKiCopyError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ type: 'ki-copy-error', target: container.firstElementChild }),
  );
  expect(browserWrite).not.toHaveBeenCalled();
});

it('S13 S14 CopyButton hydrates its value writer and reports rejection from its replacement', async () => {
  const write = firstWriter();
  const rejected = rejectingWriter();
  const onKiCopy = vi.fn();
  const onKiCopyError = vi.fn();
  const value = '  invite–123\n';
  const next = '  updated–456\n';
  const fixture = (text: string, writeClipboard: typeof write) => (
    <KiCopyButton
      {...{ 'defer-hydration': '' }}
      value={text}
      writeClipboard={writeClipboard}
      copyErrorLabel="Application clipboard denied"
      onKiCopy={onKiCopy}
      onKiCopyError={onKiCopyError}
    />
  );
  const view = await hydrate(fixture(value, write), 'Copy');

  await view.button.click();

  await expect.element(view.status).toHaveTextContent('Copied');
  expect(write.mock.calls).toEqual([[value]]);
  expect(onKiCopy).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ detail: { value }, target: container.firstElementChild }),
  );
  expect(onKiCopyError).not.toHaveBeenCalled();
  expect(browserWrite).not.toHaveBeenCalled();

  view.update(fixture(next, rejected));
  await view.button.click();

  await expect.element(view.status).toHaveTextContent('Application clipboard denied');
  expect(rejected.mock.calls).toEqual([[next]]);
  expect(write.mock.calls).toEqual([[value]]);
  expect(onKiCopy).toHaveBeenCalledTimes(1);
  expect(onKiCopyError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ type: 'ki-copy-error', target: container.firstElementChild }),
  );
  expect(browserWrite).not.toHaveBeenCalled();
});
