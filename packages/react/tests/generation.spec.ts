// @spec:034-framework-wrappers
// Generation coverage and drift (S8, S9, S10) for the three wrapper
// packages, asserted from the committed sources: every published custom
// element appears in every wrapper (S8); the wrappers sync-gate group
// fails closed on drift with the artifact named (S9, unit-tested through
// the gate's injectable git seam exactly like the catalog-sync precedent);
// and the committed generated sources carry no absolute paths or
// timestamps, the determinism regeneration relies on — the sync gate
// regenerates and byte-diffs on every PR (S10).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- repo-root gate module, not a package import
import * as syncGateModule from '../../../scripts/gates/check-generated-sync.mjs';

// The gate ships as untyped .mjs; this is its exact surface (unit-typed
// here so the test stays honest under strict lint).
type GitExecution = (
  root: string,
  args: readonly string[],
  options?: { allowFailure?: boolean },
) => { status: number; stdout: string; stderr: string };
const { generatedGroups, validateGeneratedSync } = syncGateModule as unknown as {
  generatedGroups: Readonly<
    Record<'wrappers', { required: readonly string[]; scopes: readonly string[] }>
  >;
  validateGeneratedSync: (input: { root: string; group: string; executeGit: GitExecution }) => {
    group: string;
    files: number;
  };
};

const repoRoot = join(__dirname, '../../..');

function publishedTags(): string[] {
  const manifest = JSON.parse(
    readFileSync(join(repoRoot, 'packages/elements/generated/custom-elements.json'), 'utf8'),
  ) as { modules?: { declarations?: { customElement?: boolean; tagName?: string }[] }[] };
  const tags: string[] = [];
  for (const module of manifest.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      if (declaration.customElement === true && typeof declaration.tagName === 'string') {
        tags.push(declaration.tagName);
      }
    }
  }
  return tags.sort();
}

describe('wrapper generation', () => {
  it.each([
    { tag: 'ki-input', mutable: ['value'], defaults: {}, omittedDefaults: ['value'] },
    {
      tag: 'ki-select',
      mutable: ['value'],
      defaults: { placeholder: '' },
      omittedDefaults: ['value'],
    },
    {
      tag: 'ki-checkbox',
      mutable: ['checked', 'indeterminate'],
      defaults: { disabled: false },
      omittedDefaults: ['checked', 'indeterminate'],
    },
    { tag: 'ki-option', mutable: [], defaults: {} },
    {
      tag: 'ki-button',
      mutable: ['selected'],
      defaults: { variant: 'secondary' },
      omittedDefaults: ['value', 'selected'],
    },
    {
      tag: 'ki-dialog',
      mutable: ['open'],
      defaults: { closeOnBackdrop: false },
      omittedDefaults: ['open'],
    },
    {
      tag: 'ki-radio-group',
      mutable: ['value'],
      defaults: { disabled: false, required: false },
      omittedDefaults: ['value'],
    },
    {
      tag: 'ki-file-upload',
      mutable: ['files'],
      defaults: { multiple: false },
      omittedDefaults: ['files'],
    },
    { tag: 'ki-table', mutable: [], defaults: {} },
  ])(
    'S7 generates exact mutable props and reset defaults for $tag',
    ({ tag, mutable, defaults, omittedDefaults }) => {
      const wrapper = readFileSync(join(repoRoot, `packages/react/src/${tag}.ts`), 'utf8');
      const mutableDeclaration = /mutableProps: (\[[^\n]*\])/u.exec(wrapper);
      expect(mutableDeclaration?.[1] ?? '[]').toBe(JSON.stringify(mutable));
      const resetData = /propResetData: ("[^\n]*"),/u.exec(wrapper)?.[1];
      const serialized = resetData === undefined ? undefined : (JSON.parse(resetData) as string);
      const resetDefaults =
        serialized === undefined
          ? {}
          : (JSON.parse(serialized) as { defaults: Record<string, unknown> }).defaults;
      expect(resetDefaults).toMatchObject(defaults);
      for (const prop of omittedDefaults ?? []) expect(resetDefaults).not.toHaveProperty(prop);
    },
  );

  it('S7 keeps ordinary configuration flags out of every React controlled-prop list', () => {
    for (const tag of publishedTags()) {
      const wrapper = readFileSync(join(repoRoot, `packages/react/src/${tag}.ts`), 'utf8');
      const declaration = /mutableProps: (\[[^\n]*\])/u.exec(wrapper);
      expect(declaration?.[1] ?? '', tag).not.toMatch(
        /"(?:disabled|required|readonly|readOnly|name|closeOnBackdrop|modal|multiple|arrow|animated|icon|stickyHeader|selectable|loading|queued|messageRole)"/u,
      );
    }
  });

  it('S8 exports every published component from every wrapper', () => {
    const tags = publishedTags();
    expect(tags.length).toBeGreaterThanOrEqual(29);

    const reactFiles = readdirSync(join(repoRoot, 'packages/react/src'));
    const vueFiles = readdirSync(join(repoRoot, 'packages/vue/src'));
    const angularProxies = readFileSync(
      join(repoRoot, 'packages/angular/src/directives/proxies.ts'),
      'utf8',
    );
    for (const tag of tags) {
      expect(reactFiles).toContain(`${tag}.ts`);
      expect(vueFiles).toContain(`${tag}.ts`);
      expect(angularProxies).toContain(`'${tag}'`);
    }

    const reactBarrel = readFileSync(join(repoRoot, 'packages/react/src/components.ts'), 'utf8');
    const vueBarrel = readFileSync(join(repoRoot, 'packages/vue/src/index.ts'), 'utf8');
    for (const tag of tags) {
      expect(reactBarrel).toContain(`./${tag}.js`);
      expect(vueBarrel).toContain(`./${tag}.js`);
    }
  });

  it('S9 fails the sync gate naming the drifted artifact', () => {
    const wrappers = generatedGroups.wrappers;
    expect(wrappers).toBeDefined();
    const gitDrift: GitExecution = (_root, args) => {
      if (args[0] === 'ls-files' && args[1] === '--error-unmatch') {
        return { status: 0, stdout: '', stderr: '' };
      }
      if (args[0] === 'ls-files' && args.includes('--others')) {
        return { status: 0, stdout: '', stderr: '' };
      }
      if (args[0] === 'ls-files') {
        return { status: 0, stdout: wrappers.required.join('\n'), stderr: '' };
      }
      if (args[0] === 'diff') {
        return { status: 1, stdout: '', stderr: '' };
      }
      return { status: 0, stdout: '', stderr: '' };
    };
    expect(() =>
      validateGeneratedSync({ root: repoRoot, group: 'wrappers', executeGit: gitDrift }),
    ).toThrow(/drift detected/);
  });

  it('S10 keeps the committed generated wrapper sources free of machine state', () => {
    const wrappers = generatedGroups.wrappers;
    expect(wrappers.required.length).toBeGreaterThanOrEqual(64);
    for (const file of wrappers.required) {
      if (file.endsWith('/index.ts') && file.includes('/react/')) {
        continue; // hand-written shell, listed for tracking, not generated
      }
      const text = readFileSync(join(repoRoot, file), 'utf8');
      expect(text, `${file} must not embed absolute paths`).not.toMatch(
        /\/Users\/|\/home\/|[A-Z]:\\/,
      );
      expect(text, `${file} must not embed timestamps`).not.toMatch(
        /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/,
      );
    }
  });
});
