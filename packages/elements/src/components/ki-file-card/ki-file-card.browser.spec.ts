// @spec:213-ki-file-card
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-file-card.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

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
  expect((remove.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    action: 'remove',
    name: 'q3-runs.csv',
  });
});

it('S3: exposes progress and announces progress updates', async () => {
  const file = mount();
  file.state = 'uploading';
  file.progress = 64;
  await expect
    .element(page.getByRole('progressbar', { name: 'Uploading q3-runs.csv' }))
    .toHaveAttribute('aria-valuenow', '64');
  await expect.element(page.getByRole('status')).toHaveTextContent('Uploading · 64%');
});

it('S4: exposes the upload error', async () => {
  const file = mount();
  file.errorLabel = 'Too large, 25 MB at most';
  file.state = 'error';
  await expect.element(page.getByRole('status')).toHaveTextContent('Too large, 25 MB at most');
});

it('S5: paints the custom enclosure background', async () => {
  const file = mount();
  file.style.setProperty('--ki-file-card-bg', 'rgb(236, 228, 219)');
  await expect
    .element(page.getByRole('group', { name: 'q3-runs.csv' }))
    .toHaveStyle({ backgroundColor: 'rgb(236, 228, 219)' });
});
