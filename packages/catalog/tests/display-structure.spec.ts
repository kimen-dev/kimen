// @spec:189-ki-description-list
// @spec:190-ki-show-more
import { beforeEach, expect, it } from 'vitest';

import { createLiveSurface, renderUiSpec, type UiSpec } from '../src/index.js';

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

const misplacedChildren: {
  component: string;
  props?: UiSpec['root']['props'];
  child: UiSpec['root'] | string;
  prefix?: string[];
  remedy: RegExp;
}[] = [
  {
    component: 'ki-description-list',
    props: { label: 'Deployment' },
    child: { component: 'p', slots: { '': ['Lost value'] } },
    remedy: /ki-description/u,
  },
  {
    component: 'ki-description-list',
    props: { label: 'Deployment' },
    child: 'Lost value',
    remedy: /ki-description/u,
  },
  {
    component: 'ki-show-more',
    props: { lines: 1 },
    prefix: ['The rollout is complete in all three regions. '.repeat(12)],
    child: { component: 'ki-button', slots: { '': ['Clipped action'] } },
    remedy: /noninteractive/u,
  },
  {
    component: 'ki-show-more',
    props: { variant: 'code' },
    child: { component: 'p', slots: { '': ['curl example.test'] } },
    remedy: /literal text/u,
  },
  {
    component: 'ki-show-more',
    child: { component: 'div', slots: { '': [{ component: 'ki-button' }] } },
    remedy: /noninteractive/u,
  },
];

it.each(misplacedChildren)(
  'rejects misplaced children of $component with a remedy',
  ({ component, props, child, prefix = [], remedy }) => {
    const result = renderUiSpec(
      { version: 1, root: { component, props: props ?? {}, slots: { '': [...prefix, child] } } },
      { surface },
    );
    expect(result.ok).toBe(false);
    const childPath = `root.slots.[${String(prefix.length)}]`;
    expect(result.diagnostics[0]).toMatchObject({
      rule: 'invalid-child',
      path:
        typeof child !== 'string' && child.component === 'div'
          ? `${childPath}.slots.[0]`
          : childPath,
    });
    expect(result.diagnostics[0]?.message).toMatch(remedy);
    expect(surface.childElementCount).toBe(0);
  },
);

it.each(misplacedChildren.filter(({ child }) => typeof child !== 'string'))(
  'S6: rejects a live insertion into $component and preserves the prior revision',
  ({ component, props, child, prefix = [], remedy }) => {
    if (typeof child === 'string') throw new Error('Insertion requires a node');
    const live = createLiveSurface({ surface });
    expect(
      live.apply({
        ops: [
          {
            op: 'insert',
            node: { component, props: props ?? {}, id: 'output', slots: { '': prefix } },
          },
        ],
      }).ok,
    ).toBe(true);
    const result = live.apply({
      ops: [{ op: 'insert', parent: 'output', node: { ...child, id: 'misplaced' } }],
    });
    expect(result).toMatchObject({
      ok: false,
      revision: 1,
      diagnostics: [{ rule: 'invalid-child' }],
    });
    expect(result.diagnostics[0]?.message).toMatch(remedy);
    expect(surface.firstElementChild?.children).toHaveLength(0);
    expect(surface.textContent).toBe(prefix.join(''));
  },
);

it('rejects switching slotted prose markup to code on a live surface', () => {
  const live = createLiveSurface({ surface });
  expect(
    live.apply({
      ops: [
        {
          op: 'insert',
          node: {
            component: 'ki-show-more',
            id: 'output',
            slots: { '': [{ component: 'p', slots: { '': ['Prose with markup'] } }] },
          },
        },
      ],
    }).ok,
  ).toBe(true);
  const result = live.apply({ ops: [{ op: 'set', id: 'output', props: { variant: 'code' } }] });
  expect(result).toMatchObject({
    ok: false,
    revision: 1,
    diagnostics: [{ rule: 'invalid-child' }],
  });
  expect(result.diagnostics[0]?.message).toMatch(/literal text/u);
  expect(surface.firstElementChild?.getAttribute('variant')).toBeNull();
});

it('renders simple noninteractive prose and literal code in guarded previews', () => {
  const prose = {
    component: 'p',
    slots: { '': ['Rollout is ', { component: 'strong', slots: { '': ['complete'] } }] },
  };
  expect(
    renderUiSpec(
      { version: 1, root: { component: 'ki-show-more', slots: { '': [prose] } } },
      { surface },
    ).ok,
  ).toBe(true);
  expect(surface.querySelector('strong')?.textContent).toBe('complete');
  expect(
    renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-show-more',
          props: { variant: 'code' },
          slots: { '': ['<p>Literal</p>'] },
        },
      },
      { surface },
    ).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-show-more')?.textContent).toBe('<p>Literal</p>');
});
