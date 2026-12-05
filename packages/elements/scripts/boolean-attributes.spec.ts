import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { booleanAttributes, kimenBooleanAttributes } from './boolean-attributes.mjs';

const branches = `
if (BUILD.formAssociated && isFormAssociated && typeof propValue === "string") {}
newValue = newValue === null || newValue === "false" && !isFormAssociated ? false : true;
let xlink = false;
Object.defineProperty(prototype, cbName, {
  value(...args) {}
});`;

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(join(packageRoot, 'package.json'));
let runtime: Promise<{ source: string; rewritten: string }> | undefined;
function builtRuntime() {
  runtime ??= readFile(require.resolve('@stencil/core/internal/client'), 'utf8').then((source) => ({
    source,
    rewritten: kimenBooleanAttributes(source),
  }));
  return runtime;
}

describe('boolean attributes in the Stencil runtime', () => {
  it('reads attr="false" as false on form-associated components too, line for line', async () => {
    const { source, rewritten } = await builtRuntime();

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
    const { rewritten } = await builtRuntime();
    for (const attribute of ['show-actions', 'active', 'linear']) {
      expect(rewritten).not.toContain(`"${attribute}":1`);
    }
  });

  it('hands formDisabledCallback the disabled state the element is in, line for line', async () => {
    const { source, rewritten } = await builtRuntime();

    expect(rewritten).toMatch(
      /Object\.defineProperty\(prototype, cbName, \{\n\s+value\(\.\.\.args\) \{ if \(cbName === "formDisabledCallback"\) args = \[this\.matches\(":disabled"\)\];\n/u,
    );
    expect(rewritten.split('\n')).toHaveLength(source.split('\n').length);
  });

  it('refuses a runtime whose branches changed shape, and transforms only the runtime', () => {
    const defaults = vi.fn(() => ({ checked: 1 }));
    expect(() => kimenBooleanAttributes('const a = 1;', defaults)).toThrow(
      /expected one form-associated boolean parse in Stencil's client runtime, found 0/u,
    );
    expect(() =>
      kimenBooleanAttributes(
        branches.replace('newValue === "false" && !isFormAssociated', 'x'),
        defaults,
      ),
    ).toThrow(/expected one form-associated boolean attribute .*found 0/u);
    expect(() =>
      kimenBooleanAttributes(
        branches.replace('Object.defineProperty(prototype, cbName, {', 'x'),
        defaults,
      ),
    ).toThrow(/expected one form-associated callback proxy .*found 0/u);
    expect(defaults).not.toHaveBeenCalled();
    expect(kimenBooleanAttributes(branches, defaults)).toContain('"checked":1');
    expect(defaults).toHaveBeenCalledTimes(1);
    const runtime = '/r/node_modules/@stencil/core/internal/client/index.js';
    expect(
      booleanAttributes.transform(branches, `${runtime}?app-data=conditional`)?.code,
    ).toContain('kimenBooleanDefaults');
    expect(
      booleanAttributes.transform(branches, '/r/src/components/ki-search/ki-search.tsx'),
    ).toBeNull();
  });
});
