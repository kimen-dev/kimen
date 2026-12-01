import { afterEach, expect, it, vi } from 'vitest';
import { isShadowRenderPending } from '../browser-tests/rendered';

afterEach(() => vi.unstubAllGlobals());

function host({
  display,
  visible,
  painted = false,
}: {
  display: string;
  visible: boolean;
  painted?: boolean;
}): Element {
  vi.stubGlobal('getComputedStyle', () => ({ display }));
  return {
    checkVisibility: () => visible,
    shadowRoot: { hasChildNodes: () => painted },
  } as unknown as Element;
}

it('does not wait for an unslotted declaration with an empty shadow root', () => {
  expect(isShadowRenderPending(host({ display: '', visible: false }))).toBe(false);
});

it('still waits for empty shadow roots that have visible content to render', () => {
  expect(isShadowRenderPending(host({ display: 'block', visible: true }))).toBe(true);
  expect(isShadowRenderPending(host({ display: 'contents', visible: false }))).toBe(true);
  expect(isShadowRenderPending(host({ display: 'block', visible: true, painted: true }))).toBe(
    false,
  );
});
