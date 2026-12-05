#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  orderPublicApiDeclarations,
  readCanonicalJson,
  readPublicApiCandidate,
  readPublicApiDeclarationLedger,
  readPublishedTokenDeprecations,
} from '../gates/check-public-api.mjs';
import { canonicalJson } from '../lib/canonical-json.mjs';
import { createPublicApiDeclaration, evaluatePublicApiChange } from '../lib/public-api.mjs';
import {
  readPublicApiSnapshotAtRef,
  readPublishedApiRelease,
} from '../lib/published-elements-namespaces.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const directory = join(root, 'changes/api');
const candidatePath = join(root, 'packages/elements/generated/public-api');

function legacySnapshot(current, declaration, ref) {
  if (current.surfaceSha256 === declaration.candidateSha256) return current;
  const legacyRef = ref ?? 'ORIG_HEAD';
  try {
    return readPublicApiSnapshotAtRef(legacyRef, root);
  } catch (error) {
    throw new Error(
      `Cannot read the legacy candidate at ${legacyRef}; pass the old branch tip as the final argument`,
      {
        cause: error,
      },
    );
  }
}

async function declare([mode, name, releaseOrRef, reason, ...extra]) {
  if (mode === 'create') {
    if (!name || !/^[a-z0-9][a-z0-9-]*$/u.test(name) || !releaseOrRef || !reason || extra.length) {
      throw new Error('Usage: pnpm api:declare <slug> <patch|minor|major> "<reason>"');
    }
  } else if (mode === 'migrate') {
    if (!name || reason !== undefined) {
      throw new Error('Usage: pnpm api:migrate changes/api/<legacy>.json [<old-branch-tip>]');
    }
  } else {
    throw new Error('Expected create or migrate');
  }

  const path = mode === 'create' ? join(directory, `${name}.json`) : resolve(root, name);
  if (dirname(path) !== directory || !path.endsWith('.json')) {
    throw new Error('Declare a JSON file directly in changes/api');
  }
  const { baseline, publishedDeclarations, previousPublications } = readPublishedApiRelease(root);
  const candidate = await readPublicApiCandidate(candidatePath);
  const options = {
    baseline,
    candidate,
    previousPublications,
    release: releaseOrRef,
    reason,
  };
  let ledger = [];
  if (mode === 'migrate') {
    const declaration = await readCanonicalJson('legacy declaration', path);
    const bootstrapPath = join(directory, 'baselines/0.0.0.json');
    const bootstrap = await readCanonicalJson('legacy baseline', bootstrapPath);
    options.legacy = {
      baseline: declaration.baselineSha256 === bootstrap.surfaceSha256 ? bootstrap : undefined,
      declaration,
      candidate: legacySnapshot(candidate, declaration, releaseOrRef),
    };
  } else {
    ledger = await readPublicApiDeclarationLedger(directory, {
      baseline,
      publishedDeclarations,
    });
    options.declarations = ledger.map(({ record }) => record);
  }
  const declaration = createPublicApiDeclaration(options);
  if (mode === 'create') {
    const time = Math.max(Date.now(), (ledger.at(-1)?.time ?? 0) + 1);
    declaration.declaredAt = new Date(time).toISOString();
    const declarations = orderPublicApiDeclarations([
      ...ledger,
      { name: basename(path), record: declaration, time },
    ]).map(({ record }) => record);
    const result = evaluatePublicApiChange({
      baseline,
      candidate,
      declarations,
      previousPublications,
      publishedTokens: await readPublishedTokenDeprecations(directory),
    });
    if (result.decision === 'blocked') throw new Error(result.reasons.join('\n'));
  }
  await writeFile(path, canonicalJson(declaration), { flag: mode === 'create' ? 'wx' : 'w' });
  process.stdout.write(`Wrote ${path} (${declaration.release})\n`);
}

declare(process.argv.slice(2)).catch((error) => {
  process.stderr.write(`declare-public-api: ${error.message}\n`);
  process.exitCode = 1;
});
