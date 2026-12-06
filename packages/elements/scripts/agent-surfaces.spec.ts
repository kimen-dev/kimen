// @spec:017-agent-surfaces
// @spec:018-project-integrity-hardening
// @spec:154-action-per-event
// @spec:120-ki-rating
// @spec:003-ki-input
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  buildGenUiSection,
  buildLlmsDocuments,
  buildLlmsIndex,
  buildLlmsTxt,
  buildManifest,
  buildRootLlmsTxt,
  normalizeDocs,
  serializeJson,
  validateDocs,
  validateGenUiSurfaces,
} from './agent-surfaces.mjs';
import { runBuildSurfaces } from './build-surfaces.mjs';

const packageRoot = new URL('..', import.meta.url);
const docsUrl = new URL('./generated/docs.json', packageRoot);
const pkgUrl = new URL('./package.json', packageRoot);
const preamble = [
  'Install with `pnpm add @kimen/elements`.',
  '',
  'Register components with `defineCustomElement` before use.',
].join('\n');

const readJson = async (url: URL): Promise<unknown> => JSON.parse(await readFile(url, 'utf8'));
const readFixture = (name: string): Promise<unknown> =>
  readJson(new URL(`./fixtures/${name}`, import.meta.url));

interface PackageFixture {
  description: string;
}

interface DocsFixture {
  components: {
    tag: string;
    slots?: { name: string; docs: string }[];
    docsTags?: { name: string; text: string }[];
    props?: {
      name: string;
      attr?: string;
      type?: string;
      required?: boolean;
      docsTags?: { name: string; text: string }[];
    }[];
  }[];
}

interface ManifestMember {
  name: string;
}

interface ManifestCssPropertyFixture {
  name: string;
  description: string;
  layer: 'semantic' | 'component';
}

interface ManifestBuildFixture {
  packageExports: Record<string, { types: string; import: string }>;
  cssPropertiesByTag: Record<string, ManifestCssPropertyFixture[]>;
}

const s9CssProperties: ManifestCssPropertyFixture[] = [
  {
    name: '--ki-dialog-backdrop-bg',
    description: 'Background color behind the modal dialog.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-bg',
    description: 'Background color of the dialog surface.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-border',
    description: 'Border drawn around the dialog surface.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-fg',
    description: 'Foreground color inherited by dialog content.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-focus-ring-color',
    description: 'Color of the visible dialog focus ring.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-focus-ring-offset',
    description: 'Offset between the dialog and its focus ring.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-focus-ring-width',
    description: 'Width of the visible dialog focus ring.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-gap',
    description: 'Gap between the dialog heading, body and footer.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-heading-font-size',
    description: 'Font size of the visible dialog heading.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-heading-font-weight',
    description: 'Font weight of the visible dialog heading.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-heading-line-height',
    description: 'Line height of the visible dialog heading.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-max-width',
    description: 'Maximum inline size of the dialog surface.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-min-width',
    description: 'Minimum inline size of the dialog surface.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-motion-duration',
    description: 'Duration of dialog and backdrop entry transitions.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-motion-easing',
    description: 'Easing curve of dialog and backdrop entry transitions.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-padding',
    description: 'Internal padding of the dialog surface.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-radius',
    description: 'Corner radius of the dialog surface.',
    layer: 'component',
  },
  {
    name: '--ki-dialog-shadow',
    description: 'Elevation shadow of the dialog surface.',
    layer: 'component',
  },
  {
    name: '--ki-typography-family-body',
    description: 'Body font family inherited by dialog content.',
    layer: 'semantic',
  },
];

const s9ManifestInputs: ManifestBuildFixture = {
  packageExports: {
    './ki-dialog': {
      types: './dist/components/ki-dialog.d.ts',
      import: './dist/components/ki-dialog.js',
    },
  },
  cssPropertiesByTag: {
    'ki-dialog': s9CssProperties,
  },
};

const buildPublishedManifest = buildManifest as unknown as (
  docs: unknown,
  inputs: ManifestBuildFixture,
) => ReturnType<typeof buildManifest>;

const readKiDialogDocs = async () => {
  const docs = normalizeDocs(await readJson(docsUrl));
  return {
    ...docs,
    components: docs.components.filter(
      (component: { tag?: string }) => component.tag === 'ki-dialog',
    ),
  };
};

const guidance = (component: { docsTags?: { name: string; text: string }[] }, name: string) =>
  component.docsTags?.find((tag) => tag.name === name)?.text;

interface GenUiEntryPoint {
  name: string;
  signature?: string;
  summary: string;
}

interface GenUiPackage {
  directory: string;
  whenToUse: string;
  whenNotToUse: string;
  entryPoints: GenUiEntryPoint[];
}

interface GenUiSurfaces {
  intro: string[];
  packages: GenUiPackage[];
}

interface GenUiPackageSource {
  directory: string;
  packageJson: { name: string; description: string };
  indexSource: string;
}

const genUiFixture: GenUiSurfaces = {
  intro: ['GenUI layer intro prose.'],
  packages: [
    {
      directory: 'packages/catalog',
      whenToUse: 'Guard agent-emitted UI at the GenUI boundary.',
      whenNotToUse: 'Hand-authored pages that never render agent output.',
      entryPoints: [
        {
          name: 'validateUiSpec',
          signature: 'validateUiSpec(input, options?) => ValidationReport',
          summary: 'Accepts or rejects an agent-emitted UI spec.',
        },
        { name: 'catalogData', summary: 'The generated catalog document.' },
      ],
    },
  ],
};

const genUiPackagesFixture: GenUiPackageSource[] = [
  {
    directory: 'packages/catalog',
    packageJson: { name: '@kimen/catalog', description: 'Neutral catalog fixture.' },
    indexSource: [
      "export { validateUiSpec } from './validate.js';",
      "export { catalogData } from './generated/catalog.js';",
      '',
    ].join('\n'),
  },
];

