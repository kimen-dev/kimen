// @spec:206-ki-artifact
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-artifact.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(props: Partial<HTMLKiArtifactElement> = {}): HTMLKiArtifactElement {
  const element = document.createElement('ki-artifact');
  Object.assign(element, props);
  fixture.append(element);
  return element;
}

it('S4 restyles the frame through an authored token', async () => {
  const element = mount({ heading: 'Landing page' });
  const browser = commands as unknown as {
    emulateReducedMotion(value: 'reduce' | null): Promise<void>;
  };
  await browser.emulateReducedMotion('reduce');
  try {
    element.style.setProperty('--ki-artifact-bg', 'rgb(226, 238, 242)');
    await expect
      .poll(() => {
        const frame = element.shadowRoot?.querySelector('[part="frame"]');
        return frame && getComputedStyle(frame).backgroundColor;
      })
      .toBe('rgb(226, 238, 242)');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

const versionStatus = (artifact: HTMLKiArtifactElement) =>
  artifact.shadowRoot?.querySelector('.meta > [role="status"]');

it('S1 switches from preview to literal source with two visible line numbers', async () => {
  const lines = ['<h1>Launch</h1>', '<p>Draft</p>'];
  const artifact = mount({ heading: 'Landing page', kind: 'html', srcdoc: lines.join('\n') });
  await expect
    .poll(() => artifact.shadowRoot?.querySelector('iframe'))
    .toBeInstanceOf(HTMLIFrameElement);
  await page.getByRole('radio', { name: 'Code' }).click();
  const code = () => artifact.shadowRoot?.querySelector('ki-code-block')?.shadowRoot;
  await expect
    .poll(() =>
      Array.from(code()?.querySelectorAll('.line-text') ?? [], (line) => line.textContent),
    )
    .toEqual(lines);
  expect(
    Array.from(code()?.querySelectorAll('.line-number') ?? [], (line) => line.textContent),
  ).toEqual(['1', '2']);
  expect(artifact.shadowRoot?.querySelector('iframe')).toBeNull();
});

it('S2 requests another revision with Enter and announces it when the host commits it', async () => {
  const artifact = mount({ heading: 'Landing page', kind: 'html', version: 3, versions: 3 });
  const changes = vi.fn<(event: Event) => void>();
  artifact.addEventListener('ki-version-change', changes);
  const previous = page.getByRole('button', { name: 'Previous version' });
  await expect.element(previous).toBeVisible();
  (previous.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(changes).toHaveBeenCalledTimes(1);
  expect((changes.mock.calls[0]?.[0] as CustomEvent<unknown>).detail).toEqual({
    heading: 'Landing page',
    kind: 'html',
    version: 2,
  });
  const status = versionStatus(artifact);
  expect(status?.textContent.trim()).toBe('Version 3 of 3');
  artifact.srcdoc = '<p>Second revision</p>';
  artifact.version = 2;
  await expect.poll(() => status?.textContent.trim()).toBe('Version 2 of 3');
  // document.activeElement is the artifact host when its inner button is focused.
  await expect.poll(() => previous.query()?.matches(':focus')).toBe(true);
});

it('S3 labels the region and sandboxed preview and passes axe', async () => {
  const artifact = mount({ heading: 'Landing page', src: 'https://example.invalid/preview' });
  await expect.element(page.getByRole('region', { name: 'Landing page' })).toBeVisible();
  const frame = artifact.shadowRoot?.querySelector('iframe');
  expect(frame?.title).toBe('Preview · Landing page');
  expect(frame?.getAttribute('sandbox')).toBe('');
  await expectAccessible(fixture);
});

it('S5 reports download and open actions for the current version', async () => {
  const artifact = mount({ heading: 'Landing page', kind: 'html', version: 3, versions: 3 });
  const action = vi.fn<(event: Event) => void>();
  artifact.addEventListener('ki-download', action);
  artifact.addEventListener('ki-open', action);
  await page.getByRole('button', { name: 'Download' }).click();
  await page.getByRole('button', { name: 'Open in a panel' }).click();
  expect(
    action.mock.calls.map(([event]) => [event.type, (event as CustomEvent<unknown>).detail]),
  ).toEqual([
    ['ki-download', { heading: 'Landing page', kind: 'html', version: 3 }],
    ['ki-open', { heading: 'Landing page', kind: 'html', version: 3 }],
  ]);
});

it('S6 displays untrusted source literally in Code', async () => {
  const artifact = mount({ srcdoc: '<img src=x>', view: 'code' });
  const code = () => artifact.shadowRoot?.querySelector('ki-code-block')?.shadowRoot;
  await expect.poll(() => code()?.querySelector('.line-text')?.textContent).toBe('<img src=x>');
  expect(code()?.querySelector('img')).toBeNull();
});

it('S7 isolates inline preview in a sandbox with the resource policy before the supplied HTML', async () => {
  const html =
    '<h1>Preview</h1><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">';
  const artifact = mount({
    heading: 'Inline',
    srcdoc: `<link rel="dns-prefetch" href="//example.invalid">${html}<a href="/elsewhere">Link</a>`,
  });
  const frame = () => artifact.shadowRoot?.querySelector('iframe');
  await expect.poll(() => frame()?.getAttribute('sandbox')).toBe('');
  expect(frame()?.title).toBe('Preview · Inline');
  expect(frame()?.getAttribute('src')).toBeNull();
  expect(frame()?.srcdoc).toMatch(
    /^<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:">/u,
  );
  expect(frame()?.srcdoc).toContain(html);
  expect(frame()?.srcdoc).toContain('<a>Link</a>');
  expect(frame()?.srcdoc).not.toContain('dns-prefetch');
  await expect.poll(() => frame()?.contentDocument).toBeNull();
  expect(artifact.shadowRoot?.querySelector('h1, img')).toBeNull();
});

it('S8 offers Preview only once usable preview input is supplied', async () => {
  const artifact = mount({ heading: 'No preview', src: 'javascript:void(0)' });
  await expect.element(page.getByRole('region', { name: 'No preview' })).toBeVisible();
  await expect.element(page.getByRole('radio', { name: 'Preview' })).not.toBeInTheDocument();
  expect(artifact.shadowRoot?.querySelector('iframe')).toBeNull();
  artifact.srcdoc = '<h1>Ready</h1>';
  await expect.element(page.getByRole('radio', { name: 'Preview' })).toBeVisible();
});

it.each([
  ['Previous version', 'Next version', 2, 1, 3],
  ['Next version', 'Previous version', 2, 3, 3],
  ['Previous version', 'Next version', 2, 1, 2],
] as const)(
  'S11 retains keyboard focus at the %s endpoint',
  async (name, other, start, endpoint, count) => {
    const artifact = mount({ version: start, versions: count });
    const onChange = vi.fn(() => {
      artifact.version = endpoint;
    });
    artifact.addEventListener('ki-version-change', onChange);
    const button = page.getByRole('button', { name });
    await expect.element(button).toBeEnabled();
    (button.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => versionStatus(artifact)?.textContent.trim())
      .toBe(`Version ${String(endpoint)} of ${String(count)}`);
    await expect.element(button).toBeDisabled();
    const destination = page.getByRole('button', { name: other });
    await expect.poll(() => destination.query()?.matches(':focus')).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  },
);

it('S9 copies the displayed revision while a request and a clipboard write are pending', async () => {
  const artifact = mount({
    heading: 'Third',
    kind: 'html',
    version: 3,
    versions: 3,
    srcdoc: 'third',
  });
  const copy = vi.fn<(event: Event) => void>();
  artifact.addEventListener('ki-copy', copy);
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  let finishWrite: (() => void) | undefined;
  const writeText = vi.fn<(text: string) => Promise<void>>().mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        finishWrite = resolve;
      }),
  );
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  try {
    await page.getByRole('button', { name: 'Previous version' }).click();
    // The host can prepare new content before it commits the requested version.
    artifact.srcdoc = 'second';
    artifact.heading = 'Second';
    await page.getByRole('button', { name: 'Copy code' }).click();
    expect(writeText).toHaveBeenCalledExactlyOnceWith('third');

    artifact.version = 2;
    await expect.poll(() => versionStatus(artifact)?.textContent.trim()).toBe('Version 2 of 3');
    finishWrite?.();
    await expect
      .poll(() => (copy.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail)
      .toEqual({ heading: 'Third', kind: 'html', version: 3, value: 'third' });

    await page.getByRole('button', { name: 'Copy code' }).click();
    expect(writeText.mock.calls[1]).toEqual(['second']);
    finishWrite?.();
    await expect
      .poll(() => (copy.mock.calls[1]?.[0] as CustomEvent<unknown> | undefined)?.detail)
      .toEqual({ heading: 'Second', kind: 'html', version: 2, value: 'second' });
  } finally {
    finishWrite?.();
    if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});

it('S12 mirrors both revision chevrons in RTL', async () => {
  const element = mount({ heading: 'Draft', version: 2, versions: 3 });
  element.dir = 'rtl';
  await expect.element(page.getByRole('button', { name: 'Previous version' })).toBeVisible();
  for (const action of ['previous', 'next']) {
    const icon = element.shadowRoot?.querySelector(`[data-artifact-action="${action}"] ki-icon`);
    if (!icon) throw new Error(`Missing ${action} icon`);
    expect(getComputedStyle(icon).scale).toBe('-1 1');
  }
});

it('S13 reserves separate 44px touch targets for the revision controls', async () => {
  const element = mount({ heading: 'Draft', version: 2, versions: 3 });
  element.style.inlineSize = '320px';
  element.setAttribute('data-ki-density', 'touch');
  const requested = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-version-change', requested);
  const previous = page.getByRole('button', { name: 'Previous version' });
  const next = page.getByRole('button', { name: 'Next version' });
  await expect.element(previous).toBeEnabled();
  const a = previous.element().getBoundingClientRect();
  const b = next.element().getBoundingClientRect();
  expect(a.width).toBeGreaterThanOrEqual(44);
  expect(a.right).toBeLessThanOrEqual(b.left);
  const root = element.shadowRoot;
  if (!root) throw new Error('Missing artifact shadow root');
  expect(
    root
      .elementFromPoint(a.right - 0.5, a.top + a.height / 2)
      ?.getAttribute('data-artifact-action'),
  ).toBe('previous');
  expect(
    root.elementFromPoint(b.left + 0.5, b.top + b.height / 2)?.getAttribute('data-artifact-action'),
  ).toBe('next');
  await previous.click({ position: { x: 41, y: 22 } });
  const event = requested.mock.calls[0]?.[0] as CustomEvent<{ version: number }> | undefined;
  expect(event?.detail.version).toBe(1);
});

it('S14 displays a subtitle and adjacent application actions in the toolbar', async () => {
  const artifact = mount({
    heading: 'Failed runs',
    kind: 'chart',
    subtitle: 'From the runs table',
  });
  const action = document.createElement('button');
  action.slot = 'before-download';
  action.textContent = 'Add to dashboard';
  artifact.append(action);
  await expect.element(page.getByText('From the runs table')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Add to dashboard' })).toBeVisible();
  const slot = artifact.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="before-download"]');
  expect(slot?.assignedElements()).toEqual([action]);
  await expect.element(page.getByRole('button', { name: 'Download' })).toBeVisible();
});
