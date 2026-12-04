// @spec:084-ki-skeleton
import { assert, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { LoadingStatus } from './examples/loading-status';
import { mountGuideExample } from './react-guide-fixture';

it('S6: reports busy results without exposing the decorative skeletons', async () => {
  const { render, surface } = await mountGuideExample(
    <LoadingStatus loading={false} saving={false} />,
  );
  const appStatus = page.getByTestId('catalog-loading').getByRole('status');
  const results = page.getByRole('region', { name: 'Resultados' });

  await expect.element(results).toHaveAttribute('aria-busy', 'false');
  await expect.element(appStatus).toBeEmptyDOMElement();
  render(<LoadingStatus loading saving={false} />);
  await expect.element(results).toHaveAttribute('aria-busy', 'true');
  await expect.element(appStatus).toHaveTextContent('Cargando resultados');
  expect(results.element().contains(appStatus.element())).toBe(false);
  const skeleton = surface.querySelector('ki-skeleton');
  await expect.poll(() => skeleton?.shadowRoot?.querySelector('[part="shape"]')).toBeTruthy();
  assert.isNotNull(skeleton);
  expect(skeleton.getAttribute('aria-hidden')).toBe('true');
  expect(skeleton.hasAttribute('shape')).toBe(false);
  const shape = skeleton.shadowRoot?.querySelector('[part="shape"]');
  assert.exists(shape);
  const { width, height } = shape.getBoundingClientRect();
  expect(width).toBeGreaterThan(0);
  expect(width).toBeCloseTo(height);

  render(<LoadingStatus loading={false} saving={false} />);
  await expect.element(results).toHaveAttribute('aria-busy', 'false');
  await expect.element(appStatus).toBeEmptyDOMElement();
  expect(surface.querySelector('ki-skeleton')).toBeNull();
});
