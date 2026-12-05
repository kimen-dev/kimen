import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { swipeImages } from '../src/components/ki-lightbox/gallery';

export function swipeGallery(fixture: HTMLElement): {
  viewer: HTMLKiLightboxElement;
  changes: number[];
} {
  fixture.innerHTML = `<ki-lightbox open>${swipeImages
    .map(
      ({ id, src, alt }) =>
        `<ki-lightbox-item id="${id}" src="${src}" alt="${alt}"></ki-lightbox-item>`,
    )
    .join('')}</ki-lightbox>`;
  const viewer = fixture.querySelector('ki-lightbox');
  if (!viewer) throw new Error('Missing swipe gallery');
  const changes: number[] = [];
  viewer.addEventListener('kiImageChange', (event) => {
    changes.push((event as CustomEvent<{ index: number }>).detail.index);
  });
  return { viewer, changes };
}

export async function expectOneAdvance(
  viewer: HTMLElement,
  changes: readonly number[],
): Promise<void> {
  const middle = swipeImages[1];
  await displayed(viewer, middle.alt, middle.src);
  await expect
    .element(page.getByRole('button', { name: middle.alt }))
    .toHaveAttribute('aria-current', 'true');
  await expect
    .element(page.getByRole('status').filter({ hasText: '2 of 3' }))
    .toHaveTextContent('2 of 3');
  expect(changes).toEqual([1]);
}

export function stageOf(viewer: HTMLElement): HTMLDivElement {
  const stage = viewer.shadowRoot?.querySelector<HTMLDivElement>('[part="stage"]');
  if (!stage) throw new Error('Missing stage');
  return stage;
}

export async function displayed(
  viewer: HTMLElement,
  name: string,
  src: string,
): Promise<HTMLImageElement> {
  const image = () =>
    viewer.shadowRoot?.querySelector('[part="stage"] ki-image')?.shadowRoot?.querySelector('img');
  await expect.poll(() => image()?.currentSrc ?? '').toBe(src);
  await expect.poll(() => image()?.naturalWidth ?? 0).toBeGreaterThan(0);
  const native = image();
  if (!native) throw new Error('Missing loaded image');
  expect(native.alt).toBe(name);
  return native;
}
