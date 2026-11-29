#!/usr/bin/env node
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const surfaces = [
  'README.md',
  'CHANGELOG.md',
  'DESIGN.md',
  'llms*.txt',
  'llms/**/*',
  'docs/**/*',
  'packages/*/README.md',
  'packages/*/dist/**/*',
  'packages/tokens/generated/**/*',
  'packages/elements/generated/**/*',
  'packages/elements/docs/**/*',
  'packages/elements/loader/**/*',
  'packages/elements/llms.txt',
  'packages/elements/llms/**/*',
  'packages/elements/src/components.d.ts',
  'packages/elements/src/components/*/{docs,usage}/**/*',
  'packages/{react,vue,angular}/src/**/*',
  'packages/{catalog,mcp-server,adapter-mcp-apps}/src/generated/**/*',
  'plugins/kimen/**/*',
  'site/docs/dist/**/*',
  'site/docs/src/content/**/*',
];
const textFile = /\.(?:[cm]?js|[cm]?ts|css|html|json|map|mdx?|txt|ya?ml)$/iu;
// Match design-file identifiers and explicit references to Figma internals.
// Ordinary mentions of Figma, tokens, layers and colors are valid public prose.
const provenance = [
  /\bmarsui\b/iu,
  /\bfigma\s+(?:(?:component|design)\s+)?masters?\b/iu,
  /\bfigma\s+(?:layer|variable|node)\s+\d{4,}:\d+\b/iu,
  /\b(?:list_wrap|text_wrap)\b/iu,
  /\b(?:text\/(?:low|med|high|base)[-_]em|surface\/special\/[\w-]+|elevation\/e[1-6])\b/iu,
  /\b(?:black|white)\/\d{1,2}\b/iu,
];

const hits = [];
for (const path of [...new Set(globSync(surfaces, { cwd: root }))].sort()) {
  if (!textFile.test(path)) {
    continue;
  }
  const lines = readFileSync(join(root, path), 'utf8').split('\n');
  for (const [index, line] of lines.entries()) {
    // Generated JSON, source maps and embedded documents escape whitespace.
    const content = line.replace(/\\+[nrt]/gu, ' ');
    const match = provenance.find((pattern) => pattern.test(content))?.exec(content);
    if (match) {
      hits.push(`${path}:${index + 1}: ${match[0]}`);
    }
  }
}

if (hits.length > 0) {
  for (const hit of hits.slice(0, 40)) {
    console.error(hit);
  }
  console.error(
    `FAIL design-provenance: ${hits.length} lines in public surfaces contain design-source names`,
  );
  process.exitCode = 1;
} else {
  console.log('PASS design-provenance: public surfaces use consumer terminology');
}
