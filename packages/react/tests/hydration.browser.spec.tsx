// @spec:034-framework-wrappers
import { createRef, version } from 'react';
import { flushSync } from 'react-dom';
import { hydrateRoot } from 'react-dom/client';
import { assert, expect, it, vi } from 'vitest';
import { commands } from 'vitest/browser';

import { KiAvatar } from '../src/ki-avatar';
import { KiCard } from '../src/ki-card';
import { KiEmptyState } from '../src/ki-empty-state';
import { hydrationScene } from './fixtures/hydration-scene';

const wrappers = { KiCard, KiAvatar, KiEmptyState };
const browser = commands as unknown as {
  renderHydrationFixture: () => Promise<{ version: string; markup: string }>;
};

async function serverFixture() {
  const fixture = await browser.renderHydrationFixture();
  expect(fixture.version).toBe(version);
  const container = document.createElement('div');
  container.innerHTML = fixture.markup;
  const scene = container.querySelector('main');
  assert.exists(scene);
  return { container, scene };
}

function presentation(scene: HTMLElement) {
  return [...scene.children].map((host) => ({
    classes: [...host.classList].filter((token) => token !== 'hydrated').sort(),
    props: Object.fromEntries(
      [...host.attributes]
        .filter(({ name }) => ['size', 'variant', 'surface'].includes(name))
        .map(({ name, value }) => [name, value]),
    ),
  }));
}

const initial = [
  { classes: ['initial', 'tile'], props: { variant: 'outlined' } },
  { classes: ['large', 'portrait'], props: { size: 'xl' } },
  { classes: ['compact', 'results'], props: { size: 'sm', surface: 'card' } },
];

it('S13 hydrates real server output and reconciles each presentation prop', async () => {
  const { container, scene } = await serverFixture();
  expect(presentation(scene)).toEqual(initial);
  const hosts = [...scene.children];
  const activate = vi.fn();
  const error = vi.spyOn(console, 'error');
  const warn = vi.spyOn(console, 'warn');
  const recoverable = vi.fn();
  const ref = createRef<HTMLElement>();
  // Hydrate the original server attributes before connection lets Stencil
  // add its own markers and reflected defaults.
  const root = hydrateRoot(
    container,
    hydrationScene(wrappers, 'initial', { ref, onActivate: activate, warnOnMismatch: true }),
    { onRecoverableError: recoverable },
  );
  try {
    await expect.poll(() => ref.current).toBe(scene);
    document.body.append(container);
    await expect.poll(() => hosts.every((node) => node.classList.contains('hydrated'))).toBe(true);
    expect([...scene.children]).toEqual(hosts);
    expect(presentation(scene)).toEqual(initial);
    for (const host of hosts) host.classList.add('app-owned');

    const card = scene.querySelector('ki-card');
    assert.exists(card);
    const event = new CustomEvent('ki-activate');
    card.dispatchEvent(event);
    expect(activate).toHaveBeenCalledExactlyOnceWith(event);

    flushSync(() => {
      root.render(hydrationScene(wrappers, 'updated'));
    });
    await expect
      .poll(() => presentation(scene))
      .toEqual([
        { classes: ['app-owned', 'tile', 'updated'], props: { variant: 'filled' } },
        { classes: ['app-owned', 'portrait', 'small'], props: { size: 'sm' } },
        { classes: ['app-owned', 'embedded', 'results'], props: { size: 'md', surface: 'none' } },
      ]);
    flushSync(() => {
      root.render(hydrationScene(wrappers, 'removed'));
    });
    await expect
      .poll(() => presentation(scene))
      .toEqual(hosts.map(() => ({ classes: ['app-owned'], props: {} })));
    expect(hosts.every((node) => node.classList.contains('hydrated'))).toBe(true);
    card.dispatchEvent(event);
    expect(activate).toHaveBeenCalledTimes(1);
    expect(recoverable).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  } finally {
    root.unmount();
    container.remove();
    error.mockRestore();
    warn.mockRestore();
  }
});

it('S13 reuses already upgraded server hosts and preserves their classes', async () => {
  const { container, scene } = await serverFixture();
  expect(presentation(scene)).toEqual(initial);
  const hosts = [...scene.children];
  const ref = createRef<HTMLElement>();
  const recoverable = vi.fn();
  let root: ReturnType<typeof hydrateRoot> | undefined;
  document.body.append(container);
  try {
    await expect.poll(() => hosts.every((node) => node.classList.contains('hydrated'))).toBe(true);
    for (const host of hosts) {
      expect(customElements.get(host.localName)).toBeDefined();
      expect(host.shadowRoot).not.toBeNull();
      host.classList.add('app-owned');
    }
    const classes = hosts.map((host) => [...host.classList].sort());

    root = hydrateRoot(container, hydrationScene(wrappers, 'initial', { ref }), {
      onRecoverableError: recoverable,
    });
    await expect.poll(() => ref.current).toBe(scene);
    expect(container.firstElementChild).toBe(scene);
    expect(scene.children).toHaveLength(hosts.length);
    for (const [index, host] of hosts.entries()) {
      expect(scene.children[index]).toBe(host);
      expect([...host.classList].sort()).toEqual(classes[index]);
      expect(host.classList.contains('hydrated')).toBe(true);
      expect(host.classList.contains('app-owned')).toBe(true);
    }
    expect(recoverable).not.toHaveBeenCalled();
  } finally {
    root?.unmount();
    container.remove();
  }
});

it('S13 reports an authored class mismatch when the caller enables hydration warnings', async () => {
  const { container, scene } = await serverFixture();
  scene.querySelector('ki-card')?.setAttribute('class', 'mismatched');
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const ref = createRef<HTMLElement>();
  const root = hydrateRoot(
    container,
    hydrationScene(wrappers, 'initial', { ref, warnOnMismatch: true }),
  );
  try {
    await expect.poll(() => ref.current).toBe(scene);
    expect(error.mock.calls.flat()).toEqual(
      expect.arrayContaining([expect.stringMatching(/did not match|didn't match|hydration/iu)]),
    );
  } finally {
    root.unmount();
    error.mockRestore();
  }
});
