// @spec:001-tokens-theming
// @spec:019-ki-avatar
import pageContractCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css/core?raw';
import avatarCss from '@kimen/tokens/css/ki-avatar?raw';
import { expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-avatar.js';

it('S18 holds the host square and alignment in stretch and inline layouts', async () => {
  const style = document.createElement('style');
  style.textContent =
    tokensCss +
    avatarCss +
    pageContractCss +
    'ki-avatar[size="xl"] { --ki-avatar-xl-size: 4.5rem; }';
  document.head.append(style);
  const scene = document.createElement('main');
  scene.innerHTML = `
    <div style="display: flex; align-items: stretch; block-size: 96px">
      <ki-avatar id="stretch" initials="AV"></ki-avatar>
    </div>
    <p id="inline"><span id="before">Before</span>
      <ki-avatar id="inline-avatar" initials="AV"></ki-avatar>
      <span id="after">After</span>
    </p>
    <div style="display: flex; align-items: stretch">
      ${['xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'unknown']
        .map((size) => `<ki-avatar id="${size}" size="${size}" initials="AV"></ki-avatar>`)
        .join('')}
      <ki-avatar id="hidden" hidden></ki-avatar>
    </div>`;
  document.body.append(scene);
  try {
    expect(customElements.get('ki-avatar')).toBeUndefined();
    await document.fonts.ready;
    const boxes = () =>
      Object.fromEntries(
        [...scene.querySelectorAll('[id]')].map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return [element.id, { x, y, width, height }];
        }),
      );
    const before = boxes();
    expect(before.stretch).toMatchObject({ width: 40, height: 40 });
    expect(before.xxs).toMatchObject({ width: 20, height: 20 });
    expect(before.xl).toMatchObject({ width: 72, height: 72 });
    expect(before.unknown).toMatchObject({ width: 40, height: 40 });
    expect(before.hidden).toMatchObject({ width: 0, height: 0 });

    defineCustomElement();
    expect(boxes()).toEqual(before);
    await expect
      .poll(() =>
        [...scene.querySelectorAll('ki-avatar')].every((avatar) =>
          avatar.shadowRoot?.querySelector('[part="avatar"]'),
        ),
      )
      .toBe(true);
    expect(boxes()).toEqual(before);
  } finally {
    scene.remove();
    style.remove();
  }
});
