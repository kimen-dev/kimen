// @spec:018-project-integrity-hardening#S10
// @spec:067-merge-friendly-checks#S1
// @spec:067-merge-friendly-checks#S2
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkPublicApi, readPublicApiDeclarations } from '../gates/check-public-api.mjs';

import {
  canonicalJson,
  canonicalJsonSha256,
  writeCanonicalJsonFile,
} from '../lib/canonical-json.mjs';
import {
  classifyPublicApiChange,
  createPublicApiDeclaration,
  createPublicApiSnapshot,
  evaluatePublicApiChange,
} from '../lib/public-api.mjs';
import { splitPublicApiSnapshot } from '../lib/public-api-storage.mjs';
import {
  readPublishedApiRelease,
  readPublishedElementsNamespaces,
} from '../lib/published-elements-namespaces.mjs';

const gatePath = fileURLToPath(new URL('../gates/check-public-api.mjs', import.meta.url));
const packageJsonPath = fileURLToPath(new URL('../../package.json', import.meta.url));
const coreGatesPath = fileURLToPath(new URL('../gates/gates-core.sh', import.meta.url));
const bootstrapBaselinePath = fileURLToPath(
  new URL('../../changes/api/baselines/0.0.0.json', import.meta.url),
);
const elementsPackage = '@kimen/elements';
const tokensPackage = '@kimen/tokens';
const bootstrapSurfaceSha256 = 'b5cf9427802783f74a2b3467a3f02bb3207a7064be984e086fa2dcbccbfb71c7';

const publicExport = (target) => ({
  target,
  deprecatedSince: null,
  replacement: null,
});

function aSurface(version = '1.2.0') {
  return {
    packages: {
      [elementsPackage]: {
        version,
        exports: {
          '.': publicExport('./dist/index.js'),
          './ki-button': publicExport('./dist/components/ki-button.js'),
        },
        rootSymbols: {
          KiButton: {
            target: './dist/components/ki-button.js',
            deprecatedSince: '1.1.0',
            replacement: `${elementsPackage}/ki-button`,
          },
        },
        components: {
          'ki-button': {
            description: 'An action button.',
            properties: {
              variant: {
                type: "'neutral' | 'danger'",
                default: 'neutral',
                required: false,
                description: 'Visual intent.',
                deprecatedSince: null,
                replacement: null,
              },
            },
            attributes: {},
            events: {},
            methods: {},
            slots: {},
            parts: {},
            cssProperties: {},
          },
        },
      },
    },
    browserBaseline: ['chromium', 'firefox', 'webkit'],
  };
}

async function createFixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'kimen-public-api-gate-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  return root;
}

function runGate(root, ...args) {
  return spawnSync(process.execPath, [gatePath, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: {
      HOME: process.env.HOME,
      LC_ALL: 'C',
      PATH: process.env.PATH,
    },
  });
}

