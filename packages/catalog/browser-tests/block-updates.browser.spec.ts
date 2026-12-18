// @spec:258-pricing-block
// @spec:259-dashboard-and-report-blocks
// @spec:260-agent-chat-blocks
// @spec:261-record-page-blocks
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { type ActionEvent, getBlock, renderUiSpec } from '../src/index.js';

// Native editors in open shadow roots exercise browser focus and selection
// without making the catalog depend on the elements package.
function editor(tag: 'input' | 'textarea') {
  return class extends HTMLElement {
    static readonly observedAttributes = ['value'];
    readonly field: HTMLInputElement | HTMLTextAreaElement;
    constructor() {
      super();
      this.field = document.createElement(tag);
      this.attachShadow({ mode: 'open', delegatesFocus: true }).append(this.field);
    }

    connectedCallback() {
      this.field.setAttribute('aria-label', this.getAttribute('label') ?? '');
    }

    attributeChangedCallback(_: string, __: string | null, value: string | null) {
      this.value = value ?? '';
    }

    get value() {
      return this.field.value;
    }

    set value(value: string) {
      this.field.value = value;
    }
  };
}

beforeAll(() => {
  customElements.define('ki-prompt-input', editor('textarea'));
  customElements.define('ki-textarea', editor('textarea'));
  customElements.define('ki-input', editor('input'));
  customElements.define(
    'ki-button',
    class extends HTMLElement {
      constructor() {
        super();
        const button = document.createElement('button');
        button.append(document.createElement('slot'));
        this.attachShadow({ mode: 'open', delegatesFocus: true }).append(button);
      }
    },
  );
  customElements.define(
    'ki-segment',
    class extends HTMLElement {
      constructor() {
        super();
        const button = document.createElement('button');
        button.setAttribute('role', 'radio');
        button.append(document.createElement('slot'));
        this.attachShadow({ mode: 'open', delegatesFocus: true }).append(button);
      }
    },
  );
  customElements.define(
    'ki-segmented-control',
    class extends HTMLElement {
      get value() {
        return this.getAttribute('value') ?? '';
      }

      constructor() {
        super();
        this.addEventListener('keydown', (event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          const options = [...this.querySelectorAll<HTMLElement>('ki-segment')];
          const from = options.findIndex((option) => option.matches(':focus-within'));
          const offset = event.key === 'ArrowRight' ? 1 : -1;
          const next = options[(from + offset + options.length) % options.length];
          if (next === undefined) return;
          this.setAttribute('value', next.getAttribute('value') ?? '');
          this.updateOptions();
          next.focus();
          this.dispatchEvent(new CustomEvent('ki-change', { detail: { value: this.value } }));
        });
      }

      connectedCallback() {
        this.updateOptions();
      }

      updateOptions() {
        for (const option of this.querySelectorAll('ki-segment')) {
          option.shadowRoot
            ?.querySelector('button')
            ?.setAttribute('aria-checked', String(option.getAttribute('value') === this.value));
        }
      }
    },
  );
});

let surface: HTMLElement;
let actions: ActionEvent[];

beforeEach(() => {
  surface = document.createElement('div');
  document.body.replaceChildren(surface);
  actions = [];
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map([
      ['star', '<path />'],
      ['check', '<path />'],
    ]),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  surface.remove();
});

function example(id: string) {
  const block = getBlock(id);
  if (block === undefined) throw new Error(`Missing block ${id}`);
  return block.example;
}

function render(spec: unknown) {
  expect(renderUiSpec(spec, { surface, onAction: (event) => actions.push(event) }).ok).toBe(true);
}

function expectSelection(label: string, value: string, start: number, end = start) {
  const textbox = page.getByRole('textbox', { name: label });
  return expect
    .poll(() => {
      const field = textbox.element() as HTMLInputElement | HTMLTextAreaElement;
      return [field.value, field.matches(':focus'), field.selectionStart, field.selectionEnd];
    })
    .toEqual([value, true, start, end]);
}

it.each(['agent-workspace', 'chat-welcome'])(
  'keeps the active %s prompt draft and selection',
  async (block) => {
    const spec = example(block);
    render(spec);
    const prompt = page.getByRole('textbox', { name: 'Message' });
    await prompt.fill('Draft while the agent works');
    (prompt.element() as HTMLTextAreaElement).setSelectionRange(6, 11, 'backward');
    const status = surface.querySelector('[role="status"]');
    // The callback may take the records before the test reads them.
    const mutations: MutationRecord[] = [];
    const observer = new MutationObserver((records) => mutations.push(...records));
    if (status !== null)
      observer.observe(status, { characterData: true, childList: true, subtree: true });
    const conversation = spec.root['conversation'] as { messages: readonly unknown[] };
    const history = spec.root['history'] as { items: readonly unknown[] };
    render({
      ...spec,
      root: {
        ...spec.root,
        ...(block === 'agent-workspace'
          ? {
              artifact: {
                ...(spec.root['artifact'] as object),
                announcement: 'The next chart is ready.',
              },
              conversation: {
                ...conversation,
                messages: [
                  ...conversation.messages,
                  { key: 'next', role: 'assistant', text: 'Here is the next chart.' },
                ],
              },
            }
          : {
              history: {
                ...history,
                items: [
                  ...history.items,
                  { id: 'later', title: 'New finished item', updated: 1795900000001 },
                ],
              },
            }),
      },
    });
    if (status !== null) {
      expect(surface.querySelector('[role="status"]')).toBe(status);
      expect(status.textContent).toBe('The next chart is ready.');
      expect([...mutations, ...observer.takeRecords()].length).toBeGreaterThan(0);
      observer.disconnect();
    }
    await expectSelection('Message', 'Draft while the agent works', 6, 11);
    expect((prompt.element() as HTMLTextAreaElement).selectionDirection).toBe('backward');
    expect(actions).toEqual([]);

    render({ ...spec, root: { ...spec.root, id: 'another-block' } });
    await expect.element(prompt).toHaveValue('');
  },
);

