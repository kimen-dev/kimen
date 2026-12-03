// @spec:290-component-landmarks
import tokensCss from '@kimen/tokens/css?raw';
import axe from 'axe-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { chartExamples } from '../src/components/ki-chart/chart-example';
import { defineCustomElement as defineBreadcrumb } from '../dist/components/ki-breadcrumb.js';
import { defineCustomElement as defineChart } from '../dist/components/ki-chart.js';
import { defineCustomElement as defineConversationList } from '../dist/components/ki-conversation-list.js';
import { defineCustomElement as defineForm } from '../dist/components/ki-form.js';
import { defineCustomElement as defineMobileNav } from '../dist/components/ki-mobile-nav.js';
import { defineCustomElement as definePagination } from '../dist/components/ki-pagination.js';
import { defineCustomElement as defineSidebar } from '../dist/components/ki-sidebar.js';
import { defineCustomElement as defineToc } from '../dist/components/ki-toc.js';
import { defineCustomElement as defineTopNav } from '../dist/components/ki-top-nav.js';

const fixture = document.createElement('div');
const style = document.createElement('style');

beforeAll(() => {
  for (const define of [
    defineBreadcrumb,
    defineChart,
    defineConversationList,
    defineForm,
    defineMobileNav,
    definePagination,
    defineSidebar,
    defineToc,
    defineTopNav,
  ])
    define();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  style.remove();
});

it('S1: component surfaces preserve the document landmarks', async () => {
  fixture.innerHTML = `
    <header id="site-banner">Workspace</header>
    <main id="site-main">
      <ki-top-nav variant="app-bar" title="Report"></ki-top-nav>
      <ki-form heading="Settings"></ki-form>
    </main>
    <footer id="site-footer">Contact the team</footer>
  `;
  const chart = document.createElement('ki-chart');
  Object.assign(chart, { ...chartExamples.single, type: 'bar', heading: 'Agent runs' });
  fixture.querySelector('main')?.append(chart);
  for (const name of ['Report', 'Settings', 'Agent runs']) {
    await expect.element(page.getByText(name, { exact: true })).toBeVisible();
  }
  expect(page.getByRole('banner').elements()).toEqual([fixture.querySelector('#site-banner')]);
  expect(page.getByRole('main').elements()).toEqual([fixture.querySelector('#site-main')]);
  expect(page.getByRole('contentinfo').elements()).toEqual([fixture.querySelector('#site-footer')]);
  expect(page.getByRole('complementary').elements()).toEqual([]);
  const results = await axe.run(document, {
    runOnly: ['landmark-no-duplicate-banner', 'landmark-unique', 'landmark-banner-is-top-level'],
  });
  expect(results.violations).toEqual([]);
});

it('S2: the component navigation landmarks have distinct accessible names', async () => {
  fixture.innerHTML = `
    <ki-breadcrumb label="Path"><ki-breadcrumb-item>Reports</ki-breadcrumb-item></ki-breadcrumb>
    <ki-pagination pages="3" label="Report pages"></ki-pagination>
    <ki-sidebar label="Workspace links"></ki-sidebar>
    <ki-toc for="report" label="Report sections"></ki-toc>
    <ki-conversation-list label="Chat history"></ki-conversation-list>
    <ki-mobile-nav label="Mobile destinations"></ki-mobile-nav>
    <ki-top-nav label="Primary navigation"><a href="#report">Reports</a></ki-top-nav>
    <main id="report"><h2>Overview</h2></main>
  `;
  for (const name of [
    'Path',
    'Report pages',
    'Workspace links',
    'Report sections',
    'Chat history',
    'Mobile destinations',
    'Primary navigation',
  ]) {
    await expect.element(page.getByRole('navigation', { name, exact: true })).toBeVisible();
  }
});
