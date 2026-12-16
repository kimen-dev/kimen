// @spec:123-ki-carousel
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { parkPointer } from '../../../browser-tests/axe';
import { liveDemoMarkup } from '../../../browser-tests/doc-example-markdown';
import { defineCustomElement } from '../../../dist/components/ki-carousel-item.js';
import { defineCustomElement as defineCarousel } from '../../../dist/components/ki-carousel.js';

import { defineCustomElement as defineLink } from '../../../dist/components/ki-link.js';

const fixture = document.createElement('main');
const styles = document.createElement('style');

beforeAll(() => {
  defineCustomElement();
  defineCarousel();
  defineLink();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S20 projects the item link into the visible slide', async () => {
  fixture.innerHTML = `<ki-carousel label="Highlights">
    <ki-carousel-item><a href="#guide">Learn more</a></ki-carousel-item>
  </ki-carousel>`;

  await expect
    .element(page.getByRole('group', { name: '1 of 1' }).getByRole('link', { name: 'Learn more' }))
    .toBeVisible();
});

it('follows the documented Tour link to its guide', async () => {
  const docs =
    Object.values(
      import.meta.glob<string>('./docs/site.mdx', {
        eager: true,
        import: 'default',
        query: '?raw',
      }),
    )[0] ?? '';
  fixture.innerHTML = liveDemoMarkup(docs)[0] ?? '';
  const url = location.href;
  try {
    await userEvent.click(page.getByRole('link', { name: 'Read the guide' }));
    await expect
      .poll(() => fixture.querySelector(':target')?.textContent)
      .toContain('choose a theme');
  } finally {
    history.replaceState(null, '', url);
  }
});
