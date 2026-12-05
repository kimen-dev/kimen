// @spec:005-ki-select
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

import { recognizeSelectEmptyWrites, selectValueWrites } from './select-value-writes.mjs';

const require = createRequire(import.meta.url);

describe('same-empty Select value writes in Stencil', () => {
  it('S34 publishes the existing selection rule in the generated value guidance', async () => {
    const docs = JSON.parse(
      await readFile(new URL('../generated/docs.json', import.meta.url), 'utf8'),
    ) as { components: { tag: string; props: { name: string; docs: string }[] }[] };
    const description = docs.components
      .find(({ tag }) => tag === 'ki-select')
      ?.props.find(({ name }) => name === 'value')?.docs;
    expect(description).toContain('An equal write preserves the selected option.');
    expect(description).toContain('Otherwise the first matching `ki-option` is selected silently.');
  });

  it('passes value writes to the Select hook before the unchanged Stencil comparison', async () => {
    const source = await readFile(require.resolve('@stencil/core/internal/client'), 'utf8');
    const rewritten = recognizeSelectEmptyWrites(source);
    expect(rewritten).toMatch(
      /if \(propName === "value"\).*instance\?\.captureSelectValueRequest\?\.\(newVal, oldVal\); \} const didValueChange = newVal !== oldVal && !areBothNaN;/u,
    );
    expect(rewritten).toContain(
      'const selectAccessor = memberName === "value" && cmpMeta.$tagName$ === "ki-select" && Object.getOwnPropertyDescriptor(elm, memberName)?.get;',
    );
    expect(rewritten).toContain('if (!selectAccessor) elm[memberName] = value;');
    expect(rewritten.split('\n')).toHaveLength(source.split('\n').length);
    expect(
      selectValueWrites.transform(
        source,
        `${require.resolve('@stencil/core/internal/client')}?app-data=conditional`,
      ),
    ).toEqual({ code: rewritten, map: null });
    expect(selectValueWrites.transform(source, '/r/ki-select.tsx')).toBeNull();
    expect(() =>
      recognizeSelectEmptyWrites(source.replaceAll('const didValueChange', 'const different')),
    ).toThrow('Stencil changed its property write path');
    expect(() =>
      recognizeSelectEmptyWrites(source.replaceAll('elm[memberName] = value;', 'replay(value);')),
    ).toThrow('Stencil changed its property write path');
  });

  it('S34 records pre-instance requests and preserves their sequence during replay', async () => {
    const source = await readFile(require.resolve('@stencil/core/internal/client'), 'utf8');
    const rewritten = recognizeSelectEmptyWrites(source);
    expect(rewritten).toContain(
      'const order = hostRef.$selectValueReplayOrder$ ?? (elm[sequence] = (elm[sequence] ?? 0) + 1); hostRef.$selectValueRequest$ = { value: newVal, order };',
    );
    expect(rewritten).toContain(
      'hostRef.$selectResetRequest$ = { value, order, errorRevision: this[Symbol.for("kimen.select.custom-error-revision.v1")] ?? 0, emptyOption };',
    );
    expect(rewritten).toContain(
      'hostRef.$selectDefaultAttribute$ = hostElement.getAttribute("value");',
    );
    expect(rewritten).toContain(
      'hostRef.$selectValueReplayOrder$ = hostElement[Symbol.for("kimen.select.value-sequence.v1")];',
    );
    expect(rewritten).toContain(
      'if (initial == null || oldValue !== null || newValue !== initial) this[propName] = newValue;',
    );
    expect(rewritten).toMatch(
      /replayPendingSetterValues\(hostRef, cmpMeta\);.*requestReset\(reset\.value, reset\.order, reset\.errorRevision, reset\.emptyOption\);.*captureSelectValueRequest\(write\.value, void 0, write\.order\);/u,
    );
  });

  it('only treats a changed Select value attribute as a request', async () => {
    const source = await readFile(require.resolve('@stencil/core/internal/client'), 'utf8');
    expect(recognizeSelectEmptyWrites(source)).toContain(
      'if (propName === "value" && cmpMeta.$tagName$ === "ki-select" && oldValue === newValue) return;',
    );
  });
});
