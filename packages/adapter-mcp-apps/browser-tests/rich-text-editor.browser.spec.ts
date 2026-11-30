// @spec:239-ki-rich-text-editor
import { renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it } from 'vitest';
import { createKimenSurfaceResource } from '../src/index.js';

let frame: HTMLIFrameElement | undefined;

afterEach(() => frame?.remove());

it('S16 sanitizes guarded editor values and applies the renderer URL scope', async () => {
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  frame.srcdoc = createKimenSurfaceResource('rich-text-editor').text;
  document.body.append(frame);
  await expect
    .poll(() => Boolean(frame?.contentWindow?.customElements.get('ki-rich-text-editor')))
    .toBe(true);
  const document_ = frame.contentDocument;
  if (!document_) throw new Error('The surface document did not load');
  const surface = document_.createElement('main');
  document_.body.replaceChildren(surface);
  const result = renderUiSpec(
    {
      version: 1,
      root: {
        component: 'ki-rich-text-editor',
        props: {
          label: 'Draft',
          value:
            '<p><b>Release</b> <a href="https://kimen.dev/guide">Guide</a> <a href="/relative">Relative</a> <a href="data:text/plain,example">Other</a><img src="/unused"><x-unknown> More</x-unknown></p>',
        },
      },
    },
    { surface, allowedUrlOrigins: ['https://kimen.dev'] },
  );
  expect(result.ok).toBe(true);
  const editor = () =>
    surface.querySelector('ki-rich-text-editor')?.shadowRoot?.querySelector('[role="textbox"]');
  await expect.poll(() => editor()?.textContent).toBe('Release Guide Relative Other More');
  expect(editor()?.querySelectorAll('a')).toHaveLength(1);
  expect(editor()?.querySelector('a')?.getAttribute('href')).toBe('https://kimen.dev/guide');
  expect(editor()?.querySelector('img, x-unknown')).toBeNull();
});
