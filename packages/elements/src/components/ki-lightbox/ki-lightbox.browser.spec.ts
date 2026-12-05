// @spec:235-ki-lightbox
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { expectFocused } from '../../../browser-tests/release-focus';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';

import { swipeImages } from './gallery';

interface Point {
  x: number;
  y: number;
}
const browser = commands as unknown as {
  emulateHoverCapability(capability: 'hover' | 'none' | null): Promise<boolean>;
  swipeWithCoarsePointer(selector: string): Promise<void>;
  pressAndReleasePointer(start: Point, end: Point): Promise<void>;
};

const fixture = document.createElement('main');
const styles = document.createElement('style');

beforeAll(() => {
  defineAllComponents();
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

const hills = new URL('../ki-image/fixtures/hills.svg?no-inline', import.meta.url).href;
const coast = new URL(
  '../../../../catalog/browser-tests/fixtures/wide.svg?no-inline',
  import.meta.url,
).href;

function gallery(index = 0, invoker = false) {
  fixture.innerHTML = `
    <ki-image src="${hills}" alt="Coast" lightbox="gallery" lightbox-item="coast" loading="eager"></ki-image>
    <ki-lightbox id="gallery" index="${String(index)}" ${invoker ? '' : 'open'}>
      <ki-lightbox-item id="dunes" src="${hills}" alt="Dunes"></ki-lightbox-item>
      <ki-lightbox-item id="coast" src="${coast}" alt="Coast" caption="View from the ridge"></ki-lightbox-item>
    </ki-lightbox>`;
  const viewer = fixture.querySelector('ki-lightbox');
  if (!viewer) throw new Error('Missing lightbox');
  return viewer;
}

function swipeGallery() {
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

async function expectOneAdvance(viewer: HTMLElement, changes: readonly number[]) {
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

function stageOf(viewer: HTMLElement): HTMLDivElement {
  const stage = viewer.shadowRoot?.querySelector<HTMLDivElement>('[part="stage"]');
  if (!stage) throw new Error('Missing stage');
  return stage;
}

async function displayed(viewer: HTMLElement, name: string, src: string) {
  const image = () =>
    viewer.shadowRoot?.querySelector('[part="stage"] ki-image')?.shadowRoot?.querySelector('img');
  await expect.poll(() => image()?.currentSrc ?? '').toBe(src);
  await expect.poll(() => image()?.naturalWidth ?? 0).toBeGreaterThan(0);
  const native = image();
  if (!native) throw new Error('Missing loaded image');
  expect(native.alt).toBe(name);
  return native;
}

it('S1: Next updates the image, caption and position', async () => {
  const viewer = gallery();
  await displayed(viewer, 'Dunes', hills);
  await page.getByRole('button', { name: 'Next image' }).click();
  await displayed(viewer, 'Coast', coast);
  await expect.element(page.getByText('View from the ridge')).toBeVisible();
  await expect
    .element(page.getByRole('status').filter({ hasText: '2 of 2' }))
    .toHaveTextContent('2 of 2');
});

it('S2: Escape returns focus to the image that opened the viewer', async () => {
  const viewer = gallery(0, true);
  const opener = page.getByRole('button', { name: 'Open image: Coast' });
  await opener.click();
  await displayed(viewer, 'Coast', coast);
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
  await userEvent.keyboard('[Escape]');
  await expect.poll(() => viewer.open).toBe(false);
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).not.toBeInTheDocument();
  await expectFocused(opener);
});

it('S3: the modal and thumbnail expose the active image and position', async () => {
  gallery(1);
  const dialog = page.getByRole('dialog', { name: 'Coast' });
  await expect.element(dialog).toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Coast' }))
    .toHaveAttribute('aria-current', 'true');
  await expect
    .element(page.getByRole('status').filter({ hasText: '2 of 2' }))
    .toHaveTextContent('2 of 2');
  const native = dialog.element();
  expect(native.matches('dialog:modal')).toBe(true);
  await expectAccessible(native);
});

it('S4: a trusted mouse swipe advances the viewer by one image', async () => {
  const { viewer, changes } = swipeGallery();
  await displayed(viewer, swipeImages[0].alt, swipeImages[0].src);
  const stage = stageOf(viewer);
  const { left, top, width, height } = stage.getBoundingClientRect();
  const y = top + height / 2;
  let capturedMouse = false;
  stage.addEventListener('gotpointercapture', (event) => {
    capturedMouse = event.isTrusted && event.pointerType === 'mouse';
  });
  await browser.pressAndReleasePointer(
    { x: left + width * 0.75, y },
    { x: left + width * 0.25, y },
  );
  expect(capturedMouse).toBe(true);
  await expectOneAdvance(viewer, changes);
});

it('S4: a trusted touch swipe advances the viewer by one image', async (context) => {
  if (server.browser !== 'chromium') {
    // The pinned Touchscreen exposes tap even with hasTouch enabled.
    // A dispatched TouchEvent is untrusted. See the release device checklist
    // for the trusted touch gesture on Firefox and Safari hardware.
    markBrowserNotApplicable(context, 'trusted-touch-swipe');
  }
  const { viewer, changes } = swipeGallery();
  await displayed(viewer, swipeImages[0].alt, swipeImages[0].src);
  expect(await browser.emulateHoverCapability('none')).toBe(true);
  const stage = stageOf(viewer);
  let capturedTouch = false;
  stage.addEventListener('gotpointercapture', (event) => {
    capturedTouch = event.isTrusted && event.pointerType === 'touch';
  });
  try {
    await browser.swipeWithCoarsePointer('ki-lightbox [part="stage"]');
    expect(capturedTouch).toBe(true);
    await expectOneAdvance(viewer, changes);
  } finally {
    await browser.emulateHoverCapability(null);
  }
});

it('S5: Zoom in magnifies the loaded image inside the stage', async () => {
  const viewer = gallery(1);
  const zoom = page.getByRole('button', { name: 'Zoom in' });
  await expect.element(zoom).toBeVisible();
  const image = await displayed(viewer, 'Coast', coast);
  const width = image.getBoundingClientRect().width;
  const stage = stageOf(viewer);
  const stageWidth = stage.clientWidth;
  await zoom.click();
  await expect.poll(() => image.getBoundingClientRect().width).toBeGreaterThan(width);
  expect(stage.clientWidth).toBeLessThanOrEqual(stageWidth);
});

it('S10: pans a zoomed image with a mouse without changing the displayed image', async () => {
  const viewer = gallery();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await displayed(viewer, 'Dunes', hills);
  const stage = stageOf(viewer);
  const box = stage.getBoundingClientRect();
  const start = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  await browser.pressAndReleasePointer(start, { x: start.x - 55, y: start.y - 35 });
  expect(stage.scrollLeft).toBeGreaterThan(0);
  expect(stage.scrollTop).toBeGreaterThan(0);
  await displayed(viewer, 'Dunes', hills);
  await expect
    .element(page.getByRole('status').filter({ hasText: '1 of 2' }))
    .toHaveTextContent('1 of 2');
});

it('S9: an awaited hide allows an immediate show of another image', async () => {
  const viewer = gallery();
  await expect.element(page.getByRole('dialog', { name: 'Dunes' })).toBeVisible();
  await viewer.hide();
  expect(viewer.open).toBe(false);
  await viewer.show(1);
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
  await displayed(viewer, 'Coast', coast);
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    }),
  );
  expect(viewer.open).toBe(true);
  expect(page.getByRole('dialog', { name: 'Coast' }).element().matches(':modal')).toBe(true);
});

