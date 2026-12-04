// @spec:087-ki-empty-state
import pageContractCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css/core?raw';
import emptyStateCss from '@kimen/tokens/css/ki-empty-state?raw';
import { assert, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-empty-state.js';
import guide from '../src/components/ki-empty-state/docs/site.mdx?raw';

const identifier = 'report'.repeat(30);
const cases = [
  {
    lang: 'es',
    dir: 'ltr',
    heading: 'No hay informes',
    message: 'Busca por otro identificador',
    action: 'Borrar los filtros',
  },
  {
    lang: 'en',
    dir: 'ltr',
    heading: 'No reports found',
    message: 'Search for another identifier',
    action: 'Clear filters',
  },
  {
    lang: 'ar',
    dir: 'rtl',
    heading: 'لا توجد تقارير',
    message: 'ابحث عن معرّف آخر',
    action: 'مسح عوامل التصفية',
  },
];

function renderFixture(markup: string, root: HTMLElement) {
  for (const { lang, dir, heading, message, action } of cases) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    const form = template.content.querySelector('form');
    const fallbackHeading = form?.querySelector('.empty-reservation-heading');
    const fallbackCopy = form?.querySelector('.empty-reservation-copy');
    const state = form?.querySelector('ki-empty-state');
    const copy = state?.querySelector('p');
    const submit = form?.querySelector('button');
    assert.exists(form);
    assert.exists(fallbackHeading);
    assert.exists(fallbackCopy);
    assert.exists(state);
    assert.exists(copy);
    assert.exists(submit);
    form.lang = lang;
    form.dir = dir;
    fallbackHeading.textContent = heading;
    fallbackCopy.textContent = `${message} ${identifier}`;
    state.setAttribute('heading', heading);
    copy.textContent = fallbackCopy.textContent;
    submit.textContent = action;
    root.append(form);
  }
}

function boxes(scene: ParentNode) {
  return [...scene.querySelectorAll('.empty-region, ki-empty-state, button')].map((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  });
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

function expectContained(scene: HTMLElement, stage: string, wrappedCopy?: string) {
  for (const region of scene.querySelectorAll('.empty-region')) {
    const label = `${region.closest('form')?.lang ?? ''} ${stage}`;
    expect(region.scrollWidth, label).toBeLessThanOrEqual(region.clientWidth);
    if (wrappedCopy === undefined) continue;
    const copy = region.querySelector(wrappedCopy);
    assert.exists(copy);
    expect(getComputedStyle(copy).visibility, label).toBe('visible');
    const text = document.createRange();
    text.selectNodeContents(copy);
    const rects = [...text.getClientRects()];
    expect(rects.length, `${label} wraps its visible text`).toBeGreaterThan(1);
    const bounds = region.getBoundingClientRect();
    for (const rect of rects) {
      expect(rect.left, label).toBeGreaterThanOrEqual(bounds.left - 1);
      expect(rect.right, label).toBeLessThanOrEqual(bounds.right + 1);
    }
  }
}

it('S15 holds a localized empty region and its submit button through registration', async () => {
  const markup = /\x60{3}html\n([\s\S]*?)\n\x60{3}/u.exec(guide)?.[1];
  const recipe = /\x60{3}css\n([\s\S]*?)\n\x60{3}/u.exec(guide)?.[1];
  assert.exists(markup);
  assert.exists(recipe);
  const style = document.createElement('style');
  style.textContent = tokensCss + emptyStateCss + pageContractCss + recipe;
  document.head.append(style);
  const scene = document.createElement('main');
  renderFixture(markup, scene);
  document.body.append(scene);
  try {
    expect(customElements.get('ki-empty-state')).toBeUndefined();
    await document.fonts.ready;
    await page.viewport(1280, 900);
    const wide = boxes(scene);
    expectContained(scene, 'wide before registration');
    await page.viewport(412, 900);
    const narrow = boxes(scene);
    expectContained(scene, 'narrow before registration', '.empty-reservation-copy');
    const fallback = scene.querySelector('.empty-reservation');
    assert.exists(fallback);
    expect(getComputedStyle(fallback).visibility).toBe('visible');

    defineCustomElement();
    expectSameBoxes(narrow, boxes(scene));
    expectContained(scene, 'narrow during registration');
    await expect
      .poll(() =>
        [...scene.querySelectorAll('ki-empty-state')].every(
          (host) =>
            host.classList.contains('hydrated') &&
            host.shadowRoot?.querySelector('[part="heading"]'),
        ),
      )
      .toBe(true);
    expectSameBoxes(narrow, boxes(scene));
    expectContained(scene, 'narrow after registration', 'ki-empty-state > p');
    expect(getComputedStyle(fallback).visibility).toBe('hidden');
    await page.viewport(1280, 900);
    expectSameBoxes(wide, boxes(scene));
    expectContained(scene, 'wide after registration');

    const state = scene.querySelector('form[dir="rtl"] ki-empty-state');
    const copy = state?.querySelector('p');
    assert.exists(state);
    assert.exists(copy);
    const height = state.getBoundingClientRect().height;
    copy.textContent = identifier.repeat(5);
    await expect.poll(() => state.getBoundingClientRect().height).toBeGreaterThan(height);
    expectContained(scene, 'wide with a longer message');
  } finally {
    scene.remove();
    style.remove();
  }
});
