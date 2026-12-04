// @spec:001-tokens-theming
// @spec:019-ki-avatar
// @spec:087-ki-empty-state
import pageContractCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css/core?raw';
import avatarCss from '@kimen/tokens/css/ki-avatar?raw';
import emptyStateCss from '@kimen/tokens/css/ki-empty-state?raw';
import { assert, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { defineCustomElement as defineAvatar } from '../dist/components/ki-avatar.js';
import { defineCustomElement as defineEmptyState } from '../dist/components/ki-empty-state.js';

const locales = {
  es: {
    heading: 'No hay informes',
    description:
      'Prueba con otros términos de búsqueda o elimina los filtros para ver todos los informes que tu equipo ha guardado.',
    action: 'Borrar los filtros',
  },
  en: {
    heading: 'No reports found',
    description:
      'Try a different search or clear your filters to see all the reports your team has saved in this collection.',
    action: 'Clear filters',
  },
};

// The Empty State guide places a localized, in-flow sizing copy in the same
// grid cell as the component. The neighboring action is a native form button.
const recipe = `
  body { margin: 0; }
  .avatar-row { display: flex; }
  .empty-region { display: grid; }
  .empty-region > * { grid-area: 1 / 1; }
  .empty-reservation {
    visibility: hidden;
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: var(--ki-empty-state-max-width);
    justify-self: center;
    padding: var(--ki-empty-state-padding);
    text-align: center;
    overflow-wrap: anywhere;
  }
  .empty-reservation-heading {
    font-family: var(--ki-empty-state-heading-font-family);
    font-size: var(--ki-empty-state-heading-size-sm);
    font-weight: var(--ki-empty-state-heading-weight);
    line-height: var(--ki-empty-state-heading-line-height-sm);
  }
  .empty-reservation-copy {
    font-size: var(--ki-empty-state-description-size);
    line-height: var(--ki-empty-state-description-line-height);
  }
  ki-avatar[size="xl"] { --ki-avatar-xl-size: 4.5rem; }
`;

function fixture(lang: keyof typeof locales): string {
  const { heading, description, action } = locales[lang];
  return `<form lang="${lang}">
    <div class="avatar-row"><ki-avatar size="xl" initials="KA"></ki-avatar></div>
    <div class="empty-region">
      <div class="empty-reservation" aria-hidden="true">
        <div class="empty-reservation-heading">${heading}</div>
        <div class="empty-reservation-copy">${description}</div>
      </div>
      <ki-empty-state size="sm" heading="${heading}"><p>${description}</p></ki-empty-state>
    </div>
    <button type="submit">${action}</button>
  </form>`;
}

function boxes(root: ParentNode) {
  return [...root.querySelectorAll('ki-avatar, .empty-region, ki-empty-state, button')].map(
    (element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    },
  );
}

function expectSameBoxes(before: ReturnType<typeof boxes>, after: ReturnType<typeof boxes>) {
  expect(after).toHaveLength(before.length);
  for (const [index, initial] of before.entries()) {
    const next = after[index];
    assert.exists(next);
    for (const axis of ['x', 'y', 'width', 'height'] as const) {
      expect(
        Math.abs(initial[axis] - next[axis]),
        `box ${String(index)}, ${axis}`,
      ).toBeLessThanOrEqual(1);
    }
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

it('S18 S15 preserve avatar, localized empty region and neighboring button boxes across registration', async () => {
  const style = document.createElement('style');
  style.textContent = tokensCss + avatarCss + emptyStateCss + pageContractCss + recipe;
  document.head.append(style);
  const scene = document.createElement('main');
  scene.innerHTML = fixture('es') + fixture('en');
  const sizes = document.createElement('div');
  sizes.className = 'avatar-row';
  sizes.innerHTML =
    ['xxs', 'xs', 'sm', '', 'lg', 'xl', 'unknown']
      .map((size) => `<ki-avatar ${size ? `size="${size}"` : ''} initials="AV"></ki-avatar>`)
      .join('') + '<ki-avatar hidden></ki-avatar>';
  scene.append(sizes);
  document.body.append(scene);
  try {
    expect(customElements.get('ki-avatar')).toBeUndefined();
    expect(customElements.get('ki-empty-state')).toBeUndefined();
    await document.fonts.ready;

    await page.viewport(1280, 900);
    const wide = boxes(scene);
    await page.viewport(412, 900);
    const narrow = boxes(scene);

    defineAvatar();
    defineEmptyState();
    expectSameBoxes(narrow, boxes(scene));
    const rendered = () =>
      [...scene.querySelectorAll('ki-avatar:not([hidden]), ki-empty-state')].every((host) =>
        host.shadowRoot?.querySelector('[part="avatar"], [part="heading"]'),
      );
    await expect.poll(rendered).toBe(true);
    const firstRendered = boxes(scene);

    await nextFrame();
    expectSameBoxes(narrow, boxes(scene));
    expectSameBoxes(narrow, firstRendered);
    await page.viewport(1280, 900);
    expectSameBoxes(wide, boxes(scene));

    const avatarSizes = boxes(sizes).map(({ width, height }) => [width, height] as const);
    expect(avatarSizes.at(-1)).toEqual([0, 0]);
    expect(avatarSizes[6]).toEqual(avatarSizes[3]); // unknown falls back to md
    expect(avatarSizes[5]).toEqual([72, 72]); // application token override
    expect(avatarSizes.slice(0, -1).every(([width, height]) => width === height && width > 0)).toBe(
      true,
    );

    await page.viewport(412, 900);
    const empty = scene.querySelector('ki-empty-state');
    const description = empty?.querySelector('p');
    assert.exists(empty);
    assert.exists(description);
    const initialHeight = empty.getBoundingClientRect().height;
    description.textContent = locales.es.description.repeat(5);
    await expect.poll(() => empty.getBoundingClientRect().height).toBeGreaterThan(initialHeight);
  } finally {
    scene.remove();
    style.remove();
  }
});
