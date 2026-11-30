// @spec:198-ki-notification-center
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineCustomElement as define0 } from '../../../dist/components/ki-notification-center.js';
import { defineCustomElement as define1 } from '../../../dist/components/ki-notification.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  define0();
  define1();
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

it('S8: exposes the title of a declarative notification', async () => {
  fixture.innerHTML =
    '<ki-notification-center open><ki-notification value="deploy" heading="Deployment" read></ki-notification></ki-notification-center>';
  const dialog = page.getByRole('dialog', { name: 'Notifications' });
  await expect.element(dialog.getByRole('button', { name: 'Deployment' })).toBeVisible();
});
