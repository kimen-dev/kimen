// @spec:217-ki-form
import { type ActionEvent, renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createKimenSurfaceResource } from '../src/index.js';

type ViewWindow = Window & typeof globalThis;

const frames: HTMLIFrameElement[] = [];

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
});

it('S1, S5: the native form uses its grid and collects typed fields under the surface policy', async () => {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  frame.srcdoc = createKimenSurfaceResource('forms').text;
  frame.style.inlineSize = '600px';
  frame.style.blockSize = '400px';
  frames.push(frame);
  document.body.append(frame);
  await expect.poll(() => frame.contentWindow?.customElements.get('ki-form')).toBeDefined();
  const doc = frame.contentDocument;
  if (!doc) throw new Error('Surface document missing');
  const surface = doc.createElement('main');
  doc.body.replaceChildren(surface);

  const onAction = vi.fn<(event: ActionEvent) => void>();
  const rendered = renderUiSpec(
    {
      version: 1,
      actions: ['save'],
      root: {
        component: 'ki-form',
        action: 'save',
        collect: { destination: 'city', count: 'boxes' },
        slots: {
          '': [
            {
              component: 'ki-input',
              id: 'city',
              props: { name: 'city', label: 'City', required: true },
            },
            {
              component: 'ki-number-input',
              id: 'boxes',
              props: { name: 'boxes', label: 'Boxes', value: 2 },
            },
          ],
        },
      },
    },
    { surface, onAction },
  );
  expect(rendered.ok).toBe(true);

  await expect
    .poll(() => surface.querySelector('ki-input')?.shadowRoot?.querySelector('input'))
    .toBeTruthy();
  const view = frame.contentWindow as ViewWindow;
  await expect
    .poll(() => {
      const grid = surface.querySelector('ki-form .form-fields');
      return grid && view.getComputedStyle(grid).display;
    })
    .toBe('grid');
  const city = surface.querySelector('ki-input')?.shadowRoot?.querySelector('input');
  const submit = surface
    .querySelector('ki-button[type="submit"]')
    ?.shadowRoot?.querySelector('button');
  if (!city || !submit) throw new Error('Form controls missing');
  submit.click();
  expect(onAction).not.toHaveBeenCalled();

  city.focus();
  await userEvent.keyboard('Madrid');
  submit.click();
  expect(onAction).toHaveBeenCalledExactlyOnceWith({
    action: 'save',
    path: 'root',
    data: { destination: 'Madrid', count: 2 },
  });
});