const workspaceRoot = new URL('../../..', import.meta.url);
const readWorkspaceGenUi = async (): Promise<{
  genUi: GenUiSurfaces;
  packages: GenUiPackageSource[];
}> => {
  const genUi = (await readJson(
    new URL('docs/genui-surfaces.json', workspaceRoot),
  )) as GenUiSurfaces;
  const packages = await Promise.all(
    genUi.packages.map(async (entry) => ({
      directory: entry.directory,
      packageJson: (await readJson(
        new URL(`${entry.directory}/package.json`, workspaceRoot),
      )) as GenUiPackageSource['packageJson'],
      indexSource: await readFile(
        new URL(`${entry.directory}/src/index.ts`, workspaceRoot),
        'utf8',
      ),
    })),
  );
  return { genUi, packages };
};

describe('agent surfaces', () => {
  it('S33 declares labelHidden as an opt-in reflected ki-input attribute', async () => {
    const manifest = buildManifest(normalizeDocs(await readJson(docsUrl)));
    const input = manifest.modules.find(
      (candidate: { path: string }) => candidate.path === 'src/components/ki-input/ki-input.tsx',
    )?.declarations[0];

    expect(
      input?.members.find((member: ManifestMember) => member.name === 'labelHidden'),
    ).toMatchObject({
      type: { text: 'boolean' },
      default: 'false',
      attribute: 'label-hidden',
      reflects: true,
    });
    expect(input?.members.find((member: ManifestMember) => member.name === 'label')).toMatchObject({
      required: true,
    });
  });

  it('S21 declares the neutral default and S22 exposes a reflected rating tone', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const manifest = buildManifest(docs);
    const module = manifest.modules.find(
      (candidate: { path: string }) => candidate.path === 'src/components/ki-rating/ki-rating.tsx',
    );
    const tone = module?.declarations[0]?.members.find(
      (member: ManifestMember) => member.name === 'tone',
    );

    expect(tone).toMatchObject({
      kind: 'field',
      type: { text: '"neutral" | "primary"' },
      default: "'neutral'",
      attribute: 'tone',
      reflects: true,
    });
  });

  it('S6 normalizeDocs removes timestamps, absolute reference paths, and serializes stable bytes', async () => {
    const docs = await readFixture('path-a-docs.json');
    const normalized = normalizeDocs(docs, {
      packageRoot: '/Users/alice/work/kimen/packages/elements',
    });
    const bytesA = serializeJson(normalized);
    const bytesB = serializeJson(
      normalizeDocs(docs, { packageRoot: '/Users/alice/work/kimen/packages/elements' }),
    );

    expect(normalized).not.toHaveProperty('timestamp');
    expect(bytesA).toBe(bytesB);
    expect(bytesA.endsWith('\n')).toBe(true);
    expect(bytesA.endsWith('\n\n')).toBe(false);
    expect(bytesA).not.toContain('/Users/');
    expect(bytesA).toContain('"path": "src/components/ki-button/ki-button.tsx"');
  });

  it('serializes the same type library when Stencil discovers files in a different order', () => {
    const types = [
      [
        'src/components/ki-tour/ki-tour.tsx::KiTourEntry',
        { path: 'src/components/ki-tour/ki-tour.tsx' },
      ],
      [
        'src/components/ki-tree/ki-tree.tsx::KiTreeSelection',
        { path: 'src/components/ki-tree/ki-tree.tsx' },
      ],
    ];
    const first = normalizeDocs({ typeLibrary: Object.fromEntries(types) });
    const second = normalizeDocs({ typeLibrary: Object.fromEntries([...types].reverse()) });

    expect(serializeJson(first)).toBe(serializeJson(second));
  });

  it('S1 buildManifest describes ki-button facets with stable custom-elements fields', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const manifest = buildManifest(docs);
    // Locate ki-button by path: manifest modules follow the docs' alphabetical
    // order, so a component sorting before "button" (e.g. ki-badge) would take
    // index 0 and break this button-specific assertion.
    const module = manifest.modules.find(
      (candidate: { path: string }) => candidate.path === 'src/components/ki-button/ki-button.tsx',
    );
    if (!module) {
      throw new Error('ki-button module missing from manifest');
    }
    const declaration = module.declarations[0];

    expect(manifest.schemaVersion).toBe('1.0.0');
    expect(module.path).toBe('src/components/ki-button/ki-button.tsx');
    expect(declaration.name).toBe('KiButton');
    expect(declaration.tagName).toBe('ki-button');
    expect(module.exports).toEqual([
      {
        kind: 'js',
        name: 'KiButton',
        declaration: { name: 'KiButton', module: 'src/components/ki-button/ki-button.tsx' },
      },
      {
        kind: 'custom-element-definition',
        name: 'ki-button',
        declaration: { name: 'KiButton', module: 'src/components/ki-button/ki-button.tsx' },
      },
    ]);
    // Keep the full field list so accidental additions and missing
    // members are both visible in the generated manifest.
    expect(declaration.members.map((member: ManifestMember) => member.name)).toEqual([
      'command',
      'commandfor',
      'controlled',
      'controls',
      'current',
      'disabled',
      'download',
      'expanded',
      'href',
      'loading',
      'loadingLabel',
      'name',
      'rel',
      'selected',
      'size',
      'target',
      'toggle',
      'tone',
      'type',
      'value',
      'variant',
    ]);
    expect(declaration.attributes).toHaveLength(21);
    expect(declaration.slots).toHaveLength(3);
    expect(declaration.cssParts.map((part: { name: string }) => part.name)).toEqual([
      'button',
      'label',
      'spinner',
    ]);
    expect(declaration.events).toMatchObject([
      {
        name: 'ki-activate',
        type: { text: 'CustomEvent<{ current: boolean; proposed: boolean }>' },
      },
      { name: 'ki-change', type: { text: 'CustomEvent<{ selected: boolean }>' } },
    ]);
    expect(declaration.cssProperties).toEqual([]);
    expect(declaration.members.map((member: ManifestMember) => member.name)).toContain('variant');
    expect(
      declaration.members.find((member: ManifestMember) => member.name === 'variant'),
    ).toMatchObject({
      kind: 'field',
      type: { text: '"ghost" | "outline" | "primary" | "quaternary" | "secondary" | "tertiary"' },
      default: "'secondary'",
      attribute: 'variant',
      reflects: true,
    });
  });

  it('S9 buildManifest resolves every ki-dialog module reference through its published export', async () => {
    const docs = await readKiDialogDocs();
    const module = buildPublishedManifest(docs, s9ManifestInputs).modules[0];

    expect(module).toMatchObject({
      path: 'dist/components/ki-dialog.js',
      exports: [
        {
          kind: 'js',
          declaration: { module: 'dist/components/ki-dialog.js' },
        },
        {
          kind: 'custom-element-definition',
          declaration: { module: 'dist/components/ki-dialog.js' },
        },
      ],
    });
  });

  it('S9 buildManifest resolves a direct-subpath export pattern without falling back to source', async () => {
    const docs = await readKiDialogDocs();
    const module = buildPublishedManifest(docs, {
      ...s9ManifestInputs,
      packageExports: {
        './ki-*': {
          types: './dist/components/ki-*.d.ts',
          import: './dist/components/ki-*.js',
        },
      },
    }).modules[0];

    expect(module.path).toBe('dist/components/ki-dialog.js');
    expect(
      module.exports.every(
        (entry: { declaration: { module: string } }) => entry.declaration.module === module.path,
      ),
    ).toBe(true);
  });

  it('S9 buildManifest copies every ki-dialog property description to its attribute', async () => {
    const docs = await readKiDialogDocs();
    const component = docs.components[0];
    const declaration = buildPublishedManifest(docs, s9ManifestInputs).modules[0].declarations[0];

    expect(
      Object.fromEntries(
        declaration.attributes.map((attribute: { name: string; description?: string }) => [
          attribute.name,
          attribute.description,
        ]),
      ),
    ).toEqual(
      Object.fromEntries(
        component.props.map((property: { attr: string; docs: string }) => [
          property.attr,
          property.docs,
        ]),
      ),
    );
  });

  it('S9 buildManifest describes every public semantic and component CSS property consumed by ki-dialog', async () => {
    const docs = await readKiDialogDocs();
    const declaration = buildPublishedManifest(docs, s9ManifestInputs).modules[0].declarations[0];

    expect(declaration.cssProperties).toEqual(
      s9CssProperties.map(({ name, description }) => ({ name, description })),
    );
  });

  it('S9 buildLlmsTxt renders the same derived public CSS-property contract', async () => {
    const docs = await readKiDialogDocs();
    const summary = buildLlmsTxt(
      docs,
      (await readJson(pkgUrl)) as PackageFixture,
      preamble,
      s9ManifestInputs,
    );

    expect(summary).toContain(
      'CSS custom properties:\n- `--ki-dialog-backdrop-bg`: Background color behind the modal dialog.',
    );
    expect(summary).toContain(
      '- `--ki-typography-family-body`: Body font family inherited by dialog content.',
    );
  });

  it('S3 buildManifest carries when-to-use guidance verbatim from docsTags', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const component = docs.components[0];
    const declaration = buildManifest(docs).modules[0].declarations[0];

    expect(declaration.whenToUse).toBe(guidance(component, 'whenToUse'));
    expect(declaration.whenNotToUse).toBe(guidance(component, 'whenNotToUse'));
  });

  it("S3 the component's own document and the complete summary carry the guidance verbatim", async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const component = docs.components.find(
      (candidate: { tag: string }) => candidate.tag === 'ki-button',
    );
    const whenToUse = guidance(component, 'whenToUse') ?? '';
    const whenNotToUse = guidance(component, 'whenNotToUse') ?? '';
    const document = buildLlmsDocuments(docs, preamble).find(
      ([file]: [string, string]) => file === 'ki-button.md',
    )?.[1];
    const summary = buildLlmsTxt(docs, (await readJson(pkgUrl)) as PackageFixture, preamble);

    expect(whenToUse).toContain('\n');
    expect(document).toContain(`## When to use\n\n${whenToUse}\n`);
    expect(document).toContain(`## When not to use\n\n${whenNotToUse}\n`);
    expect(summary).toContain(`When to use: ${whenToUse}\nWhen NOT to use: ${whenNotToUse}\n`);
  });

  it('S2 buildLlmsTxt renders package metadata, preamble, facets, and none-lines', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const pkg = (await readJson(pkgUrl)) as PackageFixture;
    const summary = buildLlmsTxt(docs, pkg, preamble);

    expect(summary.startsWith('# @kimen/elements')).toBe(true);
    expect(summary).toContain(`> ${pkg.description}`);
    expect(summary).toContain(preamble);
    expect(summary).toContain('### ki-button');
    expect(summary).toContain('Attributes:\n- `disabled` (boolean, default false):');
    expect(summary).toContain(
      'Slots:\n- (default): Label content. This is the accessible name source.',
    );
    expect(summary).toContain('Parts:\n- `button`: Internal native button.');
    expect(summary).toContain('Events: none');
    expect(summary).toContain('Methods: none');
  });

  it('S2 shipped installation guidance uses only public package exports', async () => {
    const shippedPreamble = await readFile(
      new URL('./scripts/llms-preamble.txt', packageRoot),
      'utf8',
    );

    expect(shippedPreamble).toContain('pnpm add @kimen/elements @kimen/tokens');
    expect(shippedPreamble).toContain(
      "import { defineCustomElement as defineKiButton } from '@kimen/elements/ki-button';",
    );
    expect(shippedPreamble).toContain("import '@kimen/tokens/css/core';");
    expect(shippedPreamble).toContain("import '@kimen/tokens/css/ki-button';");
    expect(shippedPreamble).not.toContain('/dist/');
  });

  it('S2 shipped installation guidance attributes color-scheme to the stylesheet that declares it', async () => {
    const [shippedPreamble, coreCss, themeCss, pageContractCss] = await Promise.all([
      readFile(new URL('./scripts/llms-preamble.txt', packageRoot), 'utf8'),
      readFile(new URL('../tokens/dist/css/core.css', packageRoot), 'utf8'),
      readFile(new URL('../tokens/dist/css/tokens.css', packageRoot), 'utf8'),
      readFile(new URL('../tokens/dist/css/base.css', packageRoot), 'utf8'),
    ]);
    const guidance = shippedPreamble.replace(/\s+/gu, ' ');

    // The facts the guidance must describe: the token stylesheets (the core,
    // and the full sheet that replaces it) own the scheme; the page contract
    // paints the page from tokens and lays out unregistered group items.
    expect(coreCss).toContain('color-scheme: light dark;');
    expect(themeCss).toContain('color-scheme: light dark;');
    expect(pageContractCss).not.toContain('color-scheme');
    expect(pageContractCss).toMatch(/:where\(:not\(:defined\)\) \{\s+display: block;/u);
    expect(guidance).not.toMatch(/page contract declares `color-scheme`/u);
    expect(guidance).toContain(
      '`@kimen/tokens/css/core` once per page: it is the onmars default theme without the component tokens',
    );
    expect(guidance).toContain('together with the `color-scheme` they resolve from');
    expect(guidance).toContain(
      'The simple alternative is `@kimen/tokens/css` once per page in place of the core and the tag sheets',
    );
    expect(guidance).toContain('Load `@kimen/tokens/css/base` — the page contract — with either');
    expect(guidance).toContain('one per line until their tags register');
    expect(guidance).not.toMatch(/page contract — is optional/u);
  });

  it('S1 S2 render a documented public method in the manifest and llms.txt', async () => {
    const docs = normalizeDocs(await readFixture('path-a-docs.json'));
    const component = docs.components[0];
    component.methods = [
      {
        name: 'show',
        docs: 'Opens the dialog modally.',
        docsTags: [],
        signature: 'show(force: boolean) => Promise<void>',
        returns: { type: 'Promise<void>', docs: '' },
        parameters: [{ name: 'force', type: 'boolean', docs: 'Force open even if busy.' }],
        complexType: {
          signature: 'show(force: boolean) => Promise<void>',
          parameters: [{ name: 'force', type: 'boolean', docs: 'Force open even if busy.' }],
          references: {},
          return: 'Promise<void>',
        },
      },
    ];

    // Manifest method member reads parameters from `parameters`, never `.map`
    // on the `signature` string (would throw). Return comes from complexType.
    const member = buildManifest(docs).modules[0].declarations[0].members.find(
      (entry: ManifestMember & { kind?: string }) => entry.kind === 'method',
    );
    expect(member).toMatchObject({
      kind: 'method',
      name: 'show',
      privacy: 'public',
      return: { type: { text: 'Promise<void>' } },
      parameters: [
        { name: 'force', type: { text: 'boolean' }, description: 'Force open even if busy.' },
      ],
    });

    // llms.txt lists the method as a one-line facet in the Methods section.
    const summary = buildLlmsTxt(docs, (await readJson(pkgUrl)) as PackageFixture, preamble);
    expect(summary).toContain(
      'Methods:\n- `show(force)` (Promise<void>): Opens the dialog modally.',
    );
  });

  it('S1 S2 render a native event declared with an @event tag in the manifest and llms.txt', async () => {
    const docs = normalizeDocs(await readFixture('path-a-docs.json'));
    const component = docs.components[0];
    component.docsTags = [
      ...(component.docsTags ?? []),
      { name: 'event', text: 'change - Fired after a committed user change.' },
    ];

    // Stencil's docs-json records only @Event() emitters; the @event tag is
    // the contract's source for a natively re-dispatched event.
    const events = buildManifest(docs).modules[0].declarations[0].events;
    expect(events).toContainEqual({
      name: 'change',
      type: { text: 'Event' },
      description: 'Fired after a committed user change.',
    });
    const summary = buildLlmsTxt(docs, (await readJson(pkgUrl)) as PackageFixture, preamble);
    expect(summary).toContain('- `change` (Event): Fired after a committed user change.');
  });

  it('S1 buildManifest marks exactly the props the component contract declares required', async () => {
    const docs = normalizeDocs(await readFixture('path-a-docs.json')) as DocsFixture;
    const component = docs.components[0];
    const variant = component?.props?.[0];
    if (component === undefined || variant === undefined) {
      throw new Error('fixture must declare one prop');
    }
    component.props = [
      { ...variant, required: true },
      { ...variant, attr: 'tone', name: 'tone', required: false },
      {
        ...variant,
        attr: 'title',
        name: 'title',
        required: false,
        docsTags: [{ name: 'catalogRequired', text: '' }],
      },
    ];

    const declaration = buildManifest(docs).modules[0].declarations[0];
    const attributes = declaration.attributes as { name: string; required?: boolean }[];
    const members = declaration.members as { name: string; required?: boolean }[];
    expect(attributes.find((attribute) => attribute.name === 'variant')?.required).toBe(true);
    expect(members.find((member) => member.name === 'variant')?.required).toBe(true);
    expect(attributes.find((attribute) => attribute.name === 'title')?.required).toBe(true);
    expect(members.find((member) => member.name === 'title')?.required).toBe(true);
    // Optional props carry no key at all: absence is the default, and a
    // `required: false` on every attribute would churn the whole manifest.
    expect(attributes.find((attribute) => attribute.name === 'tone')).not.toHaveProperty(
      'required',
    );
    expect(members.find((member) => member.name === 'tone')).not.toHaveProperty('required');
  });

  it('S1 buildManifest carries the numeric bounds a prop declares with @minimum and @maximum', async () => {
    const docs = normalizeDocs(await readFixture('path-a-docs.json')) as DocsFixture;
    const component = docs.components[0];
    const variant = component?.props?.[0];
    if (component === undefined || variant === undefined) {
      throw new Error('fixture must declare one prop');
    }
    component.props = [
      variant,
      {
        ...variant,
        attr: 'count',
        docsTags: [
          { name: 'minimum', text: '0' },
          { name: 'maximum', text: '20' },
        ],
        name: 'count',
        type: 'number | undefined',
      },
    ];
    expect(validateDocs(docs)).toEqual([]);

    const declaration = buildManifest(docs).modules[0].declarations[0];
    const attributes = declaration.attributes as Record<string, unknown>[];
    const members = declaration.members as Record<string, unknown>[];
    expect(attributes.find((attribute) => attribute['name'] === 'count')).toMatchObject({
      maximum: 20,
      minimum: 0,
    });
    expect(members.find((member) => member['name'] === 'count')).toMatchObject({
      maximum: 20,
      minimum: 0,
    });
    const unbounded = attributes.find((attribute) => attribute['name'] === 'variant');
    expect(unbounded).not.toHaveProperty('minimum');
    expect(unbounded).not.toHaveProperty('maximum');
  });

  it('S4 validateDocs rejects a bound that is not a number, not on a number prop, repeated or inverted', async () => {
    const violationsFor = async (
      type: string,
      docsTags: { name: string; text: string }[],
    ): Promise<string[]> => {
      const docs = normalizeDocs(await readFixture('path-a-docs.json')) as DocsFixture;
      const variant = docs.components[0]?.props?.[0];
      if (variant === undefined) {
        throw new Error('fixture must declare one prop');
      }
      variant.type = type;
      variant.docsTags = docsTags;
      return validateDocs(docs);
    };

    expect(await violationsFor('number', [{ name: 'maximum', text: 'twenty' }])).toEqual([
      'ki-button.variant: @maximum must be a finite number, received "twenty"',
    ]);
    expect(await violationsFor('string | undefined', [{ name: 'minimum', text: '0' }])).toEqual([
      'ki-button.variant: @minimum applies to number props only',
    ]);
    expect(
      await violationsFor('number', [
        { name: 'maximum', text: '5' },
        { name: 'maximum', text: '9' },
      ]),
    ).toEqual(['ki-button.variant: @maximum is declared more than once']);
    expect(
      await violationsFor('number', [
        { name: 'minimum', text: '9' },
        { name: 'maximum', text: '5' },
      ]),
    ).toEqual(['ki-button.variant: @minimum 9 is above @maximum 5']);
  });

  it('types a serialized attribute separately from its object property', async () => {
    const docs = normalizeDocs(await readFixture('path-a-docs.json')) as DocsFixture;
    const prop = docs.components[0]?.props?.[0];
    if (prop === undefined) throw new Error('fixture must declare a prop');
    prop.type = 'Intl.NumberFormatOptions | undefined';
    prop.docsTags = [{ name: 'attributeType', text: 'string' }];

    expect(validateDocs(docs)).toEqual([]);
    const declaration = buildManifest(docs).modules[0].declarations[0];
    expect(declaration.attributes[0]).toHaveProperty('type.text', 'string');
    expect(declaration.members[0]).toHaveProperty('type.text', prop.type);
  });

  it('S1 buildManifest carries the url format a string prop declares with @format', async () => {
    const docs = normalizeDocs(await readFixture('path-a-docs.json')) as DocsFixture;
    const component = docs.components[0];
    const variant = component?.props?.[0];
    if (component === undefined || variant === undefined) {
      throw new Error('fixture must declare one prop');
    }
    component.props = [
      variant,
      {
        ...variant,
        attr: 'src',
        docsTags: [{ name: 'format', text: 'url' }],
        name: 'src',
        type: 'string | undefined',
      },
    ];
    expect(validateDocs(docs)).toEqual([]);

    const declaration = buildManifest(docs).modules[0].declarations[0];
    const attributes = declaration.attributes as Record<string, unknown>[];
    const members = declaration.members as Record<string, unknown>[];
    expect(attributes.find((attribute) => attribute['name'] === 'src')?.['format']).toBe('url');
    expect(members.find((member) => member['name'] === 'src')?.['format']).toBe('url');
    expect(attributes.find((attribute) => attribute['name'] === 'variant')).not.toHaveProperty(
      'format',
    );
  });

  it('S4 validateDocs rejects an unknown, misplaced or repeated @format tag', async () => {
    const violationsFor = async (
      type: string,
      docsTags: { name: string; text: string }[],
    ): Promise<string[]> => {
      const docs = normalizeDocs(await readFixture('path-a-docs.json')) as DocsFixture;
      const variant = docs.components[0]?.props?.[0];
      if (variant === undefined) {
        throw new Error('fixture must declare one prop');
      }
      variant.type = type;
      variant.docsTags = docsTags;
      return validateDocs(docs);
    };

    expect(await violationsFor('string', [{ name: 'format', text: 'uri' }])).toEqual([
      'ki-button.variant: @format must be "url", "idref" or "text", received "uri"',
    ]);
    // Spec 154: a string prop that is never a URL, whatever its name, says so.
    expect(await violationsFor('string', [{ name: 'format', text: 'text' }])).toEqual([]);
    expect(await violationsFor('number', [{ name: 'format', text: 'text' }])).toEqual([
      'ki-button.variant: @format text applies to string props only',
    ]);
    expect(await violationsFor('number', [{ name: 'format', text: 'url' }])).toEqual([
      'ki-button.variant: @format url applies to string props only',
    ]);
    // Spec 152: a prop naming another element by id declares `@format idref`.
    expect(await violationsFor('string', [{ name: 'format', text: 'idref' }])).toEqual([]);
    expect(await violationsFor('boolean', [{ name: 'format', text: 'idref' }])).toEqual([
      'ki-button.variant: @format idref applies to string props only',
    ]);
    expect(
      await violationsFor('string', [
        { name: 'format', text: 'url' },
        { name: 'format', text: 'url' },
      ]),
    ).toEqual(['ki-button.variant: @format is declared more than once']);
  });

  it('S4 validateDocs rejects a malformed or duplicated @event tag', async () => {
    const docs = normalizeDocs(await readFixture('path-a-docs.json'));
    const component = docs.components[0];
    component.events = [
      { event: 'change', docs: 'Custom change.', complexType: { original: 'void' } },
    ];
    component.docsTags = [
      ...(component.docsTags ?? []),
      { name: 'event', text: 'no description here' },
      { name: 'event', text: 'change - Native change.' },
    ];

    expect(validateDocs(docs)).toEqual(
      expect.arrayContaining([
        'ki-button.@event: expected "<event-name> - <description>"',
        'ki-button.@event change: event is declared more than once',
      ]),
    );
  });

  it('S2 buildLlmsTxt renders usage examples between guidance and attributes, sorted by file name', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const component = docs.components[0];
    component.usage = {
      'b-form': 'Inside a form:\n\n```html\n<form><ki-button>Save</ki-button></form>\n```\n',
      'a-basic':
        'A primary action:\n\n```html\n<ki-button variant="primary">Save</ki-button>\n```\n',
    };
    const summary = buildLlmsTxt(docs, (await readJson(pkgUrl)) as PackageFixture, preamble);

    expect(summary).toContain(
      [
        `When NOT to use: ${guidance(component, 'whenNotToUse') ?? ''}`,
        '',
        'Examples:',
        '',
        'A primary action:',
        '',
        '```html',
        '<ki-button variant="primary">Save</ki-button>',
        '```',
        '',
        'Inside a form:',
        '',
        '```html',
        '<form><ki-button>Save</ki-button></form>',
        '```',
        '',
        'Attributes:',
      ].join('\n'),
    );
  });

  it('S2 buildLlmsTxt renders no Examples section for components without usage files', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    for (const component of docs.components) {
      component.usage = {};
    }
    const summary = buildLlmsTxt(docs, (await readJson(pkgUrl)) as PackageFixture, preamble);

    expect(summary).not.toContain('Examples:');
    expect(summary).toContain('When NOT to use:');
  });

  it('S3 buildLlmsTxt carries when-to-use guidance verbatim from docsTags', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const component = docs.components[0];
    const summary = buildLlmsTxt(docs, await readJson(pkgUrl), preamble);

    expect(summary).toContain(`When to use: ${guidance(component, 'whenToUse')}`);
    expect(summary).toContain(`When NOT to use: ${guidance(component, 'whenNotToUse')}`);
  });

  it('S4 validateDocs reports undocumented public members and missing guidance', async () => {
    const valid = normalizeDocs(await readFixture('path-a-docs.json'));
    const invalid = structuredClone(valid);
    const component = invalid.components[0];
    component.docsTags = [
      { name: 'whenToUse', text: '' },
      { name: 'part', text: 'button - Internal native button.' },
    ];
    component.props[0].docs = '';
    component.events = [{ event: 'kiAction', docs: '', complexType: { original: 'void' } }];
    component.methods = [{ name: 'focusButton', docs: '', complexType: { return: 'void' } }];
    component.slots = [{ name: 'start', docs: '' }];
    component.parts = [{ name: 'button', docs: '' }];

    expect(validateDocs(valid)).toEqual([]);
    expect(validateDocs(invalid)).toEqual(
      expect.arrayContaining([
        'ki-button.variant: property has no documentation',
        'ki-button: missing @whenNotToUse guidance tag',
        'ki-button.@whenToUse: documentation tag has empty text',
        'ki-button.kiAction: event has no documentation',
        'ki-button.focusButton: method has no documentation',
        'ki-button.slot[start]: slot has no documentation',
        'ki-button.part[button]: part has no documentation',
      ]),
    );
  });

  it('S7 a slot declared @managedSlot stays out of every surface and needs no @slot', async () => {
    // Stencil 4.45 adds every named <slot> its render() returns to docs-json,
    // documented or not. A group-managed slot is not authoring surface: its
    // declaration keeps it out of the manifest and llms.txt instead of failing.
    const raw = structuredClone(await readFixture('path-a-docs.json')) as DocsFixture;
    const [component] = raw.components;
    if (component === undefined) throw new Error('the fixture declares ki-button');
    component.slots = [...(component.slots ?? []), { name: 'managed', docs: '' }];
    component.docsTags = [
      ...(component.docsTags ?? []),
      { name: 'managedSlot', text: 'managed - Filled by the component itself.' },
    ];
    const docs = normalizeDocs(raw);

    expect(validateDocs(docs)).toEqual([]);
    const slots = buildManifest(docs).modules[0].declarations[0].slots ?? [];
    expect(slots.map((slot: { name: string }) => slot.name)).toEqual(['']);
    const summary = buildLlmsTxt(docs, await readJson(pkgUrl), preamble);
    expect(summary).not.toContain('`managed`');
    const [document] = buildLlmsDocuments(docs, preamble);
    expect(document?.[1]).toContain('## Slots\n\n- (default): ');
    expect(document?.[1]).not.toContain('`managed`');
  });

  it('S7 an undeclared rendered slot still fails and a managed slot cannot also be public', async () => {
    const raw = structuredClone(await readFixture('path-a-docs.json')) as DocsFixture;
    const [component] = raw.components;
    if (component === undefined) throw new Error('the fixture declares ki-button');
    component.slots = [...(component.slots ?? []), { name: 'tab', docs: '' }];
    component.docsTags = [
      ...(component.docsTags ?? []),
      { name: 'managedSlot', text: 'nameless' },
      { name: 'managedSlot', text: 'footer - Filled by the component itself.' },
      { name: 'slot', text: 'footer - Public footer.' },
    ];

    expect(validateDocs(normalizeDocs(raw))).toEqual(
      expect.arrayContaining([
        'ki-button.slot[tab]: slot has no documentation',
        'ki-button.@managedSlot: expected "<slot-name> - <reason>"',
        'ki-button.@managedSlot footer: slot is also documented as public with @slot',
      ]),
    );
  });

  it('S7 ki-tabs keeps its auto-assigned tab slot out of the surfaces (#155 regression)', async () => {
    // What @stencil/core 4.45.2 emits for ki-tabs: the internal <slot name="tab">
    // with no docs. Before the declaration the build failed with
    // `ki-tabs.slot[tab]: slot has no documentation` (spec 014: non-API).
    const raw = structuredClone(await readJson(docsUrl)) as DocsFixture;
    const tabs = raw.components.find((candidate) => candidate.tag === 'ki-tabs');
    expect(tabs).toBeDefined();
    if (tabs === undefined) return;
    if (!(tabs.slots ?? []).some((slot) => slot.name === 'tab')) {
      tabs.slots = [...(tabs.slots ?? []), { name: 'tab', docs: '' }];
    }
    const docs = normalizeDocs(raw);

    expect(validateDocs(docs)).toEqual([]);
    const declaration = buildManifest(docs)
      .modules.flatMap(
        (module: { declarations: { tagName?: string; slots?: { name: string }[] }[] }) =>
          module.declarations,
      )
      .find((candidate: { tagName?: string }) => candidate.tagName === 'ki-tabs');
    expect(declaration?.slots?.map((slot: { name: string }) => slot.name)).toEqual(['']);
  });

  it('S4 runBuildSurfaces exits non-zero and prints every validation violation', async () => {
    const tmp = await mkdtemp(join(tmpdir(), 'kimen-surfaces-'));
    const docs = normalizeDocs(await readFixture('path-a-docs.json'));
    docs.components[0].props[0].docs = '';
    docs.components[0].docsTags = [{ name: 'whenToUse', text: '' }];
    await writeFile(join(tmp, 'docs.json'), serializeJson(docs));

    const result = await runBuildSurfaces({
      docsPath: join(tmp, 'docs.json'),
      packageJsonPath: new URL('../package.json', packageRoot),
      preamblePath: new URL('./fixtures/path-a-docs.json', import.meta.url),
      manifestPath: join(tmp, 'custom-elements.json'),
      packageLlmsPath: join(tmp, 'llms.txt'),
      rootLlmsPath: join(tmp, 'root-llms.txt'),
      packageRoot: tmp,
    });

    await rm(tmp, { recursive: true, force: true });
    expect(result.ok).toBe(false);
    expect(result.stderr).toContain('agent-surfaces: documentation incomplete (Art. I):');
    expect(result.stderr).toContain('ki-button.variant: property has no documentation');
    expect(result.stderr).toContain('ki-button: missing @whenNotToUse guidance tag');
    expect(result.stderr).toContain('ki-button.@whenToUse: documentation tag has empty text');
  });

  it('S6 full pipeline is byte-identical across checkout paths and real artifacts contain no machine noise', async () => {
    const docsA = normalizeDocs(await readFixture('path-a-docs.json'), {
      packageRoot: '/Users/alice/work/kimen/packages/elements',
    });
    const docsB = normalizeDocs(await readFixture('path-b-docs.json'), {
      packageRoot: '/home/ci/work/kimen/packages/elements',
    });
    const pkg = await readJson(pkgUrl);
    const outputsA = [
      serializeJson(docsA),
      serializeJson(buildManifest(docsA)),
      buildLlmsTxt(docsA, pkg, preamble),
      buildLlmsIndex(docsA, pkg, preamble),
      buildLlmsDocuments(docsA, preamble),
    ];
    const outputsB = [
      serializeJson(docsB),
      serializeJson(buildManifest(docsB)),
      buildLlmsTxt(docsB, pkg, preamble),
      buildLlmsIndex(docsB, pkg, preamble),
      buildLlmsDocuments(docsB, preamble),
    ];

    expect(outputsA).toEqual(outputsB);
    for (const artifact of [
      await readFile(docsUrl, 'utf8'),
      await readFile(new URL('./generated/custom-elements.json', packageRoot), 'utf8').catch(
        () => '',
      ),
      await readFile(new URL('./llms.txt', packageRoot), 'utf8'),
      await readFile(new URL('./llms/ki-button.md', packageRoot), 'utf8'),
      await readFile(new URL('../../llms.txt', packageRoot), 'utf8'),
      await readFile(new URL('../../llms-full.txt', packageRoot), 'utf8'),
    ]) {
      expect(artifact).not.toContain('"timestamp"');
      // Windows drive noise requires an ISOLATED drive letter (C:\...): a
      // trailing capital inside prose ("… and ARIA:\n" JSON-escapes to
      // `A:\n`) is legitimate documentation text, not a leaked path.
      expect(artifact).not.toMatch(/\/Users\/|\/home\/|(?<![A-Za-z])[A-Z]:\\/);
    }
  });

  it('S2 buildGenUiSection renders each GenUI package with guidance and entry points', () => {
    const section = buildGenUiSection(genUiFixture, genUiPackagesFixture);

    expect(section.startsWith('## GenUI layer')).toBe(true);
    expect(section).toContain('GenUI layer intro prose.');
    expect(section).toContain('### @kimen/catalog');
    expect(section).toContain('Neutral catalog fixture.');
    expect(section).toContain('When to use: Guard agent-emitted UI at the GenUI boundary.');
    expect(section).toContain(
      'When NOT to use: Hand-authored pages that never render agent output.',
    );
    expect(section).toContain(
      'Entry points:\n- `validateUiSpec(input, options?) => ValidationReport`: Accepts or rejects an agent-emitted UI spec.',
    );
    expect(section).toContain('- `catalogData`: The generated catalog document.');
    expect(section.endsWith('\n')).toBe(true);
    expect(section.endsWith('\n\n')).toBe(false);
  });

  it('S2 buildRootLlmsTxt appends the GenUI section after the elements summary', async () => {
    const docs = normalizeDocs(await readJson(docsUrl));
    const llmsTxt = buildLlmsTxt(docs, (await readJson(pkgUrl)) as PackageFixture, preamble);
    const section = buildGenUiSection(genUiFixture, genUiPackagesFixture);
    const root = buildRootLlmsTxt(llmsTxt, section);

    expect(root.startsWith(llmsTxt)).toBe(true);
    expect(root).toBe(`${llmsTxt}\n${section}`);
  });

  it('S4 validateGenUiSurfaces reports blank guidance, blank summaries and unexported entry points', () => {
    const invalid: GenUiSurfaces = {
      intro: ['GenUI layer intro prose.'],
      packages: [
        {
          directory: 'packages/catalog',
          whenToUse: 'Guard agent-emitted UI at the GenUI boundary.',
          whenNotToUse: ' ',
          entryPoints: [
            {
              name: 'validateUiSpec',
              signature: 'validateUiSpec(input, options?) => ValidationReport',
              summary: '',
            },
            { name: 'notAnExport', summary: 'The generated catalog document.' },
          ],
        },
      ],
    };

    expect(validateGenUiSurfaces(genUiFixture, genUiPackagesFixture)).toEqual([]);
    expect(validateGenUiSurfaces(invalid, genUiPackagesFixture)).toEqual(
      expect.arrayContaining([
        'packages/catalog: missing whenNotToUse guidance',
        'packages/catalog.validateUiSpec: entry point summary is empty',
        'packages/catalog.notAnExport: entry point is not exported from src/index.ts',
      ]),
    );
  });

  it('S2 shipped GenUI sources describe the catalog, the emitter, both adapters and the server from real exports', async () => {
    const { genUi, packages } = await readWorkspaceGenUi();

    expect(genUi.packages.map((entry) => entry.directory)).toEqual([
      'packages/catalog',
      'packages/emitter',
      'packages/adapter-a2ui',
      'packages/adapter-mcp-apps',
      'packages/mcp-server',
    ]);
    expect(validateGenUiSurfaces(genUi, packages)).toEqual([]);
    expect(genUi.packages.flatMap((entry) => entry.entryPoints.map(({ name }) => name))).toEqual(
      expect.arrayContaining([
        'validateUiSpec',
        'renderUiSpec',
        'createStreamingRenderer',
        'catalogPrompt',
        'formatCatalogMarkdown',
        'uiSpecJsonSchema',
        'uiSpecTool',
        'normalizeEmission',
        'repairPrompt',
        'createA2uiAdapter',
        'createKimenSurfaceResource',
        'declareToolSurface',
        'surfaceToolResult',
        'createSurfaceBridge',
        'createKimenServer',
      ]),
    );

    const section = buildGenUiSection(genUi, packages);
    expect(section).toContain('### @kimen/catalog');
    expect(section).toContain('### @kimen/emitter');
    expect(section).toContain('### @kimen/adapter-a2ui');
    expect(section).toContain('### @kimen/adapter-mcp-apps');
    expect(section).toContain('### @kimen/mcp-server');
  });

  it('S4 runBuildSurfaces rejects a GenUI entry point missing from its package entry module', async () => {
    const tmp = await mkdtemp(join(tmpdir(), 'kimen-genui-'));
    const docs = normalizeDocs(await readFixture('path-a-docs.json'));
    await writeFile(join(tmp, 'docs.json'), serializeJson(docs));
    await writeFile(
      join(tmp, 'genui.json'),
      serializeJson({
        intro: ['Fixture intro.'],
        packages: [
          {
            directory: 'packages/catalog',
            whenToUse: 'Fixture guidance.',
            whenNotToUse: 'Fixture guidance.',
            entryPoints: [{ name: 'notAnExport', summary: 'Missing symbol.' }],
          },
        ],
      }),
    );

    const result = await runBuildSurfaces({
      docsPath: join(tmp, 'docs.json'),
      packageJsonPath: new URL('../package.json', packageRoot),
      preamblePath: new URL('./fixtures/path-a-docs.json', import.meta.url),
      manifestPath: join(tmp, 'custom-elements.json'),
      packageLlmsPath: join(tmp, 'llms.txt'),
      rootLlmsPath: join(tmp, 'root-llms.txt'),
      packageRoot: tmp,
      genUiPath: join(tmp, 'genui.json'),
    });

    await rm(tmp, { recursive: true, force: true });
    expect(result.ok).toBe(false);
    expect(result.stderr).toContain(
      'packages/catalog.notAnExport: entry point is not exported from src/index.ts',
    );
  });

  it('S5 reusable core wires a surfaces-sync gate over every committed surface', async () => {
    const [gates, sync] = await Promise.all([
      readFile(new URL('../../../scripts/gates/gates-core.sh', import.meta.url), 'utf8'),
      readFile(new URL('../../../scripts/gates/check-generated-sync.mjs', import.meta.url), 'utf8'),
    ]);

    expect(gates).toContain(
      'run_core_gate surfaces-sync node scripts/gates/check-generated-sync.mjs surfaces',
    );
    for (const path of [
      'llms-full.txt',
      'llms.txt',
      'packages/elements/generated/custom-elements.json',
      'packages/elements/generated/docs.d.ts',
      'packages/elements/generated/docs.json',
      'packages/elements/generated/public-api',
      'packages/elements/llms.txt',
      'packages/elements/llms/theming.md',
    ]) {
      expect(sync).toContain(`'${path}'`);
    }
    // One document per component and per GenUI package, derived rather than
    // listed, and both documents directories closed against stray files.
    expect(sync).toContain('`packages/elements/llms/${tag}.md`');
    expect(sync).toContain('`${publicApiDirectory}/components/${tag}.json`');
    expect(sync).toContain("'packages/elements/llms',");
    expect(sync).toContain("'llms',");
  });
});
