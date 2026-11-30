// @spec:199-ki-tour
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement as define0 } from '../../../dist/components/ki-tour.js';

import type { KiTourEndDetail, KiTourStepChangeDetail } from './ki-tour';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const media = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  define0();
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

function mount() {
  fixture.innerHTML = `<button type="button" id="create">Create</button>
    <button type="button" id="import">Import</button><ki-tour></ki-tour>`;
  const tour = fixture.querySelector('ki-tour');
  if (!tour) throw new Error('Missing fixture tour.');
  tour.steps = [
    { target: 'create', heading: 'Create a run', body: 'Start a new run.' },
    { target: 'import', heading: 'Import data', body: 'Choose a CSV.' },
  ];
  return tour;
}

const importDialog = () => page.getByRole('dialog', { name: 'Import data' });

it('S1: moves the spotlight to the next target', async () => {
  const tour = mount();
  tour.open = true;
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(importDialog().getByText('Step 2 of 2')).toBeVisible();
  const target = page.getByRole('button', { name: 'Import', exact: true }).element();
  const spotlight = tour.shadowRoot?.querySelector('[part="spotlight"]');
  expect(spotlight?.getBoundingClientRect().left).toBeCloseTo(
    target.getBoundingClientRect().left,
    1,
  );
});

it('S2: Escape restores focus to the current target', async () => {
  const tour = mount();
  tour.current = 1;
  tour.open = true;
  await expect.element(importDialog()).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await expect.element(page.getByRole('button', { name: 'Import', exact: true })).toHaveFocus();
});

it('S3: exposes a non-modal step with an accessible description and progress', async () => {
  const tour = mount();
  tour.current = 1;
  tour.open = true;
  await expect.element(importDialog()).toHaveAccessibleDescription('Choose a CSV.');
  await expect.element(importDialog()).not.toHaveAttribute('aria-modal', 'true');
  await expect.element(importDialog().getByRole('img', { name: /Tour progress/ })).toBeVisible();
  await expectAccessible(fixture);
});

it('S4: uses the overridden step panel background', async () => {
  const tour = mount();
  const color = 'rgb(225, 238, 241)';
  tour.style.setProperty('--ki-tour-panel-bg', color);
  try {
    await media.emulateReducedMotion('reduce');
    tour.open = true;
    const step = page.getByRole('dialog', { name: 'Create a run' });
    await expect.element(step).toBeVisible();
    expect(getComputedStyle(step.element()).backgroundColor).toBe(color);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('S5: skips a missing target', async () => {
  const tour = mount();
  fixture.querySelector('#create')?.remove();
  tour.open = true;
  await expect.element(importDialog()).toBeVisible();
  expect(tour.current).toBe(1);
});

it('S6: reports skipping the tour', async () => {
  const tour = mount();
  const report = vi.fn();
  tour.addEventListener('ki-tour-end', (event: CustomEvent<KiTourEndDetail>) => {
    report(event.detail);
  });
  tour.open = true;
  await page.getByRole('button', { name: 'Skip tour' }).click();
  expect(report).toHaveBeenCalledExactlyOnceWith({ reason: 'skip', current: 0 });
});

it('S7: returns to the preceding step and reports its target', async () => {
  const tour = mount();
  const report = vi.fn();
  tour.addEventListener('ki-step-change', (event: CustomEvent<KiTourStepChangeDetail>) => {
    report(event.detail);
  });
  tour.current = 1;
  tour.open = true;
  await page.getByRole('button', { name: 'Back' }).click();
  await expect.element(page.getByRole('dialog', { name: 'Create a run' })).toBeVisible();
  expect(report).toHaveBeenCalledExactlyOnceWith({ current: 0, target: 'create' });
});

it('S8: finishes the final step and reports completion', async () => {
  const tour = mount();
  const report = vi.fn();
  tour.addEventListener('ki-tour-end', (event: CustomEvent<KiTourEndDetail>) => {
    report(event.detail);
  });
  tour.current = 1;
  tour.open = true;
  await page.getByRole('button', { name: 'Finish' }).click();
  expect(report).toHaveBeenCalledExactlyOnceWith({ reason: 'finish', current: 1 });
  await expect.element(importDialog()).not.toBeInTheDocument();
});
