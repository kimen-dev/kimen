// @spec:278-orbit-theme
import { afterEach, expect, it } from 'vitest';
import { commands } from 'vitest/browser';

import full from '@kimen/tokens/css?raw';
import core from '@kimen/tokens/css/core?raw';
import buttonTokens from '@kimen/tokens/css/ki-button?raw';
import orbit from '@kimen/tokens/css/orbit?raw';
import { defineCustomElement } from '../dist/components/ki-button.js';

const { emulateColorScheme } = commands as unknown as {
  emulateColorScheme: (scheme: 'dark' | 'light') => Promise<void>;
};
const root = document.documentElement;
const light = 'rgb(247, 247, 248)';
const dark = 'rgb(19, 19, 22)';

function mount(tokens: string): HTMLElement {
  const styles = document.createElement('style');
  styles.id = 'orbit-test-tokens';
  styles.textContent = `${tokens}\n${orbit}`;
  document.head.append(styles);
  const scope = document.createElement('section');
  scope.style.backgroundColor = 'var(--ki-surface-s0)';
  scope.style.padding = '48px';
  scope.innerHTML = '<ki-button variant="primary">Save</ki-button>';
  document.body.append(scope);
  defineCustomElement();
  return scope;
}

afterEach(async () => {
  document.getElementById('orbit-test-tokens')?.remove();
  document.body.replaceChildren();
  root.removeAttribute('data-ki-theme');
  root.removeAttribute('data-ki-color-scheme');
  await emulateColorScheme('light');
});

it.each([
  { name: 'full', tokens: full },
  { name: 'split', tokens: `${core}\n${buttonTokens}` },
])('S1 the Orbit region styles its control with the $name token sheets', async ({ tokens }) => {
  await emulateColorScheme('light');
  const scope = mount(tokens);
  const outsideColor = getComputedStyle(scope).backgroundColor;

  scope.setAttribute('data-ki-theme', 'orbit');

  expect(outsideColor).not.toBe(light);
  expect(getComputedStyle(scope).backgroundColor).toBe(light);
  const host = scope.querySelector('ki-button');
  await expect.poll(() => host?.shadowRoot?.querySelector('button') ?? null).not.toBeNull();
  const button = host?.shadowRoot?.querySelector('button');
  if (!button) throw new Error('The control must render its button');
  const paint = getComputedStyle(button);
  expect(paint.backgroundColor).toBe('rgb(91, 75, 219)');
  expect(paint.fontFamily).toMatch(/^Inter,/u);
  expect(paint.fontSize).toBe('13px');
  expect(paint.borderStartStartRadius).toBe('8px');
  expect(paint.blockSize).toBe('32px');
});

it('S2 the Orbit canvas follows a change in the system appearance', async () => {
  const scope = mount(full);
  root.setAttribute('data-ki-theme', 'orbit');

  await emulateColorScheme('dark');
  expect(getComputedStyle(scope).backgroundColor).toBe(dark);
  await emulateColorScheme('light');
  expect(getComputedStyle(scope).backgroundColor).toBe(light);
});

it.each([
  { pinned: 'dark', system: 'light', canvas: dark },
  { pinned: 'light', system: 'dark', canvas: light },
] as const)(
  'S3 pins $pinned when the system prefers $system',
  async ({ pinned, system, canvas }) => {
    await emulateColorScheme(system);
    const scope = mount(full);
    root.setAttribute('data-ki-theme', 'orbit');
    scope.setAttribute('data-ki-color-scheme', pinned);

    expect(getComputedStyle(scope).backgroundColor).toBe(canvas);
  },
);
