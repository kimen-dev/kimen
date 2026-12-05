// @spec:213-ki-file-card
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-file-card.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const uploadStatus = () => page.getByRole('status').filter({ hasText: /\S/u });

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.appendChild(styles);
  document.body.appendChild(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const file = document.createElement('ki-file-card');
  file.name = 'q3-runs.csv';
  file.type = 'CSV';
  file.size = 1468006;
  file.action = 'remove';
  fixture.append(file);
  return file;
}

it('S1: shows the file name, type and formatted size', async () => {
  mount();
  await expect.element(page.getByText('q3-runs.csv', { exact: true })).toBeVisible();
  await expect.element(page.getByText('CSV · 1.5 MB')).toBeVisible();
  await expectAccessible(fixture);
});

it('S2: requests removal from the keyboard', async () => {
  const file = mount();
  const remove = vi.fn<(event: Event) => void>();
  file.addEventListener('ki-file-action', remove);
  const button = page.getByRole('button', { name: 'Remove q3-runs.csv' });
  await expect.element(button).toBeVisible();
  (button.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(remove).toHaveBeenCalledOnce();
  expect((remove.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    action: 'remove',
    name: 'q3-runs.csv',
  });
});

it('S3: exposes progress and announces progress updates', async () => {
  const file = mount();
  file.state = 'uploading';
  file.progress = 25;
  const status = uploadStatus();
  await expect.element(status).toHaveTextContent('Uploading · 25%');
  const liveRegion = status.element();
  file.progress = 64;
  await expect
    .element(page.getByRole('progressbar', { name: 'Uploading q3-runs.csv' }))
    .toHaveAttribute('aria-valuenow', '64');
  await expect.element(status).toHaveTextContent('Uploading · 64%');
  expect(status.element()).toBe(liveRegion);
});

it('S4: exposes the upload error', async () => {
  const file = mount();
  file.name = 'recording.mov';
  file.errorLabel = 'Too large, 25 MB at most';
  file.state = 'uploading';
  const status = uploadStatus();
  await expect.element(status).toHaveTextContent('Uploading');
  const liveRegion = status.element();
  file.state = 'error';
  await expect.element(status).toHaveTextContent('Too large, 25 MB at most');
  expect(status.element()).toBe(liveRegion);
});

it('S5: paints the custom enclosure background', async () => {
  const file = mount();
  file.style.setProperty('--ki-file-card-bg', 'rgb(236, 228, 219)');
  await expect
    .element(page.getByRole('group', { name: 'q3-runs.csv' }))
    .toHaveStyle({ backgroundColor: 'rgb(236, 228, 219)' });
});

it('localizes a mounted upload and dispatches Download once', async () => {
  const file = mount();
  file.locale = 'ar-EG';
  file.state = 'uploading';
  file.progress = 64;
  file.action = 'download';
  const percent = new Intl.NumberFormat(file.locale, { style: 'percent' }).format(0.64);
  await expect.element(uploadStatus()).toHaveTextContent(`Uploading · ${percent}`);
  const download = vi.fn<(detail: unknown) => void>();
  file.addEventListener('ki-file-action', (event) => {
    download((event as CustomEvent<unknown>).detail);
  });
  await page.getByRole('button', { name: 'Download q3-runs.csv' }).click();
  expect(download.mock.calls).toEqual([[{ action: 'download', name: 'q3-runs.csv' }]]);
});

it('derives the attachment enclosure corner from the themed card', async () => {
  const file = mount();
  const enclosure = page.getByRole('group', { name: 'q3-runs.csv' });
  await expect.element(enclosure).toBeVisible();
  const probe = document.createElement('span');
  probe.style.borderRadius = 'var(--ki-card-radius)';
  fixture.append(probe);
  expect(getComputedStyle(enclosure.element()).borderStartStartRadius).toBe(
    getComputedStyle(probe).borderStartStartRadius,
  );
  expect(getComputedStyle(file).boxShadow).toBe('none');
});

function pngBlob(): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode the fixture image'));
    });
  });
}

it('S6: displays the host Blob and releases its URLs on replacement, clear and detach', async () => {
  const file = mount();
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  const image = () => file.shadowRoot?.querySelector('img');
  const loadedSource = async (previous?: string) => {
    await expect
      .poll(() => {
        const current = image();
        return Boolean(current?.naturalWidth && current.src !== previous);
      })
      .toBe(true);
    return image()?.src;
  };
  try {
    file.thumbnailBlob = await pngBlob();
    const first = await loadedSource();
    expect(first).toMatch(/^blob:/u);
    file.thumbnailBlob = await pngBlob();
    const second = await loadedSource(first);
    expect(revoke).toHaveBeenCalledWith(first);
    file.thumbnailBlob = undefined;
    await expect.poll(image).toBeNull();
    expect(revoke).toHaveBeenCalledWith(second);
    file.thumbnailBlob = await pngBlob();
    const third = await loadedSource();
    file.remove();
    expect(revoke).toHaveBeenCalledWith(third);
    fixture.append(file);
    await loadedSource(third);
  } finally {
    file.remove();
    revoke.mockRestore();
  }
});

it('S7: falls back on decode failure and ignores a live blob URL supplied as text', async () => {
  const file = mount();
  const live = URL.createObjectURL(await pngBlob());
  const verify = new Image();
  verify.src = live;
  await verify.decode();
  try {
    file.thumbnail = live;
    file.setAttribute('thumbnail-blob', live);
    const icon = () => file.shadowRoot?.querySelector('[part="icon"] ki-icon');
    await expect.poll(icon).not.toBeNull();
    expect(file.shadowRoot?.querySelector('img')).toBeNull();

    // Observe the decode failure itself so a missing Blob prop fails this test.
    const failed = vi.fn();
    const root = file.shadowRoot;
    root?.addEventListener('error', failed, true);
    file.thumbnailBlob = new Blob(['unreadable'], { type: 'image/png' });
    await expect.poll(() => failed.mock.calls.length).toBe(1);
    await expect.poll(icon).not.toBeNull();
    expect(file.shadowRoot?.querySelector('img')).toBeNull();
  } finally {
    URL.revokeObjectURL(live);
  }
});
