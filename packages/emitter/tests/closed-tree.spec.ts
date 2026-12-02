// @spec:301-catalog-host-options
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import {
  catalogData,
  createCatalog,
  getBlock,
  renderUiSpec,
  type UiSpecNode,
  validateUiSpec,
} from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it, vi } from 'vitest';
import { catalogPrompt, repairPrompt, uiSpecJsonSchema } from '../src/index.js';
import { catalogPrompt as hostPrompt } from '../src/prop-aware-prompt.js';
import { uiSpecCompactJsonSchema, uiSpecComponentJsonSchema } from '../src/compact.js';

describe('closed tree artifacts', () => {
  it('S9 advertises only literal catalog nodes across prompt and schemas', () => {
    const options = { closedTree: true, components: ['ki-card', 'p'] } as const;
    const prompt = catalogPrompt(catalogData, options);
    expect(prompt.ok && prompt.artifact).toContain('### <ki-card>');
    expect(prompt.ok && prompt.artifact).not.toMatch(/### <p>|## Blocks|<a[ >]|native anchor/u);

    const root = { component: 'ki-card', slots: { '': ['Sample'] } };
    for (const result of [
      uiSpecJsonSchema(catalogData, options),
      uiSpecCompactJsonSchema(catalogData, options),
      uiSpecComponentJsonSchema(catalogData, 'ki-card', options),
    ]) {
      if (!result.ok) throw new Error(JSON.stringify(result.issues));
      const validate = new Ajv2020({ strict: false }).compile(result.artifact);
      expect(validate({ root, version: 1 })).toBe(true);
      for (const child of [{ component: 'p' }, { block: 'states' }]) {
        expect(validate({ root: { ...root, slots: { '': [child] } }, version: 1 })).toBe(false);
      }
    }

    const example = getBlock('states')?.example;
    expect(example).toBeDefined();
    for (const derive of [uiSpecJsonSchema, uiSpecCompactJsonSchema]) {
      const open = derive(catalogData);
      const closed = derive(catalogData, { closedTree: true });
      expect(JSON.stringify(open)).toContain('"block:states"');
      expect(JSON.stringify(closed)).not.toContain('"block:states"');
    }
    const strict = uiSpecJsonSchema(catalogData, { ...options, target: 'openai-strict' });
    expect(strict.ok && JSON.stringify(strict.artifact)).not.toContain('#/$defs/p');
    expect(uiSpecComponentJsonSchema(catalogData, 'p', options)).toMatchObject({
      issues: [{ code: 'unknown-component', value: 'p' }],
      ok: false,
    });
  });

  it('S9 omits authored anchors and HTML table attribute instructions', () => {
    const result = hostPrompt(catalogData, {
      closedTree: true,
      components: [
        'ki-breadcrumb-item',
        'ki-card',
        'ki-pagination',
        'ki-source',
        'ki-table',
        'ki-top-nav',
      ],
    });
    const text = result.ok && result.artifact;
    expect(text).not.toMatch(
      /\banchors?\b|\bdata-(?:key|sort|numeric|meta)\b|\baria-sort\b|`a \{/iu,
    );
    expect(text).not.toContain('Set href, labels');
    expect(text).toContain('- Slots:');
  });

  it('S9 suppresses advice for plain images and non-interactive native slot markup', () => {
    const options = { components: ['ki-avatar', 'ki-chip', 'ki-copy-button'] };
    const open = hostPrompt(catalogData, options);
    expect(open.ok && open.artifact).toMatch(/plain img|non-interactive markup/iu);
    for (const emit of [catalogPrompt, hostPrompt]) {
      const closed = emit(catalogData, { ...options, closedTree: true });
      expect(closed.ok).toBe(true);
      expect(closed.ok && closed.artifact).not.toMatch(/plain img|non-interactive markup/iu);
    }
  });

  it('S10 turns a closed-tree diagnostic into one repair message', () => {
    const report = validateUiSpec({ root: { component: 'p' }, version: 1 }, { closedTree: true });
    const repair = repairPrompt(report);
    expect(repair).toContain('native-primitive-not-allowed');
    expect(repair).toContain('root.component');
  });
});

// A few contracts require structured data, a companion node, or a more
// specific sample than the prompt can derive from a single entry's props.
const field = { id: 'notes', component: 'ki-textarea', props: { label: 'Notes' } };
const tour = {
  component: 'ki-card',
  slots: {
    '': [
      field,
      {
        component: 'ki-tour',
        slots: { '': [{ component: 'ki-tour-step', props: { for: 'notes', heading: 'Notes' } }] },
      },
    ],
  },
};
const closedExamples: Readonly<Record<string, UiSpecNode>> = {
  'ki-button': { component: 'ki-button' },
  'ki-chart': {
    component: 'ki-chart',
    props: {
      heading: 'Activity',
      description: 'One day of activity.',
      type: 'bar',
      data: { rows: [{ category: 'A', value: 1 }] },
      x: { field: 'category', type: 'ordinal' },
      y: { field: 'value', type: 'quantitative' },
    },
  },
  'ki-command-palette': { component: 'ki-command-palette' },
  'ki-data-table': {
    component: 'ki-data-table',
    props: {
      caption: 'Runs',
      columns: '[{"key":"name","label":"Name"}]',
      rows: '[{"id":"first","name":"Build"}]',
    },
  },
  'ki-description-list': {
    component: 'ki-description-list',
    props: { label: 'Build details' },
    slots: {
      '': [{ component: 'ki-description', props: { name: 'Status' }, slots: { '': ['Ready'] } }],
    },
  },
  'ki-file-tree': { component: 'ki-file-tree', props: { 'files-json': '[{"path":"notes.txt"}]' } },
  'ki-icon-button': { component: 'ki-icon-button', props: { label: 'Help' } },
  'ki-image': { component: 'ki-image', props: { src: '/mountains.webp', alt: 'Mountains' } },
  'ki-json-viewer': { component: 'ki-json-viewer', props: { json: '{}' } },
  'ki-notification-center': { component: 'ki-notification-center' },
  'ki-source': { component: 'ki-source', props: { href: '/guide', title: 'Guide' } },
  'ki-time-slot-picker': {
    component: 'ki-time-slot-picker',
    props: { label: 'Time', 'slots-json': '[{"start":"2026-12-01T09:00:00Z","available":true}]' },
  },
  'ki-tour': tour,
  'ki-tour-step': tour,
  'ki-user-menu': { component: 'ki-user-menu', props: { name: 'Casey' } },
  'ki-workflow': {
    component: 'ki-workflow',
    props: { label: 'Deployment' },
    slots: {
      '': [{ component: 'ki-workflow-node', props: { 'step-id': 'build', heading: 'Build' } }],
    },
  },
  'ki-writing-assistant': {
    component: 'ki-card',
    slots: { '': [field, { component: 'ki-writing-assistant', props: { for: 'notes' } }] },
  },
};

it('S9 closed guidance for each component omits native authoring directions and renders its example', async () => {
  const resolveCatalogDependency = createRequire(
    new URL('../../catalog/package.json', import.meta.url),
  );
  const { Window } = (await import(
    pathToFileURL(resolveCatalogDependency.resolve('happy-dom')).href
  )) as {
    Window: new () => { document: Document; happyDOM: { close: () => Promise<void> } };
  };
  const window = new Window();
  const leaks: string[] = [];
  vi.stubGlobal(Symbol.for('kimen.icon-registry.v1'), new Map([['info', '<path />']]));
  try {
    for (const tag of Object.keys(catalogData.components).filter((tag) => tag.startsWith('ki-'))) {
      const result = hostPrompt(catalogData, {
        closedTree: true,
        components: [tag],
        icons: ['info'],
      });
      if (!result.ok) throw new Error(JSON.stringify(result.issues));
      const guidance =
        result.artifact.split('## Components')[1]?.split('## Example (valid)')[0] ?? '';
      for (const line of guidance.split('\n')) {
        if (line.startsWith('- Events (')) continue;
        const prose = line.replace(/^ {2}- `[^`]*`.+? — | \(default: .*\)$/gu, '');
        if (prose.startsWith('  - `')) continue;
        if (
          /<\/?[a-z][a-z0-9]*(?=[\s/>])|\b(?:native\b|light-DOM|HTML|(?:direct|authored) anchors?)\b/iu.test(
            prose,
          )
        ) {
          leaks.push(`${tag}: ${line}`);
        }
      }
      const sample = /## Example \(valid\)\n```json\n([\s\S]*?)\n```/u.exec(result.artifact)?.[1];
      const spec: unknown =
        sample === undefined ? { version: 1, root: closedExamples[tag] } : JSON.parse(sample);
      const surface = window.document.createElement('div');
      const rendered = renderUiSpec(spec, { closedTree: true, surface });
      expect(rendered, tag).toEqual({ ok: true, diagnostics: [] });
      expect(surface.querySelector(tag)?.localName, tag).toBe(tag);
    }
    expect(leaks).toEqual([]);

    const tag = 'demo-composition';
    const approved = 'Put plain text in the default slot.';
    const registration = createCatalog(
      {
        components: {
          [tag]: {
            tag,
            description:
              'Use img-based logos when composing branding. Use strong-wrapped copy for emphasis. Put each item in a paragraph.',
            whenToUse: approved,
            whenNotToUse: 'Use a different component for long workflows.',
            props: {},
            slots: { '': 'Content.' },
            events: {},
            propGuidance: [{ field: 'whenToUse', text: approved, props: [], closedSafe: true }],
          },
        },
      },
      { extend: catalogData },
    );
    if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
    const { catalog } = registration;
    const prompt = hostPrompt(catalog, { components: [tag], closedTree: true });
    expect(prompt.ok && prompt.artifact).toContain(approved);
    expect(prompt.ok && prompt.artifact).not.toMatch(/img-based|strong-wrapped|paragraph/u);
    const compose = (child: string | UiSpecNode) => ({
      version: 1,
      root: { component: tag, slots: { '': [child] } },
    });
    const output = window.document.createElement('div');
    expect(
      renderUiSpec(compose('Plain text'), { catalog, surface: output, closedTree: true }).ok,
    ).toBe(true);
    for (const child of [
      { component: 'img', props: { src: '/mark.webp', alt: 'Logo' } },
      { component: 'strong', slots: { '': ['Emphasis'] } },
      { component: 'p', slots: { '': ['Item'] } },
    ]) {
      expect(renderUiSpec(compose(child), { catalog, surface: output }).ok).toBe(true);
      expect(
        renderUiSpec(compose(child), { catalog, surface: output, closedTree: true }),
      ).toMatchObject({
        ok: false,
        diagnostics: [{ rule: 'native-primitive-not-allowed' }],
      });
    }

    // Exercise the compositions mentioned in the open advice and the
    // literal alternatives advertised by the closed prompt.
    const surface = window.document.createElement('div');
    const pairs = [
      {
        native: { component: 'img', props: { src: '/mark.webp', alt: 'Logo' } },
        literal: { component: 'ki-avatar', props: { label: 'Logo' } },
      },
      ...['ki-chip', 'ki-copy-button'].map((component) => {
        const sample = (child: string | UiSpecNode) => ({
          component,
          props: component === 'ki-copy-button' ? { value: 'New' } : {},
          slots: { '': [child] },
        });
        return {
          native: sample({ component: 'strong', slots: { '': ['New'] } }),
          literal: sample('New'),
        };
      }),
    ];
    for (const { native, literal } of pairs) {
      expect(renderUiSpec({ version: 1, root: native }, { surface }).ok).toBe(true);
      const previous = surface.innerHTML;
      expect(
        renderUiSpec({ version: 1, root: native }, { surface, closedTree: true }),
      ).toMatchObject({
        ok: false,
        diagnostics: [{ rule: 'native-primitive-not-allowed' }],
      });
      expect(surface.innerHTML).toBe(previous);
      expect(renderUiSpec({ version: 1, root: literal }, { surface, closedTree: true }).ok).toBe(
        true,
      );
    }
  } finally {
    vi.unstubAllGlobals();
    await window.happyDOM.close();
  }
});
