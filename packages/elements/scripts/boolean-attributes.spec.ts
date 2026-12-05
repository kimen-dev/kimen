import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { booleanAttributes, kimenBooleanAttributes } from './boolean-attributes.mjs';

/** Parsing Stencil's whole client runtime is CPU-bound; a loaded CI runner needs more than 5 s. */
const CPU_BOUND_TIMEOUT_MS = 30_000;

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(join(packageRoot, 'package.json'));
const runtimeSource = (): Promise<string> =>
  readFile(require.resolve('@stencil/core/internal/client'), 'utf8');

describe('boolean attributes in the Stencil runtime', () => {
  it('reads attr="false" as false on form-associated components too, line for line', async () => {
    const source = await runtimeSource();
    const rewritten = kimenBooleanAttributes(source);

    expect(source).toContain('newValue === "false" && !isFormAssociated');
    expect(rewritten).not.toMatch(/formAssociated && isFormAssociated && typeof propValue/u);
    expect(rewritten).not.toContain('newValue === "false" && !isFormAssociated');
    expect(rewritten).toContain(
      'newValue = newValue === null ? defaultValue : newValue !== "false";',
    );
    expect(rewritten).toContain('isFormAssociated && attrName === "disabled"');
    expect(rewritten).toContain('"ki-toast/dismissible":1');
    expect(rewritten.split('\n')).toHaveLength(source.split('\n').length);
  });

  it('leaves component-local attribute deserializers out of the shared defaults', async () => {
    const rewritten = kimenBooleanAttributes(await runtimeSource());
    for (const attribute of ['show-actions', 'active', 'linear']) {
      expect(rewritten).not.toContain(`"${attribute}":1`);
    }
  });

  it('hands formDisabledCallback the disabled state the element is in, line for line', async () => {
    const source = await runtimeSource();
    const rewritten = kimenBooleanAttributes(source);

    expect(rewritten).toMatch(
      /Object\.defineProperty\(prototype, cbName, \{\n\s+value\(\.\.\.args\) \{ if \(cbName === "formDisabledCallback"\) args = \[this\.matches\(":disabled"\)\];\n/u,
    );
    expect(rewritten.split('\n')).toHaveLength(source.split('\n').length);
  });

  it(
    'refuses a runtime whose branches changed shape, and transforms only the runtime',
    async () => {
      const source = await runtimeSource();
      expect(() => kimenBooleanAttributes('const a = 1;')).toThrow(
        /expected one form-associated boolean parse in Stencil's runtime, found 0/u,
      );
      expect(() =>
        kimenBooleanAttributes(source.replace('newValue === "false" && !isFormAssociated', 'x')),
      ).toThrow(/expected one form-associated boolean attribute .*found 0/u);
      expect(() =>
        kimenBooleanAttributes(source.replace('Object.defineProperty(prototype, cbName, {', 'x')),
      ).toThrow(/expected one form-associated callback proxy .*found 0/u);
      const runtime = '/r/node_modules/@stencil/core/internal/client/index.js';
      expect(booleanAttributes.transform(source, `${runtime}?app-data=conditional`)).toEqual({
        code: kimenBooleanAttributes(source),
        map: null,
      });
      expect(
        booleanAttributes.transform(source, '/r/src/components/ki-search/ki-search.tsx'),
      ).toBeNull();
    },
    CPU_BOUND_TIMEOUT_MS,
  );
});

it('compacts the pinned hydration walk without changing the order of its arrays', async () => {
  const { compactStencilHydration } = await import('./stencil-client-runtime.mjs');
  const source = await runtimeSource();
  const id = '/node_modules/@stencil/core/internal/client/index.js';
  const compact = compactStencilHydration.transform(source, id);
  expect(compact?.code).toContain('for (const childRenderNode of childRenderNodes)');
  expect(compact?.code).toContain('for (const slotGroup of slottedNodes)');
  expect(compact?.code).toContain('for (const node of shadowRootNodes)');
  expect(() => compactStencilHydration.transform('const other = 1;', id)).toThrow(
    'Stencil changed the hydration walk',
  );
});

it('folds platform guards using the compiled Stencil import', async () => {
  const { foldStencilPlatformGuard } = await import('./stencil-client-runtime.mjs');
  for (const [platform, expected] of [
    ['client', true],
    ['hydrate', false],
  ] as const) {
    const source = `import { Build, h } from '@stencil/core/internal/${platform}'; if (Build.isBrowser) setup();`;
    expect(foldStencilPlatformGuard.transform(source)?.code).toContain(`if (${expected}) setup()`);
  }
  expect(
    foldStencilPlatformGuard.transform(
      "import { Build } from 'another-module'; if (Build.isBrowser) setup();",
    ),
  ).toBeNull();
});
