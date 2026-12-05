import assert from 'node:assert/strict';

import { defineBrowserCommand } from '@vitest/browser-playwright';

import { withIsolatedPage } from './ssr-browser-command.ts';
import { firstPaintDocuments } from './ssr-browser-documents.ts';
import { documentedExamples, scriptedActionExamples } from './ssr-example-fixtures.mjs';
import { composeExample } from './ssr-example-states.mjs';
import { formSnapshot } from './ssr-form-validity.mjs';

const externalForm = {
  name: 'externally associated field in a disabled fieldset',
  markup: `<form id="settings"><input type="checkbox" name="remember" checked></form>
    <fieldset disabled><input name="address" form="settings" required></fieldset>`,
};

export const ssrNativeForms = defineBrowserCommand(async ({ page }) =>
  withIsolatedPage(page, { javaScriptEnabled: false }, async (fixture) => {
    const documents = await firstPaintDocuments(fixture);
    const { renderToString } = await import('../dist/hydrate/index.mjs');
    const fragment = await renderToString(
      '<ki-input label="Draft" name="draft" required></ki-input><ki-switch name="notify" checked>Notify</ki-switch>',
      { fullDocument: false, serializeShadowRoot: 'scoped' },
    );
    await documents.load(
      `<!doctype html><form data-ssr-source="receiver"><input name="existing" required value="Saved">${fragment.html}</form>`,
    );
    const receiver = (await fixture.evaluate(formSnapshot, undefined))[0];
    assert.equal(receiver?.valid, true);
    assert.deepEqual(
      receiver?.controls.map(({ name }) => name),
      ['existing'],
    );
    assert.deepEqual(receiver?.entries, [['existing', 'Saved']]);
    let checked = 0;
    for (const { name, markup } of [
      externalForm,
      ...documentedExamples.filter(({ markup }) => /<form[\s>]/iu.test(markup)),
    ]) {
      const input = composeExample(markup, true);
      await documents.load(input);
      // Playwright transfers the self-contained function without referring to node-side modules.
      const expected = await fixture.evaluate(formSnapshot, undefined);
      for (const shadow of ['declarative-shadow-dom', 'scoped'] as const) {
        await documents.render(input, shadow);
        assert.deepEqual(
          await fixture.evaluate(formSnapshot, undefined),
          expected,
          `${name} (${shadow})`,
        );
        checked += expected.length;
      }
    }

    const enabled = composeExample(
      externalForm.markup.replace(/fieldset disabled/u, 'fieldset'),
      true,
    );
    await documents.load(enabled);
    const enabledForm = (await fixture.evaluate(formSnapshot, undefined))[0];
    assert.equal(enabledForm?.valid, false, 'An external required control must validate in place');
    await documents.load(composeExample(externalForm.markup, true));
    const disabledForm = (await fixture.evaluate(formSnapshot, undefined))[0];
    assert.equal(disabledForm?.valid, true);
    assert.deepEqual(disabledForm?.entries, [['remember', 'on']]);
    await documents.load(composeExample(externalForm.markup.replace(/ checked/u, ''), true));
    const uncheckedForm = (await fixture.evaluate(formSnapshot, undefined))[0];
    assert.deepEqual(uncheckedForm?.entries, []);
    return checked;
  }),
);

export const ssrScriptedActionContent = defineBrowserCommand(async ({ page }) =>
  withIsolatedPage(page, { javaScriptEnabled: false }, async (fixture) => {
    const documents = await firstPaintDocuments(fixture);
    for (const shadow of ['declarative-shadow-dom', 'scoped'] as const) {
      await documents.render(
        `<input aria-label="Before">${scriptedActionExamples.join('')}
        <ki-button type="button">Save changes</ki-button><input aria-label="After">`,
        shadow,
      );
      const files = fixture.getByRole('tree', { name: 'Project files' });
      const file = files.getByRole('treeitem', { name: 'ki-dialog.ts', exact: true });
      const week = fixture.getByRole('radio', { name: 'Week', exact: true });
      await file.waitFor({ state: 'visible', timeout: 5000 });
      await week.waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await file.getAttribute('aria-disabled'), 'true', shadow);
      assert.equal(await week.getAttribute('aria-checked'), 'true', shadow);
      assert.equal(await week.isDisabled(), true, shadow);
      const save = fixture.getByRole('button', { name: 'Save changes', exact: true });
      assert.match(await save.ariaSnapshot(), /button "Save changes" \[disabled\]/u, shadow);
      await fixture.getByRole('textbox', { name: 'Before' }).press('Tab');
      assert.equal(
        await fixture
          .getByRole('textbox', { name: 'After' })
          .evaluate((node) => node.matches(':focus')),
        true,
        shadow,
      );
    }
  }),
);

export const ssrRadioGroups = defineBrowserCommand(async ({ page }) =>
  withIsolatedPage(page, { javaScriptEnabled: false }, async (fixture) => {
    const documents = await firstPaintDocuments(fixture);
    const { renderToString } = await import('../dist/hydrate/index.mjs');
    const render = (id: string, value: number) =>
      renderToString(`<ki-rating id="${id}" label="Score" value="${value}"></ki-rating>`, {
        fullDocument: false,
        serializeShadowRoot: 'scoped',
      });
    const first = await render('first-score', 2);
    const second = await render('second-score', 4);
    await documents.load(`<!doctype html>${first.html}${second.html}`);
    const selected = () =>
      fixture
        .locator('ki-rating input:checked')
        .evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).value));
    const before = await selected();
    await fixture.locator('#first-score input:checked').press('ArrowRight');
    return { before, after: await selected() };
  }),
);
