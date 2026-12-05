import { describe, expect, it } from 'vitest';

import {
  booleanAttributes,
  kimenBooleanAttributes,
} from '../../packages/elements/scripts/boolean-attributes.mjs';

import { booleanRuntime as runtime } from '../../packages/elements/scripts/fixtures/boolean-runtime.mjs';

const [parse = '', attribute = ''] = runtime.trim().split('\n');

describe('boolean-attributes', () => {
  it('applies the Kimen parsing and reflection rules without moving lines', () => {
    const rewritten = kimenBooleanAttributes(runtime, () => ({ enabled: 1, optional: 2 }));
    expect(rewritten).toContain('if (false) {');
    expect(rewritten).toContain('args = [this.matches(":disabled")]');
    expect(rewritten).toContain(
      'newValue = newValue === null ? defaultValue : newValue !== "false";',
    );
    expect(rewritten).toContain('this.removeAttribute(attrName)');
    expect(rewritten).toContain('newValue === false && flags & 4 && kimenBooleanDefault');
    expect(rewritten).toContain('const kimenBooleanDefaults = {"enabled":1,"optional":2};');
    expect(rewritten.split('\n')).toHaveLength(runtime.split('\n').length);
    expect(kimenBooleanAttributes(runtime.replace('BUILD15', 'BUILD'))).toContain('if (false) {');
  });

  it.each([
    ['no parse branch', attribute, 'form-associated boolean parse', 0],
    ['two parse branches', `${parse}\n${parse}\n${attribute}`, 'form-associated boolean parse', 2],
    ['no attribute branch', parse, 'form-associated boolean attribute', 0],
    [
      'two attribute branches',
      `${parse}\n${attribute}\n${attribute}`,
      'form-associated boolean attribute',
      2,
    ],
    [
      'a parse branch inside a name',
      runtime.replace('BUILD15.formAssociated', 'XBUILD15.formAssociated'),
      'form-associated boolean parse',
      0,
    ],
  ])('refuses %s', (_label, source, branch, found) => {
    expect(() => kimenBooleanAttributes(source)).toThrowError(
      `boolean-attributes: expected one ${branch} in Stencil's runtime, found ${String(found)}`,
    );
  });

  it('transforms client and hydrate runtimes, keeping their source maps', () => {
    expect(booleanAttributes.name).toBe('kimen-boolean-attributes');
    const id = '/r/node_modules/@stencil/core/internal/client/index.js';
    for (const runtimeId of [id, `${id}?app-data=conditional`, id.replaceAll('/', '\\')]) {
      expect(booleanAttributes.transform(runtime, runtimeId)).toEqual({
        code: kimenBooleanAttributes(runtime),
        map: null,
      });
    }
    const hydrateId = '/r/node_modules/@stencil/core/internal/hydrate/index.js';
    const hydrated = booleanAttributes.transform(runtime, hydrateId);
    expect(hydrated?.code).toContain('kimenBooleanDefaults');
    expect(hydrated?.code).not.toContain('args = [this.matches(":disabled")]');
    expect(hydrated?.map).toBeNull();
    for (const other of [`${id}.map`, '/r/src/index.ts']) {
      expect(booleanAttributes.transform(runtime, other)).toBeNull();
    }
  });
});
