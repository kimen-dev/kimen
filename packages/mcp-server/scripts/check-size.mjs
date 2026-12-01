import { readFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only size budgets are read by the development gate.
import { readBundleSizeBudgets } from '../../../scripts/lib/bundle-size-budget.mjs';

const pinned = readFileSync(new URL('../.node-version', import.meta.url), 'utf8').trim();
if (process.versions.node !== pinned) {
  console.error(`MCP size gate requires Node ${pinned} for compression. Found ${process.version}.`);
  process.exit(1);
}

const binary = readFileSync(new URL('../dist/kimen-mcp.mjs', import.meta.url));
const measured = {
  raw: binary.length,
  gzip: gzipSync(binary, { level: 9 }).length,
  brotli: brotliCompressSync(binary).length,
};
const limits = readBundleSizeBudgets().mcpServer;
for (const [metric, bytes] of Object.entries(measured)) {
  console.log(`MCP ${metric}: ${bytes} B / ${limits[metric]} B`);
  if (bytes > limits[metric]) process.exitCode = 1;
}
