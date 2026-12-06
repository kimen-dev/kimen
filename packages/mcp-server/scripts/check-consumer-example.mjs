// @spec:314-consumer-agent-discovery
import assert from 'node:assert/strict';
import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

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

async function usingMcp(entry, interactive, check) {
  const client = new Client(
    { name: 'packed-discovery-test', version: '1.0.0' },
    { versionNegotiation: { mode: 'pin', pin: '2026-07-28' } },
  );
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: interactive ? [entry, '--interactive'] : [entry],
  });
  try {
    await client.connect(transport, { timeout: 5000 });
    assert.equal(client.getProtocolEra(), 'modern');
    return await check(client);
  } finally {
    await client.close();
  }
}

/** Executes the guide from the consumer directory, with no workspace Kimen imports. */
export function verifyPackedAgentExample() {
  return buildPackedConsumerExample(async ({ consumer, tarballs }) => {
    await unpackWorkspacePackage('mcp-server', tarballs, consumer);
    const source = await readFile(guide, 'utf8');
    for (const name of ['agents.mjs', 'stdio.mjs']) {
      const marker = `\n\`\`\`js title="${name}"\n`;
      const snippet = source.split(marker)[1]?.split('\n```')[0];
      assert.ok(snippet, `Missing executable ${name} in the consumer guide`);
      await writeFile(join(consumer, name), snippet);
    }
    const modules = join(consumer, 'node_modules/@modelcontextprotocol');
    await mkdir(modules, { recursive: true });
    const installedSdk = new URL('../', import.meta.resolve('@modelcontextprotocol/server/stdio'));
    await symlink(fileURLToPath(installedSdk), join(modules, 'server'), 'dir');
    const { catalogMarkdown } = await import(pathToFileURL(join(consumer, 'agents.mjs')).href);
    const stdio = join(consumer, 'stdio.mjs');
    await usingMcp(stdio, false, async (client) => {
      const schema = await client.readResource({ uri: 'kimen://schema/ui-spec' });
      assert.match(schema.contents[0].text, /example-status/u, 'S1 standalone schema');
      assert.doesNotMatch(schema.contents[0].text, /"destination"/u, 'S4 denied URL prop');
      const guide = await client.readResource({ uri: 'kimen://guide/ui-spec' });
      assert.match(guide.contents[0].text, /example-status/u);
      assert.ok(!guide.contents[0].text.includes('`destination`'));
      const markdown = await catalogMarkdown(client);
      assert.match(
        markdown,
        /<example-status>[\s\S]+`label` \(string, required\)/u,
        'S5 catalog Markdown',
      );
      assert.ok(!markdown.includes('`destination`'));
      const validation = await client.callTool({
        name: 'kimen_validate_spec',
        arguments: { spec: specs[0] },
      });
      assert.equal(validation.structuredContent.ok, true);
      const { tools } = await client.listTools();
      assert.ok(!tools.some(({ name }) => name === 'kimen_render_spec'));
    });

    return usingMcp(stdio, true, async (client) => {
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
