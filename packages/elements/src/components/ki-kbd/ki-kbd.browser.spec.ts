// @spec:188-ki-kbd
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-kbd.js';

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

function mount(markup: string): HTMLElement {
  fixture.innerHTML = markup;
  return required(fixture.querySelector('ki-kbd'));
}

it('S1: renders separate keycaps for the platform modifier and K', async () => {
  const host = mount('<ki-kbd keys="Mod+K"></ki-kbd>');
  await expect
    .poll(() =>
      caps(host).map((cap) => cap.querySelector('[aria-hidden]')?.textContent ?? cap.textContent),
    )
    .toEqual([/Mac|iPhone|iPad|iPod/u.test(navigator.platform) ? '⌘' : 'Ctrl', 'K']);
});

it('S2: supplies spoken names for the Apple glyphs', async () => {
  const host = mount('<ki-kbd keys="Command+Enter" command-label="Comando"></ki-kbd>');
  await expect.poll(() => host.shadowRoot?.querySelectorAll('[aria-hidden="true"]').length).toBe(2);
  expect(caps(host).map((cap) => cap.querySelector('.spoken')?.textContent)).toEqual([
    'Comando',
    'Enter',
  ]);
  await expectAccessible(fixture);
});

it('S3: paints the reassigned keycap surface', async () => {
  const host = mount('<ki-kbd style="--ki-kbd-cap-bg: rgb(244, 224, 214)" keys="K"></ki-kbd>');
  await expect
    .poll(() => getComputedStyle(required(caps(host)[0])).backgroundColor)
    .toBe('rgb(244, 224, 214)');
});

function caps(host: HTMLElement): HTMLElement[] {
  return Array.from(host.shadowRoot?.querySelectorAll<HTMLElement>('[part="key"]') ?? []);
}
