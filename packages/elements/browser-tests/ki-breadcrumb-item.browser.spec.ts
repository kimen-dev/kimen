// @spec:096-ki-breadcrumb
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { parkPointer } from './axe';
import { defineCustomElement as defineBreadcrumbItem } from '../dist/components/ki-breadcrumb-item.js';
import { defineCustomElement as defineBreadcrumb } from '../dist/components/ki-breadcrumb.js';

const fixture = document.createElement('main');
const style = document.createElement('style');

beforeAll(() => {
  defineBreadcrumbItem();
  defineBreadcrumb();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

it('S3 follows destination property changes on an existing breadcrumb item', async () => {
  const breadcrumb = document.createElement('ki-breadcrumb');
  const ancestor = document.createElement('ki-breadcrumb-item');
  ancestor.href = '#workspace';
  ancestor.textContent = 'Workspace';
  const current = document.createElement('ki-breadcrumb-item');
  current.current = true;
  current.textContent = 'Settings';
  breadcrumb.append(ancestor, current);
  fixture.append(breadcrumb);

  const link = page.getByRole('link', { name: 'Workspace' });
  await expect.element(link).toHaveAttribute('href', '#workspace');

  ancestor.href = '#another-workspace';

  await expect.element(link).toHaveAttribute('href', '#another-workspace');
});

it.each(['Workspace', '<a href="#workspace">Workspace</a>'])(
  'applies compact and touch density to an ancestor link with %s content',
  async (content) => {
    fixture.innerHTML = `<ki-breadcrumb label="Breadcrumb">
      <ki-breadcrumb-item href="#workspace">${content}</ki-breadcrumb-item>
      <ki-breadcrumb-item current>Settings</ki-breadcrumb-item>
    </ki-breadcrumb>`;
    const breadcrumb = fixture.querySelector('ki-breadcrumb');
    if (!breadcrumb) throw new Error('Missing breadcrumb');
    const link = page.getByRole('link', { name: 'Workspace' });
    await expect.element(link).toBeVisible();
    const height = () => link.element().getBoundingClientRect().height;
    expect(height()).toBe(28);
    breadcrumb.dataset.kiDensity = 'compact';
    await expect.poll(height).toBe(24);
    breadcrumb.dataset.kiDensity = 'touch';
    await expect.poll(height).toBe(44);
  },
);
