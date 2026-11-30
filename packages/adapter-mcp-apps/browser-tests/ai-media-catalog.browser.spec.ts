import { renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it } from 'vitest';
import { createKimenSurfaceResource } from '../src/index.js';

const literal = '<b>Release notes</b>';
let frame: HTMLIFrameElement | undefined;

afterEach(() => {
  frame?.remove();
});

it('renders guarded voice, transcript, test, stack and writing data literally', async () => {
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  frame.srcdoc = createKimenSurfaceResource('ai-media').text;
  document.body.append(frame);
  await expect
    .poll(() => frame?.contentWindow?.customElements.get('ki-writing-assistant'))
    .toBeDefined();
  const doc = frame.contentDocument;
  if (!doc) throw new Error('Surface document is unavailable');
  const surface = doc.createElement('main');
  doc.body.replaceChildren(surface);

  expect(
    renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-stack',
          slots: {
            '': [
              { component: 'ki-voice-input', props: { capture: 'host', 'start-label': literal } },
              {
                component: 'ki-transcript',
                props: { segments: JSON.stringify([{ start: 0, end: 4, text: literal }]) },
              },
              {
                component: 'ki-test-results',
                props: {
                  suites: JSON.stringify([
                    { name: 'Suite', tests: [{ name: literal, status: 'failed' }] },
                  ]),
                },
              },
              { component: 'ki-stack-trace', props: { trace: literal } },
              {
                component: 'ki-textarea',
                id: 'draft',
                props: { label: 'Draft', value: 'Original' },
              },
              { component: 'ki-writing-assistant', props: { for: 'draft', suggestion: literal } },
            ],
          },
        },
      },
      { surface },
    ).ok,
  ).toBe(true);

  for (const [component, selector] of [
    ['ki-transcript', '[part="cue"]'],
    ['ki-test-results', '[part~="test"] .name'],
    ['ki-stack-trace', '[part="frames"]'],
    ['ki-writing-assistant', 'ins'],
  ]) {
    const shadow = surface.querySelector(component)?.shadowRoot;
    await expect
      .poll(
        () => surface.querySelector(component)?.shadowRoot?.querySelector(selector)?.textContent,
      )
      .toContain(literal);
    expect((shadow ?? surface.querySelector(component)?.shadowRoot)?.querySelector('b')).toBeNull();
  }
  await expect
    .poll(() =>
      surface
        .querySelector('ki-voice-input')
        ?.shadowRoot?.querySelector('ki-icon-button')
        ?.shadowRoot?.querySelector('button')
        ?.getAttribute('aria-label'),
    )
    .toBe(literal);
});
