// @spec:314-consumer-agent-discovery
import { createKimenSurfaceArtifact } from '@kimen/adapter-mcp-apps/surface-artifact';
import { catalogData, createCatalog, restrictCatalog, VALIDATION_MAX_BYTES } from '@kimen/catalog';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { expect, it } from 'vitest';

import type { KimenServerOptions } from '../src/api/server.js';
import { createKimenServer } from '../src/server.js';

const tag = 'example-status';
const base = restrictCatalog(catalogData, { 'ki-badge': catalogData.components['ki-badge'] });
const created = createCatalog(
  {
    components: {
      [tag]: {
        description: 'Shows delivery status.',
        events: { 'example-confirm': 'Confirms delivery.' },
        props: {
          destination: { description: 'Delivery information.', format: 'url', type: 'string' },
        },
        propGuidance: [
          {
            field: 'whenToUse',
            text: 'Show the status for one delivery.',
            props: [],
            closedSafe: true,
          },
        ],
        slots: { '': 'Status text.' },
        tag,
        whenNotToUse: 'Keep essential instructions visible.',
        whenToUse: 'Show the status for one delivery.',
      },
    },
  },
  { extend: base },
);
if (!created.ok) throw new Error(JSON.stringify(created.issues));
const { catalog } = created;
const artifact = createKimenSurfaceArtifact({
  catalog,
  closedTree: true,
  icons: [],
  script: '/* Prebuilt View. */',
  style: '',
});

async function usingServer(options: KimenServerOptions, check: (client: Client) => Promise<void>) {
  const [serverTransport, clientTransport] = InMemoryTransport.createLinkedPair();
  const server = createKimenServer(options);
  const client = new Client({ name: 'consumer-discovery-test', version: '1.0.0' });
  try {
    await server.connect(serverTransport);
    await client.connect(clientTransport);
    await check(client);
  } finally {
    await client.close();
    await server.close();
  }
}

const data = ({ structuredContent }: { structuredContent?: unknown }) =>
  structuredContent as Record<string, unknown> | undefined;

async function readText(client: Client, uri: string) {
  const {
    contents: [entry],
  } = await client.readResource({ uri });
  if (!entry || !('text' in entry)) throw new Error(`Missing resource text ${uri}`);
  return entry.text;
}

const spec = (component: string) => ({ root: { component, slots: { '': ['Ready'] } }, version: 1 });
const validate = (client: Client, input: unknown) =>
  client.callTool({
    arguments: { spec: input },
    name: 'kimen_validate_spec',
  });

it('S1: discovers and validates a consumer tag without an interactive View', async () => {
  await usingServer({ catalog }, async (client) => {
    const listed = await client.callTool({ name: 'kimen_list_components' });
    expect(data(listed)?.['components']).toEqual([
      expect.objectContaining({ tag }),
      expect.objectContaining({ tag: 'ki-badge' }),
    ]);
    const described = await client.callTool({
      arguments: { tag },
      name: 'kimen_describe_component',
    });
    expect(described.structuredContent).toMatchObject({
      tag,
      whenToUse: 'Show the status for one delivery.',
    });
    for (const uri of ['kimen://guide/ui-spec', 'kimen://schema/ui-spec', 'kimen://catalog']) {
      const resource = await readText(client, uri);
      expect(resource).toContain(tag);
      expect(resource).not.toContain('ki-slider');
    }
    expect(data(await validate(client, spec(tag)))?.['ok']).toBe(true);
    expect(data(await validate(client, spec('ki-slider')))?.['ok']).toBe(false);
    expect((await client.listTools()).tools.map(({ name }) => name)).not.toContain(
      'kimen_render_spec',
    );
    expect(
      (await client.listResources()).resources.some(({ uri }) => uri.startsWith('ui://')),
    ).toBe(false);
  });
});

it('S2: serves the exact artifact and emits both of its offered tags', async () => {
  await usingServer({ catalog, surface: artifact }, async (client) => {
    const render = (await client.listTools()).tools.find(
      ({ name }) => name === 'kimen_render_spec',
    );
    const uri = (render?._meta?.['ui'] as { resourceUri?: string } | undefined)?.resourceUri;
    if (!uri) throw new Error('Missing interactive resource');
    expect(uri).toContain(artifact.version);
    expect(await readText(client, uri)).toBe(artifact.document);
    for (const component of [tag, 'ki-badge']) {
      const input = spec(component);
      expect(data(await validate(client, input))?.['ok']).toBe(true);
      const result = await client.callTool({
        arguments: { spec: input },
        name: 'kimen_render_spec',
      });
      expect(data(result)?.['kimenSurface']).toMatchObject({ spec: input });
    }
  });
});

