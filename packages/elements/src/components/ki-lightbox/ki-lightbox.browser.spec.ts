// @spec:235-ki-lightbox
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible } from '../../../browser-tests/axe';

const fixture = document.createElement('main');
const styles = document.createElement('style');

beforeAll(() => {
  defineAllComponents();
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

const hills = new URL('../ki-image/fixtures/hills.svg?no-inline', import.meta.url).href;
const coast = new URL(
  '../../../../catalog/browser-tests/fixtures/wide.svg?no-inline',
  import.meta.url,
).href;

function gallery(index = 0, invoker = false) {
  fixture.innerHTML = `
    <ki-image src="${coast}" alt="Coast" lightbox="gallery"></ki-image>
    <ki-lightbox id="gallery" index="${String(index)}" ${invoker ? '' : 'open'}>
      <ki-lightbox-item src="${hills}" alt="Dunes"></ki-lightbox-item>
      <ki-lightbox-item src="${coast}" alt="Coast" caption="View from the ridge"></ki-lightbox-item>
    </ki-lightbox>`;
  const viewer = fixture.querySelector('ki-lightbox');
  if (!viewer) throw new Error('Missing lightbox');
  return viewer;
}

it('S1: Next updates the image, caption and position', async () => {
  gallery();
  await page.getByRole('button', { name: 'Next image' }).click();
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
  await expect.element(page.getByText('View from the ridge')).toBeVisible();
  await expect.element(page.getByRole('status')).toHaveTextContent('2 of 2');
});

it('S2: Escape returns focus to the image that opened the viewer', async () => {
  gallery(0, true);
  const opener = page.getByRole('button', { name: 'Open image: Coast' });
  await opener.click();
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
  await userEvent.keyboard('[Escape]');
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).not.toBeVisible();
  await expect.element(opener).toHaveFocus();
});

it('S3: the modal and thumbnail expose the active image and position', async () => {
  gallery(1);
  const dialog = page.getByRole('dialog', { name: 'Coast' });
  await expect.element(dialog).toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Coast' }))
    .toHaveAttribute('aria-current', 'true');
  await expect.element(page.getByRole('status')).toHaveTextContent('2 of 2');
  await expectAccessible(dialog.element());
});

it('S4: a left swipe advances the viewer', async () => {
  const viewer = gallery();
  await expect.element(page.getByRole('dialog', { name: 'Dunes' })).toBeVisible();
  const stage = viewer.shadowRoot?.querySelector('[part="stage"]');
  if (!stage) throw new Error('Missing stage');
  const rect = stage.getBoundingClientRect();
  await userEvent.pointer([
    { target: stage, coords: { x: rect.width * 0.75, y: rect.height / 2 }, keys: '[MouseLeft>]' },
    { target: stage, coords: { x: rect.width * 0.25, y: rect.height / 2 }, keys: '[/MouseLeft]' },
  ]);
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
});

it('S5: Zoom in magnifies the active image', async () => {
  const viewer = gallery(1);
  const stageWidth = () =>
    viewer.shadowRoot?.querySelector('[part="stage"] ki-image')?.getBoundingClientRect().width ?? 0;
  const zoom = page.getByRole('button', { name: 'Zoom in' });
  await expect.element(zoom).toBeVisible();
  const width = stageWidth();
  await zoom.click();
  await expect.poll(() => stageWidth()).toBeGreaterThan(width);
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
  gallery();
  await expect.element(page.getByRole('dialog', { name: 'Dunes' })).toBeVisible();
  await userEvent.keyboard('[ArrowRight]');
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
});

it('S8: Download targets the displayed image', async () => {
  gallery(1);
  const download = page.getByRole('link', { name: 'Download image' });
  await expect.element(download).toHaveAttribute('download');
  expect((download.element() as HTMLAnchorElement).href).toBe(coast);
});
