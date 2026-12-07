// @spec:114-ki-timeline
import { afterAll, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { installKimen, mount, uninstallKimen, unmountAll } from '../../../browser-tests/modes';

beforeAll(installKimen);
afterAll(async () => {
  unmountAll();
  await uninstallKimen();
});

it('S10 opens event details without motion when requested', async () => {
  expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
  const fixture = await mount(`
    <ki-timeline label="Activity">
      <ki-timeline-item details-label="Build log">
        Preview deployment
        <p slot="details">Runner exceeded its limit.</p>
      </ki-timeline-item>
    </ki-timeline>`);
  const summary = page.getByText('Build log', { exact: true });
  const details = fixture.querySelector('ki-timeline-item')?.shadowRoot?.querySelector('details');
  if (!details) throw new Error('Missing timeline disclosure');
  const content = page.getByText('Runner exceeded its limit.', { exact: true });
  await expect.element(content).not.toBeVisible();
  expect(getComputedStyle(summary.element()).transitionDuration).toBe('0s');

  await summary.click();

  await expect.element(content).toBeVisible();
  expect(details.getAnimations({ subtree: true })).toHaveLength(0);
  expect(getComputedStyle(details).transitionDuration).toBe('0s');
});