it('S3: refuses a View for a different contract at server setup', () => {
  expect(() => createKimenServer({ catalog: base, surface: artifact })).toThrow(/catalog/iu);
  expect(() => createKimenServer({ catalog, surface: { document: 'unbound' } })).toThrow();
});

it('S4: rejects URLs, undeclared actions and large inputs before returning a View result', async () => {
  await usingServer({ catalog, surface: artifact }, async (client) => {
    const input = spec(tag);
    const cases = [
      [
        { ...input, root: { ...input.root, props: { destination: 'https://docs.example' } } },
        'url-origin',
      ],
      [
        { ...input, root: { ...input.root, action: { 'example-confirm': 'missing' } } },
        'undeclared-action',
      ],
      [`${' '.repeat(VALIDATION_MAX_BYTES)}${JSON.stringify(input)}`, 'size-budget'],
    ] as const;
    for (const [invalid, rule] of cases) {
      const validation = await validate(client, invalid);
      expect(data(validation)?.['issues']).toContainEqual(expect.objectContaining({ code: rule }));
      const render = await client.callTool({
        arguments: { spec: invalid },
        name: 'kimen_render_spec',
      });
      expect(render.isError).toBe(true);
      expect(data(render)?.['kimenSurface']).toBeUndefined();
    }
  });
});

it.each([{}, { surface: artifact }])(
  'S4: omits denied URL props from schema, guide and description',
  async (surface) => {
    await usingServer({ catalog, ...surface }, async (client) => {
      const input = spec(tag);
      expect(await readText(client, 'kimen://schema/ui-spec')).not.toContain('"destination"');
      expect(await readText(client, 'kimen://guide/ui-spec')).not.toContain('`destination`');
      const description = await client.callTool({
        name: 'kimen_describe_component',
        arguments: { tag },
      });
      expect(data(description)?.['props']).not.toHaveProperty('destination');
      expect(data(await validate(client, input))?.['ok']).toBe(true);
      expect(
        data(
          await validate(client, {
            ...input,
            root: { ...input.root, props: { destination: 'https://docs.example' } },
          }),
        )?.['ok'],
      ).toBe(false);
    });
  },
);

it('S6: a native offer supplies its own verdict and has no MCP Apps render tool', async () => {
  const surface = {
    catalog,
    icons: [],
    validate: () => ({
      ok: false,
      diagnostics: [
        {
          rule: 'missing-native-theme-group',
          path: 'root.component',
          message: 'Load the required theme group.',
        },
      ],
    }),
  };
  await usingServer({ catalog, surface }, async (client) => {
    const result = await validate(client, spec(tag));
    expect(data(result)?.['issues']).toContainEqual(
      expect.objectContaining({ code: 'missing-native-theme-group' }),
    );
    expect((await client.listTools()).tools.some(({ name }) => name === 'kimen_render_spec')).toBe(
      false,
    );
  });
});

it('S4: omits a component that requires a URL the server would refuse', async () => {
  const requiredUrl = 'example-destination';
  const definition = createCatalog(
    {
      components: {
        [requiredUrl]: {
          tag: requiredUrl,
          description: 'Shows a destination.',
          whenToUse: 'Present a destination.',
          whenNotToUse: 'Keep text labels visible.',
          events: {},
          slots: {},
          props: {
            destination: {
              description: 'Required destination.',
              type: 'string',
              format: 'url',
              required: true,
            },
          },
        },
      },
    },
    { extend: catalog },
  );
  if (!definition.ok) throw new Error(JSON.stringify(definition.issues));
  await usingServer({ catalog: definition.catalog }, async (client) => {
    const listed = await client.callTool({ name: 'kimen_list_components' });
    expect(data(listed)?.['components']).not.toContainEqual(
      expect.objectContaining({ tag: requiredUrl }),
    );
    expect(await readText(client, 'kimen://schema/ui-spec')).not.toContain(requiredUrl);
  });
});
