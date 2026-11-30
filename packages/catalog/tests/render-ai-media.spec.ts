import { describe, expect, it } from 'vitest';
import { renderUiSpec } from '../src/index.js';

const literal = '<b>literal</b>';
const cases = [
  {
    component: 'ki-voice-input',
    props: { capture: 'host', 'start-label': literal },
    attribute: 'start-label',
  },
  {
    component: 'ki-transcript',
    props: { segments: JSON.stringify([{ start: 0, end: 4, text: literal }]) },
    attribute: 'segments',
  },
  {
    component: 'ki-test-results',
    props: {
      suites: JSON.stringify([{ name: 'Chart', tests: [{ name: literal, status: 'failed' }] }]),
    },
    attribute: 'suites',
  },
  { component: 'ki-stack-trace', props: { trace: literal }, attribute: 'trace' },
  {
    component: 'ki-writing-assistant',
    props: { for: 'draft', suggestion: literal },
    attribute: 'suggestion',
  },
] as const;

function render(component: string, props: object, surface: HTMLElement) {
  return renderUiSpec(
    {
      version: 1,
      root: {
        component: 'ki-stack',
        slots: {
          '': [
            { component: 'ki-textarea', id: 'draft', props: { label: 'Draft' } },
            { component, props },
          ],
        },
      },
    },
    { surface },
  );
}

describe('AI and media catalog entries', () => {
  it.each(cases)(
    'renders $component and preserves literal attribute data',
    ({ component, props, attribute }) => {
      const surface = document.createElement('main');
      expect(render(component, props, surface).ok).toBe(true);
      expect(surface.querySelector(component)?.getAttribute(attribute)).toContain(literal);
      expect(surface.querySelector('b')).toBeNull();
    },
  );

  it.each([
    { component: 'ki-voice-input', props: { level: 2 } },
    { component: 'ki-transcript', props: { src: 'file:///transcript.vtt' } },
    { component: 'ki-test-results', props: { suites: [] } },
    { component: 'ki-stack-trace', props: { trace: literal, 'resolve-frame-href': '/source' } },
    { component: 'ki-writing-assistant', props: { for: 'outside', suggestion: literal } },
  ])(
    'rejects invalid $component specs before inserting markers or controls',
    ({ component, props }) => {
      const surface = document.createElement('main');
      expect(render(component, props, surface).ok).toBe(false);
      expect(surface.childElementCount).toBe(0);
    },
  );

  it('only exposes the delegated request as a guarded voice action', () => {
    const surface = document.createElement('main');
    const spec = {
      version: 1,
      actions: ['capture'],
      root: {
        component: 'ki-voice-input',
        props: { capture: 'host' },
        action: { 'ki-recording': 'capture' },
      },
    };
    expect(renderUiSpec(spec, { surface }).ok).toBe(false);
  });
});
