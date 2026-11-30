import { beforeEach, expect, it } from 'vitest';

import { renderUiSpec, type UiSpec } from '../src/index.js';

let surface: HTMLElement;

beforeEach(() => {
  surface = document.createElement('div');
  document.body.replaceChildren(surface);
});

const cases: { node: UiSpec['root']; invalid: Record<string, unknown> }[] = [
  { node: { component: 'ki-kbd', props: { keys: 'Mod+K' } }, invalid: { size: 'giant' } },
  {
    node: {
      component: 'ki-description',
      props: { name: 'Service' },
      slots: { '': ['Billing API'] },
    },
    invalid: { name: 7 },
  },
  {
    node: {
      component: 'ki-description-list',
      props: { label: 'Deployment' },
      slots: {
        '': [
          {
            component: 'ki-description',
            props: { name: 'Service' },
            slots: { '': ['Billing API'] },
          },
        ],
      },
    },
    invalid: { density: 'huge' },
  },
  {
    node: { component: 'ki-show-more', props: { lines: 4 }, slots: { '': ['Tool output'] } },
    invalid: { lines: '4' },
  },
  {
    node: {
      component: 'ki-page-header',
      props: { heading: 'Deployments', 'heading-level': '2' },
      slots: { actions: [{ component: 'ki-button', slots: { '': ['Deploy'] } }] },
    },
    invalid: { heading: false },
  },
  {
    node: {
      component: 'ki-split-panel',
      props: { position: 40 },
      slots: {
        start: [{ component: 'p', slots: { '': ['Tickets'] } }],
        end: [{ component: 'p', slots: { '': ['Details'] } }],
      },
    },
    invalid: { orientation: 'diagonal' },
  },
];

it.each(cases)('renders guarded $node.component and rejects invalid props', ({ node, invalid }) => {
  expect(renderUiSpec({ version: 1, root: node }, { surface }).ok).toBe(true);
  expect(surface.firstElementChild?.localName).toBe(node.component);
  for (const [attribute, value] of Object.entries(node.props ?? {})) {
    expect(surface.firstElementChild?.getAttribute(attribute)).toBe(String(value));
  }
  surface.replaceChildren();
  const result = renderUiSpec(
    { version: 1, root: { ...node, props: { ...node.props, ...invalid } } },
    { surface },
  );
  expect(result.ok).toBe(false);
  expect(surface.childElementCount).toBe(0);
});

it.each(['ki-kbd', 'ki-description', 'ki-description-list', 'ki-page-header'])(
  'rejects %s without its required content prop',
  (component) => {
    const result = renderUiSpec({ version: 1, root: { component } }, { surface });
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]?.rule).toBe('missing-required-prop');
  },
);

it('keeps application-level heading lookups outside the guarded catalog', () => {
  const result = renderUiSpec(
    { version: 1, root: { component: 'ki-toc', props: { for: 'host-article' } } },
    { surface },
  );
  expect(result.ok).toBe(false);
  expect(result.diagnostics[0]?.rule).toBe('unknown-component');
});