it('S11 keeps schema-defined fields addressable when a host echoes the draft', async () => {
  const spec = example('create-record');
  const initial = {
    ...spec,
    actions: [...spec.actions, 'save'],
    root: {
      ...spec.root,
      draft: { action: 'save', label: 'Save draft', status: 'Unsaved' },
      sections: [
        {
          key: 'basics',
          title: 'Basics',
          why: 'Workspace identity.',
          schema: {
            type: 'object',
            properties: { name: { type: 'string', title: 'Name', default: 'Old name' } },
          },
        },
      ],
    },
  };
  render(initial);
  const name = page.getByRole('textbox', { name: 'Name' });
  await name.fill('Saved name');
  await page.getByRole('button', { name: 'Save draft' }).click();
  expect(actions).toMatchObject([{ action: 'save', data: { 'field-name': 'Saved name' } }]);
  await name.fill('New name');
  render({
    ...initial,
    root: {
      ...initial.root,
      sections: [
        {
          key: 'basics',
          title: 'Basics',
          why: 'Workspace identity.',
          schema: {
            type: 'object',
            properties: { name: { type: 'string', title: 'Name', default: 'Saved name' } },
          },
        },
      ],
    },
  });
  await expect.element(name).toHaveValue('New name');
  await page.getByRole('button', { name: 'Create workspace' }).click();
  expect(actions).toMatchObject([
    { action: 'save' },
    { action: 'create', data: { 'field-name': 'New name' } },
  ]);
});

it('preserves edits newer than Save draft, honors host values, and updates the mounted status', async () => {
  const spec = example('create-record');
  const fields = [
    { type: 'text', key: 'name', label: 'Name' },
    { type: 'textarea', key: 'description', label: 'Description' },
    { type: 'text', key: 'notes', label: 'Notes' },
  ];
  const draft = { action: 'save', label: 'Save draft', status: 'Unsaved draft' };
  const initial = {
    ...spec,
    actions: [...spec.actions, 'save'],
    root: {
      ...spec.root,
      draft,
      sections: [{ key: 'basics', title: 'Basics', why: 'Describe the workspace.', fields }],
    },
  };
  render(initial);
  const status = page.getByRole('status').element();
  // The callback may take the records before the test reads them.
  const mutations: MutationRecord[] = [];
  const observer = new MutationObserver((records) => mutations.push(...records));
  observer.observe(status, { characterData: true, childList: true, subtree: true });
  const name = page.getByRole('textbox', { name: 'Name', exact: true });
  const description = page.getByRole('textbox', { name: 'Description' });
  await name.fill('Name at save');
  await description.fill('Description at save');
  await page.getByRole('button', { name: 'Save draft' }).click();
  expect(actions[0]).toMatchObject({
    action: 'save',
    data: { 'field-name': 'Name at save', 'field-description': 'Description at save' },
  });
  await name.fill('Second name to save');
  await description.fill('Second description to save');
  await page.getByRole('button', { name: 'Save draft' }).click();
  expect(actions).toHaveLength(2);
  await name.fill('Edited name while saving');
  const notes = page.getByRole('textbox', { name: 'Notes' });
  await notes.fill('Unsent notes');
  await description.fill('New edits while saving');
  (description.element() as HTMLTextAreaElement).setSelectionRange(9, 9);
  const acknowledgement = {
    ...initial,
    root: {
      ...initial.root,
      draft: { ...draft, status: 'Draft saved just now' },
      sections: initial.root.sections.map((section) => ({
        ...section,
        fields: [...fields].reverse().map((field) => ({
          ...field,
          ...(field.key === 'notes' ? {} : { value: actions[0]?.data[`field-${field.key}`] }),
        })),
      })),
    },
  };
  render(acknowledgement);
  await expectSelection('Description', 'New edits while saving', 9);
  await expect.element(name).toHaveValue('Edited name while saving');
  await expect.element(notes).toHaveValue('Unsent notes');
  expect(page.getByRole('status').element()).toBe(status);
  expect(status.textContent).toBe('Draft saved just now');
  expect([...mutations, ...observer.takeRecords()].length).toBeGreaterThan(0);
  observer.disconnect();
  expect(actions).toHaveLength(2);

  render({
    ...acknowledgement,
    root: {
      ...acknowledgement.root,
      sections: initial.root.sections.map((section) => ({
        ...section,
        fields: fields.map((field) =>
          field.key === 'description' ? { ...field, value: 'Host replacement' } : field,
        ),
      })),
    },
  });
  await expect.element(description).toHaveValue('Host replacement');
  await page.getByRole('button', { name: 'Create workspace' }).click();
  expect(actions[2]).toMatchObject({
    action: 'create',
    data: {
      'field-name': 'Edited name while saving',
      'field-description': 'Host replacement',
      'field-notes': 'Unsent notes',
    },
  });
});

