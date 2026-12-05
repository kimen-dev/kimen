// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S2: independently rendered tab groups keep generated ID references within their own fragment', async () => {
  const markup =
    '<ki-tabs value="account"><ki-tab value="account">Account</ki-tab><ki-tab-panel value="account"><a id="settings-link" href="/settings">Settings</a></ki-tab-panel></ki-tabs>';
  for (const serializeShadowRoot of ['scoped', 'declarative-shadow-dom']) {
    const render = async (label) =>
      (
        await renderToString(markup.replace('settings-link', label), {
          fullDocument: false,
          serializeShadowRoot,
          clientHydrateAnnotations: false,
        })
      ).html;
    const page = createFragment((await render('settings-one')) + (await render('settings-two')));
    const tabs = page.querySelectorAll('ki-tab');
    const panels = page.querySelectorAll('ki-tab-panel');
    assert.notEqual(tabs[0].id, tabs[1].id);
    assert.notEqual(panels[0].id, panels[1].id);
    tabs.forEach((tab, index) => {
      assert.equal(tab.getAttribute('aria-controls'), panels[index].id);
      assert.equal(panels[index].getAttribute('aria-labelledby'), tab.id);
    });
    assert.deepEqual(
      page.querySelectorAll('a[id]').map((link) => link.id),
      ['settings-one', 'settings-two'],
    );
  }
});

test('S2: scoped fields keep label and description references local to each instance', async () => {
  for (const serializeShadowRoot of [
    'scoped',
    { default: 'declarative-shadow-dom', scoped: ['ki-input'] },
  ]) {
    const render = async (markup) =>
      (await renderToString(markup, { fullDocument: false, serializeShadowRoot })).html;
    const email = '<ki-input label="Email" custom-error="Correct email"></ki-input>';
    const phone = '<ki-input label="Phone" custom-error="Correct phone"></ki-input>';
    for (const html of [
      await render(email + phone),
      (await render(email)) + (await render(phone)),
    ]) {
      const page = createFragment(html);
      const ids = page.querySelectorAll('[id]').map((node) => node.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const [index, host] of page.querySelectorAll('ki-input').entries()) {
        const label = host.querySelector('label');
        const field = page.querySelector(`[id="${label.getAttribute('for')}"]`);
        assert.equal(field, host.querySelector('input'));
        const [description] = field.getAttribute('aria-describedby').split(' ');
        assert.equal(
          page.querySelector(`[id="${description}"]`)?.textContent.trim(),
          index === 0 ? 'Correct email' : 'Correct phone',
        );
      }
    }
  }
});

for (const options of [{ clientHydrateAnnotations: false }, { staticComponents: ['ki-input'] }]) {
  test(`S2: static scoped fields keep local IDs with ${Object.keys(options)[0]}`, async () => {
    const render = async (markup) =>
      (
        await renderToString(markup, {
          fullDocument: false,
          serializeShadowRoot: 'scoped',
          ...options,
        })
      ).html;
    const email = '<ki-input label="Email" custom-error="Correct email"></ki-input>';
    const phone = '<ki-input label="Phone" custom-error="Correct phone"></ki-input>';
    for (const html of [
      await render(email + phone),
      (await render(email)) + (await render(phone)),
    ]) {
      const page = createFragment(html);
      const fields = page.querySelectorAll('ki-input');
      const ids = page.querySelectorAll('[id]').map((node) => node.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const [index, host] of fields.entries()) {
        assert.equal(host.hasAttribute('s-id'), false);
        const input = host.querySelector('input');
        assert.equal(host.querySelector('label').getAttribute('for'), input.id);
        const message = page.querySelector(`[id="${input.getAttribute('aria-describedby')}"]`);
        assert.equal(message?.textContent.trim(), index === 0 ? 'Correct email' : 'Correct phone');
      }
    }
  });
}

