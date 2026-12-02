// @spec:304-elements-internal-dependencies
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { KiNumberInput } from '../dist/components/ki-number-input.js';

it('S1: paints both stepper glyphs with only the number input selected', async () => {
  expect(customElements.get('ki-icon')).toBeUndefined();
  customElements.define('ki-number-input', KiNumberInput);

  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  document.head.append(styles);
  const input = document.createElement('ki-number-input');
  input.label = 'Seats';
  input.value = 3;
  input.steppers = true;
  document.body.append(input);

  try {
    for (const name of ['Increase Seats', 'Decrease Seats']) {
      const button = page.getByRole('button', { name, exact: true });
      await expect.element(button).toBeVisible();
      await expect
        .poll(() => {
          const svg = button.element().querySelector('ki-icon')?.shadowRoot?.querySelector('svg');
          const bounds = svg?.getBoundingClientRect();
          return Boolean(bounds?.width && bounds.height && svg?.querySelector('path[d]'));
        })
        .toBe(true);
    }
    expect(customElements.get('ki-dialog')).toBeUndefined();
  } finally {
    input.remove();
    styles.remove();
  }
});
