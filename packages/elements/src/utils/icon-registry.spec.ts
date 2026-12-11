// @spec:069-ki-icon
import { expect, it, vi } from 'vitest';

import { getIcon, registerIcon, subscribeIcons } from './icon-registry.mjs';

const v1 = Symbol.for('kimen.icon-registry.v1');
const listenersKey = Symbol.for('kimen.icon-registry.listeners.v1');

it('S16 tells a listener about a glyph that registers later, once, and stops on request', () => {
  const heard = vi.fn();
  const stop = subscribeIcons(heard);

  registerIcon('registry-spec-late', '<path d="M0 0" />');
  registerIcon('registry-spec-late', '<path d="M0 0" />');
  registerIcon('registry-spec-late', '<path d="M1 1" />');
  stop();
  registerIcon('registry-spec-after-stop', '<path d="M2 2" />');

  expect(heard.mock.calls).toEqual([['registry-spec-late'], ['registry-spec-late']]);
  expect(getIcon('registry-spec-late')).toBe('<path d="M1 1" />');
});

it('S16 keeps the v1 Map and puts the listeners under a second key', () => {
  registerIcon('registry-spec-shape', '<path d="M3 3" />');
  subscribeIcons(() => undefined)();

  const registry = (globalThis as Record<symbol, unknown>)[v1];
  expect(registry).toBeInstanceOf(Map);
  expect((registry as Map<string, string>).get('registry-spec-shape')).toBe('<path d="M3 3" />');
  expect((globalThis as Record<symbol, unknown>)[listenersKey]).toBeInstanceOf(Set);
});

it('S16 lets a build that only knows the v1 Map register without listeners', () => {
  const registry = (globalThis as Record<symbol, Map<string, string>>)[v1];
  registry?.set('registry-spec-v1-only', '<path d="M4 4" />');

  expect(getIcon('registry-spec-v1-only')).toBe('<path d="M4 4" />');
});