function output(result) {
  return `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
}

test('[S10] explicit canonical fixture paths evaluate a digest-valid candidate', async (t) => {
  const root = await createFixture(t);
  const baselinePath = join(root, 'baseline.json');
  const candidatePath = join(root, 'candidate.json');
  const snapshot = createPublicApiSnapshot(aSurface());
  await Promise.all([
    writeCanonicalJsonFile(baselinePath, snapshot),
    writeCanonicalJsonFile(candidatePath, snapshot),
  ]);

  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    candidatePath,
    '--declaration',
    'none',
  );

  assert.equal(result.status, 0, output(result));
  assert.match(result.stdout, /PASS public-api: release=patch decision=passed/u);
});

test('[S10] an undeclared breaking fixture exits non-zero with the blocking reason', async (t) => {
  const root = await createFixture(t);
  const baselinePath = join(root, 'baseline.json');
  const candidatePath = join(root, 'candidate.json');
  const candidateSurface = aSurface('2.0.0');
  delete candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant;
  await Promise.all([
    writeCanonicalJsonFile(baselinePath, createPublicApiSnapshot(aSurface())),
    writeCanonicalJsonFile(candidatePath, createPublicApiSnapshot(candidateSurface)),
  ]);

  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    candidatePath,
    '--declaration',
    'none',
  );

  assert.notEqual(result.status, 0, output(result));
  assert.match(output(result), /BLOCKED public-api: release=major/u);
  assert.match(output(result), /requires a digest-bound MAJOR declaration/u);
});

test('[S10] a stale declaration digest fails closed', async (t) => {
  const root = await createFixture(t);
  const baselinePath = join(root, 'baseline.json');
  const candidatePath = join(root, 'candidate.json');
  const declarationPath = join(root, 'declaration.json');
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(aSurface());
  await Promise.all([
    writeCanonicalJsonFile(baselinePath, baseline),
    writeCanonicalJsonFile(candidatePath, candidate),
    writeCanonicalJsonFile(declarationPath, {
      schemaVersion: 1,
      packages: [elementsPackage],
      baselineVersion: '1.2.0',
      baselineSha256: baseline.surfaceSha256,
      candidateSha256: 'a'.repeat(64),
      release: 'patch',
      reason: 'Exercise stale candidate binding.',
    }),
  ]);

  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    candidatePath,
    '--declaration',
    declarationPath,
  );

  assert.notEqual(result.status, 0, output(result));
  assert.match(output(result), /candidate digest is stale/u);
});

test('[S10] first release requires explicit none plus an exact declaration', async (t) => {
  const root = await createFixture(t);
  const candidatePath = join(root, 'candidate.json');
  const declarationPath = join(root, 'declaration.json');
  const candidate = createPublicApiSnapshot(aSurface('0.1.0'));
  await Promise.all([
    writeCanonicalJsonFile(candidatePath, candidate),
    writeCanonicalJsonFile(declarationPath, {
      schemaVersion: 1,
      firstRelease: true,
      packages: [elementsPackage],
      baselineVersion: null,
      baselineSha256: null,
      candidateSha256: candidate.surfaceSha256,
      release: 'minor',
      reason: 'Declare the first package surface.',
    }),
  ]);

  const result = runGate(
    root,
    '--baseline',
    'none',
    '--candidate',
    candidatePath,
    '--declaration',
    declarationPath,
  );

  assert.equal(result.status, 0, output(result));
  assert.match(result.stdout, /PASS public-api: release=minor decision=passed/u);
});

test('[S10] the gate has no implicit repository candidate or declaration', async (t) => {
  const root = await createFixture(t);

  const result = runGate(root);

  assert.notEqual(result.status, 0, output(result));
  assert.match(output(result), /explicit --baseline, --candidate, and --declaration/u);
});

test('[S10] published comparison retires the shipped jump even if its rationale changes', async (t) => {
  const root = await createFixture(t);
  const declarations = join(root, 'declarations');
  const candidatePath = join(root, 'candidate.json');
  const declarationPath = join(declarations, 'button.json');
  const original = createPublicApiSnapshot(aSurface('1.2.0'));
  const next = aSurface('1.3.0');
  next.packages[elementsPackage].components['ki-button'].description = 'Run an action.';
  const published = createPublicApiSnapshot(next);
  const declaration = createPublicApiDeclaration({
    baseline: original,
    candidate: published,
    release: 'patch',
    reason: 'Explain what activating the button does.',
  });
  await Promise.all([
    writeCanonicalJsonFile(candidatePath, published),
    writeCanonicalJsonFile(declarationPath, declaration),
  ]);
  const run = () =>
    checkPublicApi({
      arguments_: [
        '--baseline',
        'published',
        '--candidate',
        candidatePath,
        '--declarations',
        declarations,
      ],
      readPublication: () => ({ baseline: published, previousPublications: [original] }),
    });
  assert.equal((await run()).decision, 'passed');
  await writeCanonicalJsonFile(candidatePath, original);
  assert.equal((await run()).decision, 'blocked');
  await writeCanonicalJsonFile(declarationPath, {
    ...declaration,
    reason: 'Update the rationale for the historical declaration.',
  });
  assert.equal((await run()).decision, 'blocked');
});

test('[S10] publishing Button leaves a Textarea declaration from the same baseline active', async (t) => {
  const root = await createFixture(t);
  const declarations = join(root, 'declarations');
  const candidatePath = join(root, 'candidate.json');
  const snapshot = (version, button, textarea) => {
    const surface = aSurface(version);
    const { components } = surface.packages[elementsPackage];
    components['ki-textarea'] = { ...components['ki-button'], description: textarea };
    components['ki-button'].description = button;
    return createPublicApiSnapshot(surface);
  };
  const original = snapshot('1.2.0', 'Button', 'Textarea');
  const buttonRelease = snapshot('1.3.0', 'Action button', 'Textarea');
  const textareaChange = snapshot('1.2.0', 'Button', 'Multiline field');
  const both = snapshot('1.4.0', 'Action button', 'Multiline field');
  const buttonDeclaration = createPublicApiDeclaration({
    baseline: original,
    candidate: buttonRelease,
    release: 'patch',
    reason: 'Explain what activating the button does.',
  });
  const textareaDeclaration = createPublicApiDeclaration({
    baseline: original,
    candidate: textareaChange,
    release: 'patch',
    reason: 'Describe the multiline field.',
  });
  await Promise.all([
    writeCanonicalJsonFile(candidatePath, both),
    writeCanonicalJsonFile(join(declarations, 'button.json'), buttonDeclaration),
    writeCanonicalJsonFile(join(declarations, 'textarea.json'), textareaDeclaration),
  ]);
  const run = (baseline, previousPublications = [], publishedDeclarations = []) =>
    checkPublicApi({
      arguments_: [
        '--baseline',
        'published',
        '--candidate',
        candidatePath,
        '--declarations',
        declarations,
      ],
      readPublication: () => ({ baseline, previousPublications, publishedDeclarations }),
    });

  assert.equal((await run(original)).decision, 'passed');
  const taggedDeclarations = [buttonDeclaration, textareaDeclaration];
  assert.equal((await run(buttonRelease, [original], taggedDeclarations)).decision, 'passed');
  assert.deepEqual((await run(both, [buttonRelease, original], taggedDeclarations)).changes, []);
  const combinedDeclaration = createPublicApiDeclaration({
    baseline: original,
    candidate: both,
    release: 'patch',
    reason: 'Describe both controls.',
  });
  assert.equal(
    evaluatePublicApiChange({
      baseline: buttonRelease,
      candidate: both,
      declarations: [combinedDeclaration],
      previousPublications: [original],
    }).decision,
    'passed',
  );

  const intervening = snapshot('1.3.0', 'Action button', 'Notes field');
  const afterIntervening = await run(intervening, [original], taggedDeclarations);
  assert.equal(afterIntervening.decision, 'blocked');
  assert.match(afterIntervening.reasons.join('\n'), /Stale declaration for.*ki-textarea/u);

  const reversal = snapshot('1.5.0', 'Action button', 'Textarea');
  await writeCanonicalJsonFile(candidatePath, reversal);
  assert.equal(
    (await run(both, [buttonRelease, original], taggedDeclarations)).decision,
    'blocked',
  );

  const reversalDeclaration = createPublicApiDeclaration({
    baseline: both,
    candidate: reversal,
    release: 'patch',
    reason: 'Restore the original Textarea description.',
  });
  await writeCanonicalJsonFile(
    join(declarations, 'zz-textarea-reversal.json'),
    reversalDeclaration,
  );
  await writeCanonicalJsonFile(candidatePath, both);
  const replay = await run(reversal, [both, buttonRelease, original], taggedDeclarations);
  assert.equal(replay.decision, 'blocked');
  assert.match(replay.reasons.join('\n'), /Stale declaration for.*ki-textarea/u);
});

test('[S10 S1 S2] publishing Button preserves unrelated interface member declarations', () => {
  const names = ['KiButton', 'KiTextarea', 'KiFileCard'];
  const snapshot = (version, changed = []) => {
    const surface = aSurface(version);
    const elements = surface.packages[elementsPackage];
    const interfaces = names.map(
      (name) =>
        `interface ${name} { value: string;${changed.includes(name) ? ' optional?: number;' : ''} }`,
    );
    const symbols = {
      Components: {
        kinds: ['namespace'],
        signature: `declare namespace Components { ${interfaces.join(' ')} }`,
      },
      JSX: {
        kinds: ['namespace'],
        signature: `declare namespace LocalJSX { ${interfaces.join(' ')} }`,
      },
      ...(changed.length > 0 && {
        HTMLElementTagNameMap: {
          kinds: ['type'],
          signature: `interface HTMLElementTagNameMap { existing: HTMLElement; ${changed
            .map((name) => `${name}?: HTMLElement;`)
            .join(' ')} }`,
        },
      }),
    };
    elements.modules = Object.fromEntries(
      ['./components', './loader'].map((path) => [
        path,
        { target: './dist/index.js', declaration: './dist/types/components.d.ts', symbols },
      ]),
    );
    return createPublicApiSnapshot(surface);
  };
  const original = snapshot('0.9.0');
  const buttonRelease = snapshot('0.9.1', [names[0]]);
  const candidate = snapshot('0.9.2', names);
  const declarations = names.map((name) =>
    createPublicApiDeclaration({
      baseline: original,
      candidate: snapshot('0.9.0', [name]),
      release: 'minor',
      reason: `Add an optional declaration for ${name}.`,
    }),
  );
  const evaluation = {
    baseline: buttonRelease,
    candidate,
    declarations,
    previousPublications: [original],
  };
  const result = evaluatePublicApiChange(evaluation);
  assert.equal(result.decision, 'passed', result.reasons.join('\n'));
  const paths = result.changes.map(({ path }) => path);
  assert.equal(paths.length, 12);
  assert.ok(paths.every((path) => !path.includes('KiButton')));
  const missingFileCard = evaluatePublicApiChange({
    ...evaluation,
    declarations: declarations.slice(0, 2),
  });
  assert.equal(missingFileCard.decision, 'blocked');
  assert.equal(missingFileCard.reasons.length, 6);
  assert.ok(missingFileCard.reasons.every((reason) => reason.includes('KiFileCard')));

  // Pre-split records sealed the complete module export, including the
  // Button members that have already shipped in the new baseline.
  const before = original.surface.packages[elementsPackage].modules;
  const preSplit = (schemaVersion, sealedCandidate) => {
    const after = sealedCandidate.surface.packages[elementsPackage].modules;
    const deltas = {};
    for (const [module, { symbols }] of Object.entries(after)) {
      for (const [symbol, signature] of Object.entries(symbols)) {
        const previous = before[module].symbols[symbol];
        const beforeValue = previous ? [previous] : [];
        const afterValue = [signature];
        const pointer = `/packages/@kimen~1elements/modules/${module.replaceAll('/', '~1')}/symbols/${symbol}`;
        deltas[pointer] =
          schemaVersion === 2
            ? canonicalJsonSha256({
                before: beforeValue,
                after: afterValue,
                container: false,
                kind: previous ? 'signature' : 'added',
                packageName: elementsPackage,
                release: 'minor',
              })
            : { before: canonicalJsonSha256(beforeValue), after: canonicalJsonSha256(afterValue) };
      }
    }
    return {
      ...declarations[0],
      schemaVersion,
      deltas,
    };
  };
  for (const schemaVersion of [2, 3]) {
    const presplit = preSplit(schemaVersion, candidate);
    const revised = JSON.parse(JSON.stringify(candidate.surface));
    for (const { symbols } of Object.values(revised.packages[elementsPackage].modules)) {
      symbols.Components.signature = symbols.Components.signature.replaceAll(
        'interface KiFileCard { value: string; optional?: number; }',
        'interface KiFileCard { value: string; optional?: string; }',
      );
    }
    for (const [published, current, expected] of [
      [original, candidate, 'passed'],
      [buttonRelease, candidate, 'passed'],
      [buttonRelease, createPublicApiSnapshot(revised), 'blocked'],
    ]) {
      const evaluated = evaluatePublicApiChange({
        ...evaluation,
        baseline: published,
        candidate: current,
        declarations: [presplit],
      });
      assert.equal(
        evaluated.decision,
        expected,
        `schema ${schemaVersion}: ${evaluated.reasons.join('\n')}`,
      );
    }

    const textareaOnly = snapshot('0.9.0', ['KiTextarea']);
    const textareaDeclaration = preSplit(schemaVersion, textareaOnly);
    assert.equal(
      evaluatePublicApiChange({
        baseline: original,
        candidate: textareaOnly,
        declarations: [textareaDeclaration],
      }).decision,
      'passed',
    );
    const migration = {
      ...evaluation,
      candidate: snapshot('0.9.2', ['KiButton', 'KiTextarea']),
      declarations: [],
      legacy: { candidate: textareaOnly, declaration: textareaDeclaration },
    };
    const migrated = createPublicApiDeclaration(migration);
    const evaluated = evaluatePublicApiChange({ ...migration, declarations: [migrated] });
    assert.equal(evaluated.decision, 'passed', evaluated.reasons.join('\n'));
    assert.equal(Object.keys(migrated.deltas).length, 6);
    assert.ok(Object.keys(migrated.deltas).every((pointer) => pointer.includes('KiTextarea')));
    assert.throws(
      () =>
        createPublicApiDeclaration({
          ...migration,
          legacy: { ...migration.legacy, candidate: migration.candidate },
        }),
      /Legacy declaration does not match the sealed candidate/u,
    );
    const changed = JSON.parse(JSON.stringify(migration.candidate.surface));
    for (const { symbols } of Object.values(changed.packages[elementsPackage].modules)) {
      symbols.Components.signature = symbols.Components.signature.replaceAll(
        'interface KiTextarea { value: string; optional?: number; }',
        'interface KiTextarea { value: string; optional?: string; }',
      );
    }
    const tampered = createPublicApiSnapshot(changed);
    assert.throws(
      () => createPublicApiDeclaration({ ...migration, candidate: tampered }),
      /Legacy declaration does not match the uncovered delta/u,
    );
    assert.equal(
      evaluatePublicApiChange({ ...migration, candidate: tampered, declarations: [migrated] })
        .decision,
      'blocked',
    );
  }
});

test('[S10 S1 S2] api:migrate converts separate Textarea and File Card seals after Button publishes', async (t) => {
  const root = await createFixture(t);
  const generated = join(root, 'packages/elements/generated/public-api');
  const directory = join(root, 'changes/api');
  const repoScripts = fileURLToPath(new URL('../', import.meta.url));
  const cli = join(root, 'scripts/dev/declare-public-api.mjs');
  const names = ['KiButton', 'KiTextarea', 'KiFileCard'];
  const snapshot = (version, changed = []) => {
    const surface = aSurface(version);
    const interfaces = names.map(
      (name) =>
        `interface ${name} { value: string;${changed.includes(name) ? ' optional?: number;' : ''} }`,
    );
    surface.packages[elementsPackage].modules = {
      './components': {
        target: './dist/index.js',
        declaration: './dist/types/components.d.ts',
        symbols: {
          Components: {
            kinds: ['namespace'],
            signature: `declare namespace Components { ${interfaces.join(' ')} }`,
          },
        },
      },
    };
    return createPublicApiSnapshot(surface);
  };
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, output(result));
    return result.stdout.trim();
  };
  const writeSnapshot = async (value) => {
    for (const [path, bytes] of splitPublicApiSnapshot(value)) {
      await writeFile(join(generated, path), bytes);
    }
  };
  const commitSnapshot = async (value) => {
    await writeSnapshot(value);
    git('add', 'packages');
    git('commit', '-qm', 'Write the public snapshot');
    return git('rev-parse', 'HEAD');
  };
  const member = (value) => [
    value.surface.packages[elementsPackage].modules['./components'].symbols.Components,
  ];
  const original = snapshot('0.9.0');
  const button = snapshot('0.9.1', ['KiButton']);
  const textarea = snapshot('0.9.0', ['KiTextarea']);
  const fileCard = snapshot('0.9.0', ['KiFileCard']);
  const pointer = '/packages/@kimen~1elements/modules/.~1components/symbols/Components';
  const seal = (schemaVersion, binding) => ({
    baselineSha256: original.surfaceSha256,
    baselineVersions: { [elementsPackage]: '0.9.0' },
    ...(schemaVersion === 3 && { declaredAt: '2026-01-02T00:00:00.000Z' }),
    deltas: { [pointer]: binding },
    packages: [elementsPackage],
    reason: 'Add an optional component property.',
    release: 'minor',
    schemaVersion,
  });

  await Promise.all([
    mkdir(join(generated, 'components'), { recursive: true }),
    mkdir(join(root, 'scripts/dev'), { recursive: true }),
    writeCanonicalJsonFile(
      join(directory, 'baselines/0.0.0.json'),
      createPublicApiSnapshot(aSurface('0.0.0')),
    ),
  ]);
  await Promise.all([
    copyFile(join(repoScripts, 'dev/declare-public-api.mjs'), cli),
    symlink(join(repoScripts, 'lib'), join(root, 'scripts/lib'), 'dir'),
    symlink(join(repoScripts, 'gates'), join(root, 'scripts/gates'), 'dir'),
  ]);
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'API gate fixture');
  git('config', 'user.email', 'api-gate@example.invalid');
  git('tag', 'v0.9.0', await commitSnapshot(original));
  const textareaRef = await commitSnapshot(textarea);
  const fileCardRef = await commitSnapshot(fileCard);
  git('tag', 'v0.9.1', await commitSnapshot(button));
  await writeSnapshot(snapshot('0.9.2', names));
  const baselinePath = join(root, 'published.json');
  const textareaPath = join(directory, 'textarea.json');
  const fileCardPath = join(directory, 'file-card.json');
  await Promise.all([
    writeCanonicalJsonFile(baselinePath, button),
    writeCanonicalJsonFile(
      textareaPath,
      seal(
        2,
        canonicalJsonSha256({
          before: member(original),
          after: member(textarea),
          container: false,
          kind: 'signature',
          packageName: elementsPackage,
          release: 'minor',
        }),
      ),
    ),
    writeCanonicalJsonFile(
      fileCardPath,
      seal(3, {
        before: canonicalJsonSha256(member(original)),
        after: canonicalJsonSha256(member(fileCard)),
      }),
    ),
  ]);

  for (const [path, ref, name] of [
    [textareaPath, textareaRef, 'KiTextarea'],
    [fileCardPath, fileCardRef, 'KiFileCard'],
  ]) {
    const result = spawnSync(
      process.execPath,
      [cli, 'migrate', `changes/api/${basename(path)}`, ref],
      { cwd: root, encoding: 'utf8' },
    );
    assert.equal(result.status, 0, output(result));
    const migrated = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(migrated.schemaVersion, 3);
    assert.equal(
      migrated.declaredAt,
      name === 'KiFileCard' ? '2026-01-02T00:00:00.000Z' : undefined,
    );
    assert.equal(migrated.baselineSha256, button.surfaceSha256);
    assert.ok(Object.keys(migrated.deltas).every((key) => key.includes(name)));
  }
  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    generated,
    '--declarations',
    directory,
  );
  assert.equal(result.status, 0, output(result));
  assert.match(output(result), /PASS public-api: release=minor decision=passed/u);
});

test('[S10] candidate tags leave the API declaration pending until confirmed publication', () => {
  const directory = 'packages/elements/generated/public-api/';
  const markerScript = 'scripts/release/record-publication.mjs';
  const original = createPublicApiSnapshot(aSurface('1.2.0'));
  const next = aSurface('1.3.0');
  next.packages[elementsPackage].components['ki-button'].description = 'Run an action.';
  const candidate = createPublicApiSnapshot(next);
  const declaration = createPublicApiDeclaration({
    baseline: original,
    candidate,
    release: 'patch',
    reason: 'Explain what activating the button does.',
  });
  const snapshotFiles = (snapshot) =>
    new Map(
      [...splitPublicApiSnapshot(snapshot)].map(([path, bytes]) => [directory + path, bytes]),
    );
  const originalFiles = snapshotFiles(original);
  const candidateFiles = snapshotFiles(candidate);
  candidateFiles.set(markerScript, '/* publication marker support */');
  candidateFiles.set('changes/api/button.json', canonicalJson(declaration));
  const refs = new Map([
    ['refs/tags/v1.3.0', candidateFiles],
    ['refs/tags/v1.2.0', originalFiles],
  ]);
  const tags = () => [...refs.keys()];
  function execute(command, args, { input } = {}) {
    assert.equal(command, 'git');
    if (args[0] === 'for-each-ref') {
      if (args.includes('refs/remotes/origin/main')) return 'refs/remotes/origin/main\n';
      const prefix = args.at(-1).slice(0, -1);
      return tags()
        .filter((tag) => tag.startsWith(prefix))
        .sort()
        .reverse()
        .join('\n');
    }
    if (args[0] === 'ls-tree') {
      if (!args.includes('-z')) {
        return refs.get(args[1]).has(args.at(-1)) ? markerScript : '';
      }
      return [...refs.get(args[4]).keys()].join('\0');
    }
    assert.deepEqual(args, ['cat-file', '--batch']);
    return Buffer.concat(
      input
        .trimEnd()
        .split('\n')
        .flatMap((key) => {
          const [tag, path] = key.split(':');
          const bytes = Buffer.from(refs.get(tag).get(path));
          return [Buffer.from(`0 blob ${bytes.length}\n`), bytes, Buffer.from('\n')];
        }),
    );
  }
  const publication = () => readPublishedApiRelease('.', execute);
  const evaluate = (declarations = []) =>
    evaluatePublicApiChange({ ...publication(), candidate, declarations });
  // The candidate has been tagged, including its declaration, but npm has
  // failed. This also covers the first release using publication markers.
  assert.equal(evaluate().decision, 'blocked');
  assert.equal(evaluate([declaration]).decision, 'passed');
  refs.set('refs/tags/published/v1.2.0', originalFiles);
  assert.equal(evaluate().decision, 'blocked');
  const beforePublication = publication();
  refs.set('refs/tags/published/v1.3.0', candidateFiles);
  assert.deepEqual([...beforePublication.previousPublications], []);
  assert.equal(evaluate([declaration]).decision, 'passed');
  assert.deepEqual(evaluate([declaration]).changes, []);
});

const publishedComponentsCases = [
  ['required addition', '"nextLabel": string;', 'major', 'minor'],
  ['type change', '"anchor": number;', 'major', 'minor'],
  ['removal', '', 'major', 'minor'],
  ['optional addition', '"nextLabel"?: string;', 'minor', 'patch'],
];

for (const [name, member, release, undersized] of publishedComponentsCases) {
  test(`[S10] classifies a published ./components ${name} as ${release}`, async (t) => {
    const root = await createFixture(t);
    const baselinePath = join(root, 'baseline.json');
    const candidatePath = join(root, 'candidate.json');
    const declarationsPath = join(root, 'declarations');
    const declarationPath = join(declarationsPath, 'components.json');
    const surface = aSurface('1.2.0');
    const elements = surface.packages[elementsPackage];
    const target = './dist/index.js';
    const releasedNamespaces = readPublishedElementsNamespaces();
    elements.exports['./loader'] = publicExport(target);
    elements.modules = {
      './loader': {
        target,
        declaration: './dist/types/loader.d.ts',
        symbols: releasedNamespaces['./loader'],
      },
    };
    const published = releasedNamespaces['./components'];
    const start = 'interface KiMenuAttributes {\n';
    const anchor = '        "anchor": string;\n';
    const before = start + anchor;
    const after = member.startsWith('"nextLabel"')
      ? before + `        ${member}\n`
      : start + (member ? `        ${member}\n` : '');
    assert.ok(published.JSX.signature.includes(before));
    elements.exports['./components'] = publicExport(target);
    elements.modules['./components'] = {
      target,
      declaration: './dist/types/components.d.ts',
      symbols: published,
    };
    const baseline = createPublicApiSnapshot(surface);
    elements.modules['./components'].symbols = {
      ...published,
      JSX: {
        ...published.JSX,
        signature: published.JSX.signature.replaceAll(before, after),
      },
    };
    const candidate = createPublicApiSnapshot(surface);
    const declaration = createPublicApiDeclaration({
      baseline,
      candidate,
      release,
      reason: 'Edit a generated namespace.',
    });
    await Promise.all([
      writeCanonicalJsonFile(baselinePath, baseline),
      writeCanonicalJsonFile(candidatePath, candidate),
      writeCanonicalJsonFile(declarationPath, { ...declaration, release: undersized }),
    ]);

    const args = [
      '--baseline',
      baselinePath,
      '--candidate',
      candidatePath,
      '--declarations',
      declarationsPath,
    ];
    const rejected = runGate(root, ...args);
    assert.equal(rejected.status, 1, output(rejected));
    assert.match(
      output(rejected),
      new RegExp(`Declared ${undersized} is lower than actual ${release}`, 'u'),
    );
    await writeCanonicalJsonFile(declarationPath, declaration);
    const accepted = runGate(root, ...args);
    assert.equal(accepted.status, 0, output(accepted));
    assert.match(
      accepted.stdout,
      new RegExp(`PASS public-api: release=${release} decision=passed`, 'u'),
    );
  });
}

test('[S10] rejects dropping the entire published ./components export', async (t) => {
  const root = await createFixture(t);
  const baselinePath = join(root, 'baseline.json');
  const candidatePath = join(root, 'candidate.json');
  const declarationsPath = join(root, 'declarations');
  const surface = aSurface('1.2.0');
  const elements = surface.packages[elementsPackage];
  const target = './dist/index.js';
  elements.exports['./loader'] = publicExport(target);
  elements.modules = {
    './loader': {
      target,
      declaration: './dist/types/loader.d.ts',
      symbols: readPublishedElementsNamespaces()['./loader'],
    },
  };
  const candidate = createPublicApiSnapshot(surface);
  elements.exports['./components'] = publicExport(target);
  elements.modules['./components'] = {
    target,
    declaration: './dist/types/components.d.ts',
    symbols: readPublishedElementsNamespaces()['./components'],
  };
  const baseline = createPublicApiSnapshot(surface);
  await Promise.all([
    writeCanonicalJsonFile(baselinePath, baseline),
    writeCanonicalJsonFile(candidatePath, candidate),
    mkdir(declarationsPath),
  ]);
  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    candidatePath,
    '--declarations',
    declarationsPath,
  );
  assert.equal(result.status, 1, output(result));
  assert.match(output(result), /BLOCKED public-api: release=major/u);
  assert.match(output(result), /Undeclared public API delta: .*modules\/\.~1components/u);
});

test('[S1] the gate combines declarations for independently changed public values', async (t) => {
  const root = await createFixture(t);
  const baselinePath = join(root, 'baseline.json');
  const candidatePath = join(root, 'candidate.json');
  const declarationsPath = join(root, 'declarations');
  const baseline = createPublicApiSnapshot(aSurface());
  const documentation = aSurface();
  documentation.packages[elementsPackage].components['ki-button'].description = 'Run an action.';
  const addition = aSurface();
  addition.browserBaseline.push('servo');
  const combined = JSON.parse(JSON.stringify(documentation));
  combined.browserBaseline = addition.browserBaseline;
  await Promise.all([
    writeCanonicalJsonFile(baselinePath, baseline),
    writeCanonicalJsonFile(candidatePath, createPublicApiSnapshot(combined)),
    writeCanonicalJsonFile(
      join(declarationsPath, 'browser.json'),
      createPublicApiDeclaration({
        baseline,
        candidate: createPublicApiSnapshot(addition),
        release: 'minor',
        reason: 'Support Servo.',
      }),
    ),
    writeCanonicalJsonFile(
      join(declarationsPath, 'docs.json'),
      createPublicApiDeclaration({
        baseline,
        candidate: createPublicApiSnapshot(documentation),
        release: 'patch',
        reason: 'Clarify the purpose of the action button.',
      }),
    ),
  ]);

  const args = [
    '--baseline',
    baselinePath,
    '--candidate',
    candidatePath,
    '--declarations',
    declarationsPath,
  ];
  const accepted = runGate(root, ...args);
  assert.equal(accepted.status, 0, output(accepted));
  assert.match(accepted.stdout, /PASS public-api: release=minor decision=passed/u);

  await rm(join(declarationsPath, 'docs.json'));
  const rejected = runGate(root, ...args);
  assert.equal(rejected.status, 1, output(rejected));
  assert.match(output(rejected), /undeclared.*ki-button\/description/iu);
});

test('[S2] an unrelated MAJOR cannot cover a public delta declared as PATCH', () => {
  const baseline = createPublicApiSnapshot(aSurface());
  const property = aSurface();
  property.packages[elementsPackage].components['ki-button'].properties.variant.default = 'danger';
  const browser = aSurface();
  browser.browserBaseline.push('servo');
  const combined = JSON.parse(JSON.stringify(property));
  combined.browserBaseline = browser.browserBaseline;
  const candidate = createPublicApiSnapshot(combined);
  const major = createPublicApiDeclaration({
    baseline,
    candidate: createPublicApiSnapshot(property),
    release: 'major',
    reason: 'Change the default action intent.',
  });
  const patch = createPublicApiDeclaration({
    baseline,
    candidate: createPublicApiSnapshot(browser),
    release: 'patch',
    reason: 'Add Servo with an insufficient release class.',
  });

  const result = evaluatePublicApiChange({ baseline, candidate, declarations: [major, patch] });
  assert.equal(result.decision, 'blocked');
  assert.match(
    result.reasons.join('\n'),
    /Declared patch is lower than actual minor at \/browserBaseline\/servo/u,
  );
});

test('[S2] changing the declared value requires a new declaration at that path', () => {
  const baseline = createPublicApiSnapshot(aSurface());
  const surface = aSurface();
  const component = surface.packages[elementsPackage].components['ki-button'];
  component.description = 'An action with one published description.';
  const old = createPublicApiDeclaration({
    baseline,
    candidate: createPublicApiSnapshot(surface),
    release: 'patch',
    reason: 'Clarify the description.',
  });
  component.description = 'An action with a later published description.';
  const candidate = createPublicApiSnapshot(surface);
  const rejected = evaluatePublicApiChange({ baseline, candidate, declarations: [old] });
  assert.equal(rejected.decision, 'blocked');
  assert.match(rejected.reasons.join('\n'), /Stale declaration.*ki-button\/description/u);

  const updated = createPublicApiDeclaration({
    baseline,
    candidate,
    declarations: [old],
    release: 'patch',
    reason: 'Document the revised action description.',
  });
  assert.equal(
    evaluatePublicApiChange({ baseline, candidate, declarations: [old, updated] }).decision,
    'passed',
  );
});

const memberSnapshot = (version, description) => {
  const surface = aSurface(version);
  surface.packages[elementsPackage].components['ki-button'].description = description;
  return createPublicApiSnapshot(surface);
};
const originalMember = memberSnapshot('1.2.0', 'Button');
const firstEdit = memberSnapshot('1.2.0', 'Action button');
const revisedEdit = memberSnapshot('1.2.0', 'Run an action');
const publishedPredecessor = memberSnapshot('1.3.0', 'Action button');
const publishedEdit = memberSnapshot('1.3.0', 'Run an action');
const restoredMember = memberSnapshot('1.4.0', 'Button');
const declareMember = (candidate) =>
  createPublicApiDeclaration({
    baseline: originalMember,
    candidate,
    release: 'patch',
    reason: 'Describe the action button.',
  });
const firstMemberDeclaration = { ...declareMember(firstEdit), release: 'major' };
const revisedMemberDeclaration = declareMember(revisedEdit);
const descriptionPointer = '/packages/@kimen~1elements/components/ki-button/description';
const chainedMemberDeclaration = {
  ...revisedMemberDeclaration,
  deltas: {
    [descriptionPointer]: {
      ...revisedMemberDeclaration.deltas[descriptionPointer],
      before: firstMemberDeclaration.deltas[descriptionPointer].after,
    },
  },
};
const supersededDeclarations = [firstMemberDeclaration, revisedMemberDeclaration];
const chainedDeclarations = [firstMemberDeclaration, chainedMemberDeclaration];
const fingerprintDeclarations = ['Action button', 'Run an action'].map((after) => ({
  ...firstMemberDeclaration,
  schemaVersion: 2,
  deltas: {
    '/packages/@kimen~1elements/components/ki-button/description': canonicalJsonSha256({
      before: ['Button'],
      after: [after],
      container: false,
      kind: 'documentation',
      packageName: elementsPackage,
      release: 'patch',
    }),
  },
}));

test('[S10 S2] a superseded Button default cannot return after another publication', () => {
  const snapshot = (version, variant) => {
    const surface = aSurface(version);
    surface.packages[elementsPackage].components['ki-button'].properties.variant.default = variant;
    return createPublicApiSnapshot(surface);
  };
  const original = snapshot('1.2.0', 'neutral');
  const success = snapshot('1.3.0', 'success');
  const danger = snapshot('1.4.0', 'danger');
  const info = snapshot('1.5.0', 'info');
  const declare = (baseline, candidate, declarations) =>
    createPublicApiDeclaration({
      baseline,
      candidate,
      declarations,
      release: 'major',
      reason: 'Change the default button variant.',
    });
  const oldJump = (before, candidate) => {
    const record = declare(original, candidate, []);
    const pointer = '/packages/@kimen~1elements/components/ki-button/properties/variant/default';
    record.deltas[pointer].before = canonicalJsonSha256([before]);
    return record;
  };
  const first = oldJump('neutral', danger);
  const second = oldJump('danger', info);
  const third = oldJump('info', success);
  const restored = declare(success, danger, []);
  const run = (declarations) =>
    evaluatePublicApiChange({
      baseline: danger,
      candidate: info,
      declarations,
      previousPublications: [success, original],
    });

  assert.equal(run([first, second, third, restored]).decision, 'blocked');
  const fresh = declare(danger, info, []);
  assert.equal(run([first, second, third, restored, fresh]).decision, 'passed');
  assert.equal(run([first, second, third, fresh, restored]).decision, 'blocked');
});

test('[S10 S2] a newer unresolved interface declaration supersedes an older member binding', async (t) => {
  const root = await createFixture(t);
  const directory = join(root, 'declarations');
  const snapshot = (type) => {
    const surface = aSurface();
    surface.packages[elementsPackage].modules = {
      './components': {
        target: './dist/index.js',
        declaration: './dist/types/components.d.ts',
        symbols: {
          Components: {
            kinds: ['namespace'],
            signature: `declare namespace Components { interface KiTextarea { value: ${type}; } }`,
          },
        },
      },
    };
    return createPublicApiSnapshot(surface);
  };
  const baseline = snapshot('string');
  const candidate = snapshot('number');
  const revised = snapshot('boolean');
  const member = (snapshot) => [
    snapshot.surface.packages[elementsPackage].modules['./components'].symbols.Components,
  ];
  const older = createPublicApiDeclaration({
    baseline,
    candidate,
    release: 'major',
    reason: 'Change the Textarea to a number.',
  });
  const pointer = '/packages/@kimen~1elements/modules/.~1components/symbols/Components';
  const before = member(baseline);
  const after = member(revised);
  for (const [schemaVersion, binding] of [
    [
      2,
      canonicalJsonSha256({
        before,
        after,
        container: false,
        kind: 'signature',
        packageName: elementsPackage,
        release: 'major',
      }),
    ],
    [3, { before: canonicalJsonSha256(before), after: canonicalJsonSha256(after) }],
  ]) {
    const newer = { ...older, schemaVersion, deltas: { [pointer]: binding } };
    const result = evaluatePublicApiChange({ baseline, candidate, declarations: [older, newer] });
    assert.equal(result.decision, 'blocked', `schema ${schemaVersion}`);
    assert.match(result.reasons.join('\n'), /Stale declaration for.*KiTextarea.*value/u);
    assert.equal(
      evaluatePublicApiChange({ baseline, candidate, declarations: [newer, older] }).decision,
      'passed',
    );
    assert.equal(
      evaluatePublicApiChange({ baseline, candidate: revised, declarations: [older, newer] })
        .decision,
      'passed',
    );

    await Promise.all([
      writeCanonicalJsonFile(join(directory, 'z-member.json'), {
        ...older,
        declaredAt: '2026-01-01T12:00:00.000Z',
      }),
      writeCanonicalJsonFile(join(directory, 'a-aggregate.json'), {
        ...newer,
        declaredAt: '2026-01-01T12:00:01.000Z',
      }),
    ]);
    const declarations = await readPublicApiDeclarations(directory);
    assert.equal(
      evaluatePublicApiChange({ baseline, candidate, declarations }).decision,
      'blocked',
    );
  }
});

test('[S10 S2] api:declare and the gate agree before either revision is committed', async (t) => {
  const root = await createFixture(t);
  const generated = join(root, 'packages/elements/generated/public-api');
  const directory = join(root, 'changes/api');
  const cli = join(root, 'scripts/dev/declare-public-api.mjs');
  const repoScripts = fileURLToPath(new URL('../', import.meta.url));
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, output(result));
    return result.stdout.trim();
  };
  const writeSnapshot = async (value) => {
    for (const [path, bytes] of splitPublicApiSnapshot(value)) {
      await writeFile(join(generated, path), bytes);
    }
  };

  await Promise.all([
    mkdir(join(generated, 'components'), { recursive: true }),
    mkdir(join(root, 'scripts/dev'), { recursive: true }),
    mkdir(directory, { recursive: true }),
  ]);
  await Promise.all([
    copyFile(join(repoScripts, 'dev/declare-public-api.mjs'), cli),
    symlink(join(repoScripts, 'lib'), join(root, 'scripts/lib'), 'dir'),
    symlink(join(repoScripts, 'gates'), join(root, 'scripts/gates'), 'dir'),
  ]);

  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'API gate fixture');
  git('config', 'user.email', 'api-gate@example.invalid');
  await writeSnapshot(originalMember);
  git('add', 'packages');
  git('commit', '-qm', 'Write the public snapshot');
  git('tag', 'v1.2.0');

  for (const [slug, candidate] of [
    ['a-first', firstEdit],
    ['z-revision', revisedEdit],
  ]) {
    await writeSnapshot(candidate);
    const result = spawnSync(
      process.execPath,
      [cli, 'create', slug, 'patch', 'Update the action description.'],
      { cwd: root, encoding: 'utf8' },
    );
    assert.equal(result.status, 0, output(result));
    if (slug === 'a-first') {
      const firstPath = join(directory, 'a-first.json');
      const first = JSON.parse(await readFile(firstPath, 'utf8'));
      assert.equal(first.declaredAt, new Date(first.declaredAt).toISOString());
      // The next declaration stays monotonic even if the clock has moved back.
      await writeCanonicalJsonFile(firstPath, { ...first, declaredAt: '2100-01-01T00:00:00.000Z' });
    }
  }

  assert.equal(
    git('status', '--short', '-uall', '--', 'changes/api'),
    '?? changes/api/a-first.json\n?? changes/api/z-revision.json',
  );
  const baselinePath = join(root, 'baseline.json');
  await writeCanonicalJsonFile(baselinePath, originalMember);
  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    generated,
    '--declarations',
    directory,
  );
  assert.equal(result.status, 0, output(result));
  const [first, revised] = await Promise.all(
    ['a-first', 'z-revision'].map(async (name) =>
      JSON.parse(await readFile(join(directory, `${name}.json`), 'utf8')),
    ),
  );
  assert.equal(first.declaredAt, new Date(first.declaredAt).toISOString());
  assert.equal(revised.declaredAt, new Date(revised.declaredAt).toISOString());
  assert.ok(revised.declaredAt > first.declaredAt);
});

test('[S10 S2] legacy order uses the addition date despite a later edit and file names', async (t) => {
  const root = await createFixture(t);
  const directory = join(root, 'declarations');
  const baselinePath = join(root, 'baseline.json');
  const candidatePath = join(root, 'candidate.json');
  const git = (date, ...args) => {
    const result = spawnSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, GIT_COMMITTER_DATE: date },
    });
    assert.equal(result.status, 0, output(result));
  };
  git('2025-01-01T00:00:00Z', 'init', '-q');
  git('2025-01-01T00:00:00Z', 'config', 'user.name', 'API gate fixture');
  git('2025-01-01T00:00:00Z', 'config', 'user.email', 'api-gate@example.invalid');
  await Promise.all([
    writeCanonicalJsonFile(baselinePath, originalMember),
    writeCanonicalJsonFile(candidatePath, firstEdit),
    writeCanonicalJsonFile(join(directory, 'z-original.json'), firstMemberDeclaration),
  ]);
  git('2025-01-01T00:00:00Z', 'add', 'declarations');
  git('2025-01-01T00:00:00Z', 'commit', '-qm', 'Declare the original value');
  await writeCanonicalJsonFile(join(directory, 'a-revised.json'), revisedMemberDeclaration);
  git('2025-01-01T00:00:00Z', 'add', 'declarations');
  git('2025-01-02T00:00:00Z', 'commit', '-qm', 'Declare the revised value');
  await writeCanonicalJsonFile(join(directory, 'z-original.json'), {
    ...firstMemberDeclaration,
    reason: 'Edit the rationale while retaining its original signature.',
  });
  git('2025-01-03T00:00:00Z', 'add', 'declarations');
  git('2025-01-03T00:00:00Z', 'commit', '-qm', 'Clarify the original rationale');

  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    candidatePath,
    '--declarations',
    directory,
  );
  assert.equal(result.status, 1, output(result));
  assert.match(output(result), /Stale declaration for.*ki-button\/description/u);

  const firstPath = join(directory, 'z-original.json');
  const first = { ...firstMemberDeclaration, declaredAt: '2025-01-02T00:00:00.000Z' };
  await writeCanonicalJsonFile(firstPath, first);
  const tie = await readPublicApiDeclarations(directory);
  assert.equal(
    evaluatePublicApiChange({ baseline: originalMember, candidate: firstEdit, declarations: tie })
      .decision,
    'passed',
  );

  await writeCanonicalJsonFile(firstPath, { ...first, declaredAt: '2025-01-01T00:00:00.000Z' });
  const earlier = await readPublicApiDeclarations(directory);
  assert.equal(
    evaluatePublicApiChange({
      baseline: originalMember,
      candidate: firstEdit,
      declarations: earlier,
    }).decision,
    'blocked',
  );
});

const memberDeclarationCases = [
  ['superseded', originalMember, revisedEdit, supersededDeclarations, [], 'passed'],
  [
    'a chain cannot bridge the published signature',
    originalMember,
    revisedEdit,
    chainedDeclarations,
    [],
    'blocked',
  ],
  [
    'a chain starts at its newly published predecessor',
    publishedPredecessor,
    revisedEdit,
    chainedDeclarations,
    [originalMember],
    'passed',
  ],
  [
    'a published predecessor was reverted and cannot anchor the chain',
    restoredMember,
    revisedEdit,
    chainedDeclarations,
    [publishedPredecessor, originalMember],
    'blocked',
  ],
  [
    'chained without its predecessor',
    originalMember,
    revisedEdit,
    [chainedMemberDeclaration],
    [],
    'blocked',
  ],
  ['stale', originalMember, revisedEdit, [firstMemberDeclaration], [], 'blocked'],
  ['published', publishedEdit, publishedEdit, supersededDeclarations, [originalMember], 'passed'],
  [
    'published chain',
    publishedEdit,
    publishedEdit,
    chainedDeclarations,
    [originalMember],
    'passed',
  ],
  [
    'published with superseded fingerprint declarations',
    publishedEdit,
    publishedEdit,
    fingerprintDeclarations,
    [originalMember],
    'passed',
  ],
  [
    'published with a replayed predecessor',
    publishedEdit,
    firstEdit,
    supersededDeclarations,
    [originalMember],
    'blocked',
  ],
  [
    'published and subsequently restored to the original signature',
    restoredMember,
    firstEdit,
    supersededDeclarations,
    [publishedEdit, originalMember],
    'blocked',
  ],
];

for (const [
  name,
  baseline,
  candidate,
  declarations,
  previousPublications,
  decision,
] of memberDeclarationCases) {
  test(`[S10 S2] resolves a member declaration by signature when ${name}`, () => {
    const result = evaluatePublicApiChange({
      baseline,
      candidate,
      declarations,
      previousPublications,
    });
    assert.equal(result.decision, decision, result.reasons.join('\n'));
    assert.equal(result.release, 'patch');
  });
}

for (const originalVersion of ['1.2.0', '0.0.0']) {
  test(`[S1] cumulative migration from ${originalVersion} upgrades only exact uncovered deltas`, () => {
    const baseline = createPublicApiSnapshot(aSurface());
    const original = createPublicApiSnapshot(aSurface(originalVersion));
    const browser = aSurface();
    browser.browserBaseline.push('servo');
    const first = createPublicApiDeclaration({
      baseline,
      candidate: createPublicApiSnapshot(browser),
      release: 'minor',
      reason: 'Support Servo.',
    });
    const surface = JSON.parse(JSON.stringify(browser));
    surface.packages[elementsPackage].components['ki-button'].description = 'An action trigger.';
    const candidate = createPublicApiSnapshot(surface);
    const legacy = {
      baseline: original,
      candidate,
      declaration: {
        baselineSha256: original.surfaceSha256,
        baselineVersion: originalVersion,
        candidateSha256: candidate.surfaceSha256,
        packages: [elementsPackage],
        reason: 'Support Servo and clarify the action button.',
        release: 'minor',
        schemaVersion: 1,
      },
    };

    const migrated = createPublicApiDeclaration({
      baseline,
      candidate,
      declarations: [first],
      legacy,
    });
    assert.deepEqual(Object.keys(migrated.deltas), [
      '/packages/@kimen~1elements/components/ki-button/description',
    ]);
    assert.equal(migrated.baselineSha256, baseline.surfaceSha256);
    assert.equal(migrated.reason, legacy.declaration.reason);
    assert.equal(
      evaluatePublicApiChange({
        baseline,
        candidate,
        declarations: [first, migrated],
      }).decision,
      'passed',
    );

    surface.browserBaseline.push('edge');
    const additional = createPublicApiSnapshot(surface);
    const partial = createPublicApiDeclaration({
      baseline,
      candidate: additional,
      declarations: [first],
      legacy,
    });
    assert.deepEqual(partial.deltas, migrated.deltas);
    const rejected = evaluatePublicApiChange({
      baseline,
      candidate: additional,
      declarations: [first, partial],
    });
    assert.deepEqual(rejected.reasons, ['Undeclared public API delta: /browserBaseline/edge']);

    surface.packages[elementsPackage].components['ki-button'].description =
      'An unrelated description.';
    assert.throws(
      () =>
        createPublicApiDeclaration({
          baseline,
          candidate: createPublicApiSnapshot(surface),
          declarations: [first],
          legacy,
        }),
      /Legacy declaration does not match the uncovered delta at .*ki-button\/description/u,
    );
  });
}

test('[S10] non-canonical snapshot bytes are rejected', async (t) => {
  const root = await createFixture(t);
  const baselinePath = join(root, 'baseline.json');
  const candidatePath = join(root, 'candidate.json');
  const snapshot = createPublicApiSnapshot(aSurface());
  await writeCanonicalJsonFile(baselinePath, snapshot);
  await writeFile(candidatePath, JSON.stringify(snapshot), 'utf8');
  assert.notEqual(JSON.stringify(snapshot), canonicalJson(snapshot));

  const result = runGate(
    root,
    '--baseline',
    baselinePath,
    '--candidate',
    candidatePath,
    '--declaration',
    'none',
  );

  assert.notEqual(result.status, 0, output(result));
  assert.match(output(result), /candidate.*canonical JSON/u);
});

test('[S10] the immutable 0.0.0 bootstrap baseline is canonical and digest-valid', async () => {
  const bytes = await readFile(bootstrapBaselinePath, 'utf8');
  const baseline = JSON.parse(bytes);

  assert.equal(bytes, canonicalJson(baseline));
  assert.equal(baseline.surfaceSha256, bootstrapSurfaceSha256);
  assert.equal(baseline.surface.packages[elementsPackage].version, '0.0.0');
  assert.equal(baseline.surface.packages[tokensPackage].version, '0.0.0');
  assert.equal(Object.keys(baseline.surface.packages[elementsPackage].components).length, 20);
  assert.equal(Object.keys(baseline.surface.packages[elementsPackage].rootSymbols).length, 32);
  assert.equal(Object.keys(baseline.surface.packages[elementsPackage].modules).length, 22);
  assert.equal(Object.keys(baseline.surface.packages[tokensPackage].tokens).length, 939);
  assert.equal(
    Object.keys(baseline.surface.packages[tokensPackage].stylesheets['./css'].contexts.light)
      .length,
    939,
  );
  assert.equal(classifyPublicApiChange({ baseline, candidate: baseline }).release, 'patch');
});

test('[S10] the 0.0.0 root metadata overlay cannot authorize a removal', async () => {
  const baseline = JSON.parse(await readFile(bootstrapBaselinePath, 'utf8'));
  const candidate = JSON.parse(JSON.stringify(baseline));
  delete candidate.surface.packages[elementsPackage].rootSymbols.KiButton;
  candidate.surfaceSha256 = canonicalJsonSha256(candidate.surface);
  const declaration = {
    schemaVersion: 1,
    packages: [elementsPackage],
    baselineVersion: '0.0.0',
    baselineSha256: baseline.surfaceSha256,
    candidateSha256: candidate.surfaceSha256,
    release: 'major',
    reason: 'Prove the bootstrap overlay remains removal-ineligible.',
  };

  const result = evaluatePublicApiChange({ baseline, candidate, declaration });

  assert.equal(result.decision, 'blocked');
  assert.match(result.reasons.join('\n'), /at least one prior minor/u);
});

test('[S10] public API stays in fast quality while packed consumers stay release-scoped', async () => {
  const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'));
  const coreGates = await readFile(coreGatesPath, 'utf8');

  assert.match(packageJson.scripts['check:api'], /--declarations changes\/api(?:\s|$)/u);
  assert.doesNotMatch(packageJson.scripts['check:api'], /--declaration\s/u);
  assert.equal(
    packageJson.scripts['test:consumer-contract'],
    'bash scripts/gates/cache-env.sh -- pnpm run test:consumer-contract:isolated',
  );
  assert.equal(
    packageJson.scripts['test:consumer-contract:isolated'],
    'node --test scripts/tests/consumer-contract.test.mjs && node scripts/tests/consumer-contract-real-smoke.mjs',
  );
  assert.equal(
    packageJson.scripts['check:packed-manifest'],
    'node scripts/gates/check-packed-manifest.mjs',
  );
  assert.doesNotMatch(coreGates, /run_core_gate packed-manifest/u);
  assert.doesNotMatch(coreGates, /run_core_gate pack-consumer/u);
  assert.match(coreGates, /run_core_gate public-api pnpm run check:api/u);
});