test('S2: the returned scoped fragment contains its component stylesheet', async () => {
  const { html } = await renderToString('<ki-badge>Ready</ki-badge>', {
    fullDocument: false,
    removeUnusedStyles: false,
    serializeShadowRoot: 'scoped',
  });
  const fragment = createFragment(html);
  assert.equal(fragment.querySelector('ki-badge [part="badge"]')?.textContent?.trim(), 'Ready');
  assert.match(
    fragment.querySelector('style[data-styles]')?.textContent ?? '',
    /\.sc-ki-badge-h\{display:inline-flex/u,
  );
});

test('S2: upgrade retains both scoped fields and reconnects their accessible descriptions', async () => {
  const fragments = [];
  for (const name of ['Email', 'Phone']) {
    const { html } = await renderToString(
      `<ki-input label="${name}" custom-error="Correct ${name}"></ki-input>`,
      { fullDocument: false, serializeShadowRoot: 'scoped' },
    );
    fragments.push(html);
  }
  const happyDom = createRequire(import.meta.resolve('vitest')).resolve('happy-dom');
  const loader = new URL('../loader/index.js', import.meta.url).href;
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
    import assert from 'node:assert/strict';
    import { Window } from ${JSON.stringify(happyDom)};
    const window = new Window({ settings: { disableCSSFileLoading: true } });
    window.HTMLElement.prototype.attachInternals = () => ({
      states: new Set(),
      setFormValue: () => undefined,
      setValidity(_flags, message) { this.validationMessage = message ?? ''; },
    });
    for (const name of ['document', 'HTMLElement', 'HTMLInputElement', 'Node', 'CustomEvent', 'Event', 'MutationObserver', 'customElements', 'requestAnimationFrame', 'CSSStyleSheet']) {
      Object.defineProperty(globalThis, name, { value: window[name], configurable: true });
    }
    globalThis.window = window;
    document.body.innerHTML = ${JSON.stringify(fragments.join(''))};
    const original = Array.from(document.querySelectorAll('ki-input input'));
    try {
      const { defineCustomElements } = await import(${JSON.stringify(loader)});
      await defineCustomElements();
      await window.happyDOM.whenAsyncComplete();
      for (const [index, host] of Array.from(document.querySelectorAll('ki-input')).entries()) {
        const root = host.shadowRoot;
        const input = root.querySelector('input');
        assert.ok(input === original[index], 'upgrade keeps each original native field');
        assert.equal(root.querySelector('label').htmlFor, input.id);
        const description = root.getElementById(input.getAttribute('aria-describedby'));
        assert.equal(description?.textContent.trim(), index === 0 ? 'Correct Email' : 'Correct Phone');
      }
    } finally {
      await window.happyDOM.close();
    }
  `,
    ],
    { timeout: 5_000, stdio: 'pipe' },
  );
});

test('S2: a mixed fragment includes scoped CSS and DSD CSS in their respective delivery', async () => {
  const { html } = await renderToString('<ki-badge>Ready</ki-badge><ki-button>Save</ki-button>', {
    fullDocument: false,
    removeUnusedStyles: false,
    serializeShadowRoot: { default: 'declarative-shadow-dom', scoped: ['ki-badge'] },
  });
  const fragment = createFragment(html);
  assert.match(
    fragment.querySelector('style[data-styles]')?.textContent ?? '',
    /\.sc-ki-badge-h\{display:inline-flex/u,
  );
  assert.ok(fragment.querySelector('ki-badge [part="badge"]'));
  const button = fragment.querySelector('ki-button template[shadowrootmode="open"]');
  assert.match(button?.content.querySelector('style')?.textContent ?? '', /:host/u);
  assert.ok(button?.content.querySelector('button'));
});

test('S2: the date picker invoker targets its own scoped popup', async () => {
  const renders = ['scoped', { default: 'declarative-shadow-dom', scoped: ['ki-date-picker'] }];
  for (const serializeShadowRoot of renders) {
    for (const options of [
      {},
      { clientHydrateAnnotations: false },
      { staticComponents: ['ki-date-picker'] },
    ]) {
      const fixture = '<ki-date-picker label="Date"></ki-date-picker>';
      const { html } = await renderToString(fixture.repeat(2), {
        fullDocument: false,
        serializeShadowRoot,
        ...options,
      });
      const page = createFragment(html);
      for (const host of page.querySelectorAll('ki-date-picker')) {
        const target = host.querySelector('button[popovertarget]').getAttribute('popovertarget');
        assert.equal(page.querySelector(`[id="${target}"]`), host.querySelector('[popover]'));
      }
    }
  }
});

test('S2: native shadow buttons do not serialize references to outside dialog hosts', async () => {
  const { html } = await renderToString(
    '<ki-button commandfor="details" command="show-modal">Open</ki-button><ki-dialog id="details" heading="Details"></ki-dialog>',
    { fullDocument: false },
  );
  const page = createFragment(html);
  const host = page.querySelector('ki-button');
  assert.equal(host.getAttribute('commandfor'), 'details');
  assert.ok(page.querySelector('#details'));
  assert.equal(
    host.querySelector('template').content.querySelector('button').hasAttribute('commandfor'),
    false,
  );
});

test('S2: independently rendered ratings keep separate native radio groups', async () => {
  const options = { fullDocument: false, serializeShadowRoot: 'scoped' };
  const rating = (value) => `<ki-rating label="Score" value="${value}"></ki-rating>`;
  const first = await renderToString(rating(2), options);
  const second = await renderToString(rating(4), options);
  for (const html of [
    first.html + second.html,
    (await renderToString(rating(2) + rating(4), options)).html,
  ]) {
    const ratings = createFragment(html).querySelectorAll('ki-rating');
    const groups = ratings.map((host) => {
      const fields = host.querySelectorAll('input[type="radio"]');
      const names = new Set(fields.map((field) => field.getAttribute('name')));
      assert.equal(names.size, 1, 'Every radio inside a rating must share one name');
      assert.ok([...names][0]);
      return [...names][0];
    });
    assert.notEqual(groups[0], groups[1]);
    assert.deepEqual(
      ratings.map((host) => host.querySelector('input[checked]')?.getAttribute('value')),
      ['2', '4'],
    );
  }
});
