import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const { readBundleSizeBudgets } = await import(
  new URL('../../../scripts/lib/bundle-size-budget.mjs', import.meta.url).href
);

if (process.argv.includes('--pinned')) {
  const pinned = (await readFile(new URL('../.node-version', import.meta.url), 'utf8')).trim();
  if (process.versions.node !== pinned) {
    process.stderr.write(
      `MCP size gate requires Node ${pinned} for compression. Found ${process.version}.\n`,
    );
    process.exit(1);
  }
}

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const animationRoot = join(dist, 'animation');
const { mcpServer } = readBundleSizeBudgets();
const { animationExport } = JSON.parse(
  await readFile(new URL('../size-budgets.json', import.meta.url), 'utf8'),
);

function sizes(bytes) {
  return {
    raw: bytes.length,
    gzip: gzipSync(bytes, { level: 9 }).length,
    brotli: brotliCompressSync(bytes).length,
  };
}

const startup = sizes(await readFile(join(dist, 'kimen-mcp.mjs')));
const animation = { raw: 0, gzip: 0, brotli: 0 };
for (const file of await readdir(animationRoot, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const measured = sizes(await readFile(join(file.parentPath, file.name)));
  for (const key of Object.keys(animation)) animation[key] += measured[key];
}

for (const [label, measured, budget] of [
  ['kimen-mcp startup', startup, mcpServer],
  ['lazy Animation export', animation, animationExport],
]) {
  for (const [metric, bytes] of Object.entries(measured)) {
    const limit = budget[metric];
    const over = bytes > limit;
    process.stdout.write(`${over ? 'FAIL' : 'PASS'} ${label} ${metric} ${bytes} B / ${limit} B\n`);
    if (over) process.exitCode = 1;
  }
}
