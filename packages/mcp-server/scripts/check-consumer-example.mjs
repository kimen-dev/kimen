// @spec:314-consumer-agent-discovery
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';

import {
  buildPackedConsumerExample,
  unpackWorkspacePackage,
} from '../../adapter-mcp-apps/scripts/check-consumer-example.mjs';

const guide = new URL(
  '../../../site/docs/src/content/docs/guides/your-components.mdx',
  import.meta.url,
);
const consumerTag = 'example-status';
const builtinTag = 'ki-badge';
const specs = [
  { version: 1, root: { component: consumerTag, props: { label: 'Ready to ship' } } },
  { version: 1, root: { component: builtinTag, slots: { '': ['Verified'] } } },
];

async function usingMcp(server, check) {
  const [serverTransport, clientTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'packed-discovery-test', version: '1.0.0' });
  try {
    await server.connect(serverTransport);
    await client.connect(clientTransport);
    return await check(client);
  } finally {
    await client.close();
    await server.close();
  }
}

/** Executes the guide from the consumer directory, with no workspace Kimen imports. */
export function verifyPackedAgentExample() {
  return buildPackedConsumerExample(async ({ consumer, tarballs }) => {
    await unpackWorkspacePackage('mcp-server', tarballs, consumer);
    const source = await readFile(guide, 'utf8');
    const snippet = source.split('\n```js title="agents.mjs"\n')[1]?.split('\n```')[0];
    assert.ok(snippet, 'Missing the executable agent guide');
    const entry = join(consumer, 'agents.mjs');
    await writeFile(entry, snippet);
    const { createAgentServer, catalogMarkdown } = await import(pathToFileURL(entry).href);
    assert.match(
      catalogMarkdown,
      /<example-status>[\s\S]+The current order status\./u,
      'S5 catalog Markdown',
    );

    return usingMcp(createAgentServer(true), async (client) => {
      const listing = await client.callTool({ name: 'kimen_list_components' });
      assert.deepEqual(
        listing.structuredContent.components.map(({ tag }) => tag),
        [consumerTag, builtinTag],
        'S1 available tags',
      );
      const description = await client.callTool({
        name: 'kimen_describe_component',
        arguments: { tag: consumerTag },
      });
      assert.equal(description.structuredContent.props.label.required, true);
      const tools = await client.listTools();
      const uri = tools.tools.find(({ name }) => name === 'kimen_render_spec')?._meta?.ui
        ?.resourceUri;
      assert.ok(uri, 'S2 interactive resource');
      const { contents } = await client.readResource({ uri });
      assert.equal(contents[0].text, await readFile(join(consumer, 'order-status.html'), 'utf8'));
      const results = [];
      for (const spec of specs) {
        const validation = await client.callTool({
          name: 'kimen_validate_spec',
          arguments: { spec },
        });
        assert.equal(validation.structuredContent.ok, true);
        const result = await client.callTool({ name: 'kimen_render_spec', arguments: { spec } });
        assert.deepEqual(result.structuredContent.kimenSurface.spec, spec);
        results.push(result);
      }
      return { document: contents[0].text, results };
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await verifyPackedAgentExample();
  console.log('Packed agent discovery guide: PASS');
}