it('S6: the image stage follows its component token', async () => {
  const viewer = gallery(1);
  viewer.style.setProperty('--ki-lightbox-stage-bg', 'rgb(225, 228, 230)');
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
  const stage = viewer.shadowRoot?.querySelector('[part="stage"]');
  if (!stage) throw new Error('Missing stage');
  expect(getComputedStyle(stage).backgroundColor).toBe('rgb(225, 228, 230)');
});

it('S7: a right arrow advances the gallery', async () => {
  const viewer = gallery();
  await expect.element(page.getByRole('dialog', { name: 'Dunes' })).toBeVisible();
  await displayed(viewer, 'Dunes', hills);
  await userEvent.keyboard('[ArrowRight]');
  await displayed(viewer, 'Coast', coast);
});

it('S8: Download targets the displayed image', async () => {
  gallery(1);
  const download = page.getByRole('link', { name: 'Download image' });
  await expect.element(download).toHaveAttribute('download');
  expect((download.element() as HTMLAnchorElement).href).toBe(coast);
});

it('S2: the same invoker receives focus if the thumbnail fails while open', async () => {
  const viewer = gallery(0, true);
  const source = fixture.querySelector('ki-image');
  if (!source) throw new Error('Missing thumbnail');
  const opener = page.getByRole('button', { name: 'Open image: Coast' });
  await opener.click();
  const button = opener.element();
  await displayed(viewer, 'Coast', coast);
  source.src = '/__ki-image/missing-thumbnail.svg';
  await expect.poll(() => source.shadowRoot?.querySelector('[part="fallback"]')).toBeTruthy();
  await userEvent.keyboard('[Escape]');
  await expectFocused(opener);
  expect(opener.element()).toBe(button);
});
