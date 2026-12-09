import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const binary = 'dist/kimen-mcp.mjs';
export const mcpFixtureFields = {
  license: 'Apache-2.0',
  bin: { 'kimen-mcp': `./${binary}` },
  exports: { '.': { types: './dist/types/server.d.ts', import: `./${binary}` } },
  files: [binary, 'dist/animation', 'dist/types/server.d.ts', 'COMPAT.md', 'NOTICE'],
  peerDependencies: {
    '@kimen/catalog': 'workspace:*',
    '@modelcontextprotocol/server': '^2.4.0',
    'playwright-core': '1.65.2',
  },
  peerDependenciesMeta: {
    '@kimen/catalog': { optional: true },
    '@modelcontextprotocol/server': { optional: true },
    'playwright-core': { optional: true },
  },
  devDependencies: { '@kimen/catalog': 'workspace:*' },
};

export async function writeMcpFixtureFiles(directory, version, bundledPackages = []) {
  const animation = join(directory, 'dist/animation');
  await mkdir(animation, { recursive: true });
  await mkdir(join(directory, 'dist/types'), { recursive: true });
  await writeFile(join(directory, 'dist/types/server.d.ts'), 'export {};\n');
  await Promise.all(
    ['job.js', 'render.js', 'custom.js', 'custom-worker.js'].map((file) =>
      writeFile(join(animation, file), 'export {};\n'),
    ),
  );
  await writeFile(join(directory, 'COMPAT.md'), 'Compatibility fixture\n');
  await writeFile(join(directory, 'README.md'), 'MCP server fixture\n');
  await writeFile(
    join(directory, binary),
    `#!/usr/bin/env node
// Bundled npm packages: ${JSON.stringify(bundledPackages)}
import { createInterface } from 'node:readline';
let initialized = false;
for await (const line of createInterface({ input: process.stdin })) {
  const { id, method, params } = JSON.parse(line);
  if (method === 'notifications/initialized') {
    initialized = true;
    continue;
  }
  let result;
  if (method === 'initialize') {
    result = {
      protocolVersion: params.protocolVersion,
      serverInfo: { name: 'kimen', version: ${JSON.stringify(version)} },
    };
  } else if (method === 'tools/list' && initialized) {
    result = {
      tools: [
        'check_theme',
        'describe_scene',
        'kimen_describe_component',
        'kimen_get_block',
        'kimen_list_blocks',
        'kimen_list_components',
        'kimen_render_spec',
        'kimen_surface_action',
        'kimen_validate_spec',
        'list_scenes',
        'render_storyboard',
        'render_video',
        'validate_custom_scene',
        'validate_explainer',
        'validate_scene',
      ].map((name) => ({ name })),
    };
  }
  console.log(JSON.stringify({ jsonrpc: '2.0', id, result }));
}
`,
    { mode: 0o755 },
  );
}
