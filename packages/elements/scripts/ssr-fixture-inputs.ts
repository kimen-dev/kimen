import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));

export function badgeInputHash(): string {
  const sources = globSync(
    [
      'packages/elements/{src,scripts,vendor}/**/*',
      'packages/elements/{stencil*,tsconfig*}.{ts,json}',
    ],
    { cwd: workspace, withFileTypes: true },
  ).filter((entry) => entry.isFile());
  const inputs = [
    ...sources.map((entry) =>
      relative(workspace, resolve(workspace, entry.parentPath, entry.name)),
    ),
    'package.json',
    'pnpm-lock.yaml',
    'tsconfig.base.json',
    'packages/elements/package.json',
    'packages/tokens/dist/css/core.css',
    'packages/tokens/dist/css/ki-badge.css',
  ];
  const hash = createHash('sha256');
  for (const file of inputs.sort()) {
    const bytes = readFileSync(resolve(workspace, file));
    hash.update(`${file}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest('hex');
}

export function readBadgeArtifact(serialized: string, inputHash: string) {
  const artifact = JSON.parse(serialized) as {
    html?: unknown;
    script?: unknown;
    inputHash?: unknown;
  } | null;
  if (typeof artifact?.html !== 'string' || typeof artifact.script !== 'string') {
    throw new Error('Invalid SSR badge fixture. Run ssr-probe.mjs --prepare-browser again.');
  }
  if (artifact.inputHash !== inputHash) {
    throw new Error('Stale SSR badge fixture. Run ssr-probe.mjs --prepare-browser again.');
  }
  return { html: artifact.html, script: artifact.script };
}
