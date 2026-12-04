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

test('the fullscreen Save example only dismisses the opening that it saved', async () => {
  const handlers = new Map();
  const dialog = {
    open: true,
    addEventListener(name, handler) {
      handlers.set(name, handler);
    },
    async close() {
      this.open = false;
    },
  };
  const save = Promise.withResolvers();
  runInNewContext(ts.transpileModule(snippet, {}).outputText, {
    document: { querySelector: () => dialog },
    saveEvent: () => save.promise,
  });
  const announce = (openingId) =>
    handlers.get('ki-open')?.({ target: dialog, detail: { openingId } });
  const confirm = () => handlers.get('ki-confirm')({ target: dialog });

  announce(1);
  const saving = confirm();
  await dialog.close();
  dialog.open = true;
  announce(2);
  save.resolve(true);
  await saving;
  assert.equal(dialog.open, true);

  await confirm();
  assert.equal(dialog.open, false);
});