it.each([
  {
    block: 'pricing',
    prop: 'billing',
    action: 'billing.period',
    from: 'Monthly',
    to: 'Yearly',
    values: ['month', 'year'],
  },
  {
    block: 'dashboard',
    prop: 'period',
    action: 'period',
    from: '7 days',
    to: '30 days',
    values: ['7d', '30d'],
  },
])(
  'keeps keyboard selection working after a $block response',
  async ({ block, prop, action, from, to, values }) => {
    const spec = example(block);
    render(spec);
    const first = page.getByRole('radio', { name: from });
    const second = page.getByRole('radio', { name: to });
    await first.click();
    await userEvent.keyboard('{ArrowRight}');
    expect(actions).toMatchObject([{ action, data: { value: values[1] } }]);
    render({ ...spec, root: { ...spec.root, [prop]: values[1] } });
    await expect.poll(() => second.element().matches(':focus')).toBe(true);
    await expect.element(second).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(first).toBeChecked();
    expect(actions).toMatchObject([
      { action, data: { value: values[1] } },
      { action, data: { value: values[0] } },
    ]);
  },
);

it.each([390, 760, 1200])(
  'S4 S6 has a single visible plan action sequence at %i px',
  async (width) => {
    surface.style.inlineSize = `${String(width)}px`;
    render(example('pricing'));
    const actions =
      width < 760
        ? (['Start a trial', 'Start free', 'Talk to us'] as const)
        : (['Start free', 'Start a trial', 'Talk to us'] as const);
    const first = page.getByRole('button', { name: actions[0] });
    await expect.element(first).toBeVisible();
    (first.element() as HTMLElement).focus();
    for (const name of actions.slice(1)) {
      await userEvent.keyboard('{Tab}');
      await expect
        .poll(() => page.getByRole('button', { name }).element().matches(':focus'))
        .toBe(true);
    }
    expect([...surface.querySelectorAll('thead th')].map((cell) => cell.textContent)).toEqual([
      'Feature',
      'Free',
      'Pro',
      'Enterprise',
    ]);
  },
);

it('S9 renders inline claim markers in the original text order', () => {
  const spec = example('report');
  render({
    ...spec,
    root: {
      ...spec.root,
      lead: {
        segments: [
          { text: 'Latency fell.', refs: ['runs'] },
          { text: ' Cache warm-up helped.', refs: ['runs'] },
        ],
      },
    },
  });
  const claim = surface.querySelector('article > p');
  if (!claim) throw new Error('Missing report claim');
  expect(
    [...claim.childNodes].map((child) =>
      child.nodeType === Node.TEXT_NODE ? child.textContent : child.nodeName,
    ),
  ).toEqual(['Latency fell.', 'KI-CITATION', ' Cache warm-up helped.', 'KI-CITATION']);
});

it('S10 keeps the named navigation target and updates the filter count for empty results', () => {
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map([
      ['plus', '<path />'],
      ['ellipsis-vertical', '<path />'],
    ]),
  );
  const spec = example('list-detail');
  render(spec);
  expect(surface.querySelector('ki-filter-bar')?.getAttribute('results')).toBe('1');
  const root: Record<string, unknown> = {
    ...spec.root,
    view: 'list',
    list: { ...(spec.root['list'] as object), data: { rows: [] } },
    filter: { ...(spec.root['filter'] as object), search: 'unknown' },
  };
  delete root['current'];
  render({ ...spec, root });
  expect(surface.querySelector('ki-filter-bar')?.getAttribute('results')).toBe('0');
  const nav = surface.querySelector('nav[aria-label="Tickets"]');
  expect(nav?.textContent).toBe('No matching tickets');
  expect(nav?.querySelector('ki-button')).toBeNull();
  render(spec);
  expect(surface.querySelector('ki-filter-bar')?.getAttribute('results')).toBe('1');
});

it('S12 keeps the prompt draft when the host removes the artifact', async () => {
  const spec = example('agent-workspace');
  render(spec);
  const prompt = page.getByRole('textbox', { name: 'Message' });
  await prompt.fill('Follow-up draft');
  (prompt.element() as HTMLTextAreaElement).setSelectionRange(4, 9);
  const root = { ...spec.root };
  delete root['artifact'];
  render({ ...spec, root });
  await expectSelection('Message', 'Follow-up draft', 4, 9);
  expect(surface.querySelector('ki-artifact')).toBeNull();
  expect(surface.querySelector('ki-conversation')?.textContent).toContain(
    'Failures rose on Thursday.',
  );
});
