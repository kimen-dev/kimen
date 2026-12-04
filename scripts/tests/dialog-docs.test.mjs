import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const page = readFileSync(
  new URL('../../site/docs/src/content/docs/components/dialog.mdx', import.meta.url),
  'utf8',
);

test('the fullscreen Save example only dismisses the opening that it saved', async () => {
  const snippet = page.match(
    /^```ts\n(const dialog = document\.querySelector\('ki-dialog#event-dialog'\);[\s\S]*?)^```/mu,
  )?.[1];
  assert.ok(snippet, 'the fullscreen Save example is documented');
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
  runInNewContext(snippet, {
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
