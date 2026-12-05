import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const page = readFileSync(
  new URL('../../site/docs/src/content/docs/components/dialog.mdx', import.meta.url),
  'utf8',
);
const snippet = page.match(
  /^\x60\x60\x60ts\n(const dialog = document\.querySelector(?:<[^>\n]+>)?\('ki-dialog#event-dialog'\);[\s\S]*?)^\x60\x60\x60/mu,
)?.[1];
assert.ok(snippet, 'the fullscreen Save example is documented');

test('the fullscreen Save example type-checks against the Elements declarations', () => {
  const file = fileURLToPath(new URL('../../site/docs/src/dialog-save-recipe.ts', import.meta.url));
  const source = `
    import type {} from '@kimen/elements/components';
    declare function saveEvent(): Promise<boolean>;
    declare function hasUnsavedChanges(): boolean;
    ${snippet}
  `;
  const options = {
    module: ts.ModuleKind.NodeNext,
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile;
  host.getSourceFile = (name, languageVersion, ...rest) =>
    name === file
      ? ts.createSourceFile(name, source, languageVersion)
      : getSourceFile(name, languageVersion, ...rest);
  const program = ts.createProgram([file], options, host);
  assert.deepEqual(
    ts
      .getPreEmitDiagnostics(program)
      .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n')),
    [],
  );
});

for (const [scenario, closeFirst, announced] of [
  ['B has announced', true, true],
  ['B is waiting for its render', true, false],
  ['A is still open when B is requested', false, false],
]) {
  test(`the fullscreen Save example protects B when ${scenario}`, async () => {
    const handlers = new Map();
    const shown = Promise.withResolvers();
    const opens = [];
    const dialog = {
      open: true,
      addEventListener(name, handler) {
        handlers.set(name, handler);
      },
      show() {
        opens.push(this.open);
        this.open = true;
        return shown.promise;
      },
      async close() {
        this.open = false;
      },
    };
    const save = Promise.withResolvers();
    const openDecision = runInNewContext(
      ts.transpileModule(
        `${snippet}
typeof openDecision === 'function' ? openDecision : undefined;`,
        {},
      ).outputText,
      {
        document: { querySelector: () => dialog },
        saveEvent: () => save.promise,
      },
    );
    const announce = (openingId) =>
      handlers.get('ki-open')?.({ target: dialog, detail: { openingId } });
    const confirm = () => handlers.get('ki-confirm')({ target: dialog });

    announce(1);
    const saving = confirm();
    if (closeFirst) await dialog.close();
    const openingB = openDecision ? openDecision('Decision B') : dialog.show();
    await Promise.resolve();
    if (announced) {
      announce(2);
      shown.resolve();
    }
    save.resolve(true);
    await saving;
    assert.equal(dialog.open, true);

    assert.deepEqual(opens, [false]);
    if (!announced) {
      announce(2);
      shown.resolve();
    }
    await openingB;
    await confirm();
    assert.equal(dialog.open, false);
  });
}

test('the fullscreen Save example vetoes only the current open decision', async () => {
  class Dialog extends globalThis.EventTarget {
    open = true;
    async close() {
      this.open = false;
      return this.notice('ki-close', 1, 'completion');
    }
    notice(type, openingId, phase = 'request') {
      const event = new globalThis.CustomEvent(type, {
        cancelable: type === 'ki-close',
        detail: { openingId, phase },
      });
      this.dispatchEvent(event);
      return event;
    }
  }

  const dialog = new Dialog();
  let guardCalls = 0;
  runInNewContext(ts.transpileModule(snippet, {}).outputText, {
    document: { querySelector: () => dialog },
    hasUnsavedChanges() {
      guardCalls++;
      return true;
    },
  });
  dialog.notice('ki-open', 1);
  assert.equal(dialog.notice('ki-close', 1).defaultPrevented, true);
  assert.equal(dialog.open, true);

  // A is actually closed while the host already requests B.
  const lateCompletion = dialog.notice('ki-close', 1, 'completion');
  assert.equal(lateCompletion.cancelable, true);
  assert.equal(lateCompletion.defaultPrevented, false);
  assert.equal(guardCalls, 1);

  const completed = await dialog.close();
  assert.equal(completed.cancelable, true);
  assert.equal(completed.defaultPrevented, false);

  dialog.notice('ki-open', 2);
  assert.equal(dialog.notice('ki-close', 1).defaultPrevented, false);
  assert.equal(dialog.notice('ki-close', 2).defaultPrevented, true);
  assert.equal(guardCalls, 2);
});

const lifecycleSnippet = page.match(
  /^\x60\x60\x60ts\n(let activeOpening:[\s\S]*?)^\x60\x60\x60/mu,
)?.[1];
assert.ok(lifecycleSnippet, 'the opening ID example is documented');

for (const [name, recipe] of [
  ['opening ID', lifecycleSnippet],
  ['Save', snippet],
]) {
  test(`the ${name} example ignores detail-less events from nested overlays and its own host`, () => {
    const listeners = new Map();
    const dialog = {
      addEventListener(type, handler) {
        listeners.set(type, handler);
      },
    };
    const calls = [];
    runInNewContext(ts.transpileModule(recipe, {}).outputText, {
      dialog,
      document: { querySelector: () => dialog },
      handleDismissal: (reason) => calls.push(reason),
      hasUnsavedChanges() {
        calls.push('veto check');
        return true;
      },
    });
    const dispatch = (type, target, detail) =>
      listeners.get(type)({
        target,
        detail,
        preventDefault: () => calls.push('prevented'),
      });
    dispatch('ki-open', dialog, { openingId: 1 });
    const popover = { localName: 'ki-popover' };
    for (const target of [popover, dialog]) {
      dispatch('ki-open', target);
      dispatch('ki-close', target);
    }
    assert.deepEqual(calls, []);
    if (name === 'Save') {
      dispatch('ki-close', dialog, { openingId: 1, phase: 'request', reason: 'escape' });
      assert.deepEqual(calls, ['veto check', 'prevented']);
    } else {
      dispatch('ki-close', dialog, { openingId: 1, phase: 'completion', reason: 'method' });
      assert.deepEqual(calls, ['method']);
    }
  });
}

test('spec 012 documents the published dialog lifecycle and description', () => {
  const contract = readFileSync(
    new URL('../../specs/012-ki-dialog/contracts/dialog-contract.md', import.meta.url),
    'utf8',
  );
  for (const prop of ['open', 'description']) {
    assert.match(contract, new RegExp(`^\\| \`${prop}\` \\|`, 'mu'));
  }
  assert.match(contract, /\| `open` \|[^\n]*desired visibility/u);
  const close = contract.match(/^\| `ki-close` \|([^\n]+)$/mu)?.[1];
  assert.ok(close);
  assert.match(close, /cancelable: true/u);
  assert.match(close, /openingId/u);
  assert.match(close, /reason/u);
  assert.match(contract, /^\| `ki-open` \|[^\n]*openingId/mu);
});
