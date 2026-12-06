// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createFragment } from '@stencil/core/mock-doc';
import { containsOpeningTag, SSR_MATRIX_TIMEOUT } from './ssr-example-fixtures.mjs';
import { checkFirstPaint, composeExample, firstPaintVisible } from './ssr-example-states.mjs';

const renderer = new URL('../dist/hydrate/index.mjs', import.meta.url).href;

test('SSR fixtures match literal opening tag names with a tag boundary', () => {
  assert.equal(containsOpeningTag('<ki-foo.bar id="demo">', 'ki-foo.bar'), true);
  assert.equal(containsOpeningTag('<ki-foo-bar>', 'ki-foo.bar'), false);
  assert.equal(containsOpeningTag('<ki-badge-group><ki-badge/>', 'ki-badge'), true);
  assert.equal(containsOpeningTag('<ki-badge-group></ki-badge>', 'ki-badge'), false);
  assert.equal(containsOpeningTag('<ki-badge', 'ki-badge'), false);
});

test('S14: the first-paint checker catches cross-instance references and unusable state', async () => {
  const fragment = createFragment(`
    <div data-ssr-example="a">
      <label for="other">Label</label><p id="reused"></p>
      <fieldset disabled><legend><input></legend>
        <ki-input><template shadowrootmode="open"><input aria-describedby="missing" style="--inset: NaNpx"></template></ki-input>
      </fieldset>
      <div popover="manual"><a href="/help">Help</a></div>
      <a href="java&#x09;script:void(0)">Executable URL</a>
    </div>
    <div data-ssr-example="b"><input id="other"><p id="reused"></p></div>`);
  assert.deepEqual(
    (await checkFirstPaint(fragment)).sort(),
    [
      'a has an executable URL in href',
      'duplicate id reused',
      'enabled input in disabled component',
      'input invalid style="--inset: NaNpx;"',
      'input unresolved aria-describedby="missing"',
      'label for="other" resolves to another example',
    ].sort(),
  );
  assert.equal(firstPaintVisible(fragment.querySelector('a')), false);
});

test('S14: authored sentinel strings survive only in their actual attribute or text', async () => {
  const authored = createFragment(
    composeExample(
      '<ki-input label="Filter" value="null" style="--label: undefined"></ki-input><p>Infinity</p>',
      false,
    ),
  );
  const output = createFragment(authored.innerHTML);
  for (const host of output.querySelectorAll('ki-input')) {
    host.innerHTML =
      '<template shadowrootmode="open"><label>Filter</label><input value="null"></template>';
  }
  assert.deepEqual(await checkFirstPaint(output, authored), []);
  output.querySelector('p').setAttribute('title', 'null');
  output.querySelector('ki-input').style.setProperty('--shift', 'NaNpx');
  assert.deepEqual((await checkFirstPaint(output, authored)).sort(), [
    'ki-input invalid style="--label: undefined; --shift: NaNpx;"',
    'p invalid title="null"',
  ]);
});

test('S14: published guide and plugin HTML examples enter the SSR sweep', async () => {
  const { documentedExamples } = await import('./ssr-example-fixtures.mjs');
  assert.ok(
    documentedExamples.some(
      ({ name, markup }) =>
        name.includes('/guides/react.mdx') &&
        markup.includes('<ki-input name="code"') &&
        markup.includes('<ki-textarea name="note"'),
    ),
  );
  assert.ok(
    documentedExamples.some(
      ({ name, markup }) => name.startsWith('plugins/kimen/') && /<ki-[a-z]/u.test(markup),
    ),
  );
});

test('S14: a JSON null authored in an example is valid rendered text', async () => {
  const source = composeExample('<ki-json-viewer json=\'{"error":null}\'></ki-json-viewer>', false);
  const output = createFragment(source);
  for (const host of output.querySelectorAll('ki-json-viewer')) {
    host.innerHTML = '<template shadowrootmode="open"><bdi>null</bdi><p>undefined</p></template>';
  }
  assert.deepEqual(await checkFirstPaint(output, createFragment(source)), [
    'p invalid text "undefined"',
  ]);
});

test('S14: every documented example and metadata state passes first-paint invariants', (t) => {
  const script = fileURLToPath(new URL('ssr-example-acceptance.mjs', import.meta.url));
  const counts = execFileSync(process.execPath, ['--unhandled-rejections=strict', script], {
    timeout: SSR_MATRIX_TIMEOUT,
    encoding: 'utf8',
    stdio: 'pipe',
  });
  assert.match(counts, /clean DSD, scoped and mixed document and fragment renders/u);
  assert.match(counts, /\b[1-9]\d* metadata state variants/u);
  t.diagnostic(counts.trim());
});

test('S2: scoped form rendering leaves concurrent requests and timers responsive', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { renderToString } from ${JSON.stringify(renderer)};
      for (const [tag, mode] of [
        ['ki-input', 'scoped'],
        ['ki-textarea', { default: 'declarative-shadow-dom', scoped: ['ki-textarea'] }],
      ]) {
        let ticks = 0;
        const timer = setInterval(() => ticks++, 1);
        const start = performance.now();
        try {
          const [{ html }, badge] = await Promise.all([
            renderToString('<' + tag + ' label="Notes"></' + tag + '>', {
              fullDocument: false, serializeShadowRoot: mode, removeUnusedStyles: false,
              beforeHydrate: () => new Promise(resolve => setTimeout(resolve, 5)),
            }),
            renderToString('<ki-badge>Ready</ki-badge>', { fullDocument: false }),
          ]);
          assert.match(html, new RegExp('sc-' + tag + '-h'));
          assert.match(badge.html, /Ready/u);
          assert.ok(performance.now() - start < 200, tag + ' exceeded 200 ms');
          assert.ok(ticks > 0, 'timer did not run during scoped rendering');
        } finally {
          clearInterval(timer);
        }
      }
      `,
    ],
    { timeout: 2_000, stdio: 'pipe' },
  );
});

test('S2: independently rendered scoped fragments retain their own nodes after registration', () => {
  const fragments = ['one', 'two'].map((name) =>
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import { renderToString } from ${JSON.stringify(renderer)};
        const result = await renderToString(
          ${JSON.stringify(`<ki-alert><p>Body ${name}</p><a slot="actions" href="/${name}">Link ${name}</a></ki-alert>`)},
          { fullDocument: false, serializeShadowRoot: 'scoped', removeUnusedStyles: false },
        );
        process.stdout.write(result.html);`,
      ],
      { encoding: 'utf8', timeout: 2_000 },
    ),
  );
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
      for (const name of ['document', 'HTMLElement', 'Node', 'CustomEvent', 'Event', 'MutationObserver', 'customElements', 'requestAnimationFrame']) {
        Object.defineProperty(globalThis, name, { value: window[name], configurable: true });
      }
      globalThis.window = window;
      document.body.innerHTML = ${JSON.stringify(fragments.join(''))};
      const hosts = Array.from(document.querySelectorAll('ki-alert'));
      const original = hosts.map(host => ({
        id: host.getAttribute('s-id'),
        body: host.querySelector('p'),
        link: host.querySelector('a'),
      }));
      const { defineCustomElements } = await import(${JSON.stringify(loader)});
      await defineCustomElements();
      await new Promise(resolve => setTimeout(resolve, 50));
      for (const [index, host] of hosts.entries()) {
        const { body, link } = original[index];
        assert.equal(host.hasAttribute('s-id'), false);
        assert.ok(host.querySelector('p') === body, 'authored body stays with its original host');
        assert.ok(host.querySelector('a') === link, 'authored action stays with its original host');
        assert.equal(host.querySelectorAll('a').length, 1);
      }
      assert.equal(new Set(original.map(({ id }) => id)).size, 2);
      await window.happyDOM.close();
      `,
    ],
    { timeout: 5_000, stdio: 'pipe' },
  );
});

test('S14: the SSR subprocess serves another request after a scheduled render failure', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
    import assert from 'node:assert/strict';
    import { renderToString } from ${JSON.stringify(renderer)};
    const options = { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom', removeUnusedStyles: false };
    await assert.rejects(renderToString('<ki-badge>Fail</ki-badge>', {
      ...options,
      beforeHydrate(document) {
        // Force a failure in Stencil's scheduled render, after the request
        // has passed the synchronous beforeHydrate boundary.
        const host = document.querySelector('ki-badge');
        Object.defineProperty(host, 'classList', {
          get() { throw new Error('injected render failure'); },
        });
      },
    }), /injected render failure/u);
    assert.match((await renderToString('<ki-badge>Still serving</ki-badge>', options)).html, /Still serving/u);
  `,
    ],
    { timeout: 10_000, stdio: 'pipe' },
  );
});

test('S14: a scoped authored query keeps nested links and existing attributes distinct', async () => {
  const { renderToString } = await import(renderer);
  const { html } = await renderToString(
    '<ki-link data-ki-ssr-scope="authored"><a href="/docs">Docs</a><span><a href="/nested">Nested</a></span></ki-link>',
    {
      fullDocument: false,
      beforeHydrate(document) {
        const host = document.querySelector('ki-link');
        assert.equal(host.querySelector(':scope > a').getAttribute('href'), '/docs');
        assert.equal(host.querySelectorAll(':scope > a').length, 1);
        assert.equal(host.querySelector(':scope > a[href="/nested"]'), null);
        assert.equal(host.getAttribute('data-ki-ssr-scope'), 'authored');
      },
    },
  );
  assert.match(html, /href="\/docs">Docs<\/a>/u);
  assert.doesNotMatch(html, /data-ki-ssr-scope-x/u);
});

test('S14: matches anchors scope to the element being tested', async () => {
  const { renderToString } = await import(renderer);
  await renderToString('<main><span class="nested">Example</span></main>', {
    beforeHydrate(document) {
      const nested = document.querySelector('.nested');
      assert.equal(nested.matches(':scope.nested'), true);
      assert.equal(nested.matches(':scope .nested'), false);
      assert.equal(nested.hasAttribute('data-ki-ssr-scope'), false);
    },
  });
});

test('S14: the published renderer leaves process state and listeners untouched across requests', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      const state = () => ({
        globals: Reflect.ownKeys(globalThis),
        processKeys: Reflect.ownKeys(process),
        listeners: Object.fromEntries(process.eventNames().map((name) => [name, process.rawListeners(name)])),
        rejectionCount: process.listenerCount('unhandledRejection'),
      });
      const before = state();
      const { renderToString } = await import(${JSON.stringify(renderer)});
      await renderToString('<ki-badge>Ready</ki-badge>');
      const afterSuccess = state();
      assert.equal(afterSuccess.rejectionCount, before.rejectionCount);
      assert.deepEqual(afterSuccess, before);
      await assert.rejects(renderToString('<ki-badge>Fail</ki-badge>', {
        beforeHydrate() { throw new Error('Rejected request'); },
      }), /Rejected request/u);
      assert.match((await renderToString('<ki-badge>Still serving</ki-badge>')).html, /Still serving/u);
      assert.deepEqual(state(), before);
    `,
    ],
    { timeout: 10_000, stdio: 'pipe' },
  );
});

test('S17: the shipped loader adopts dirty native controls before its first render', async () => {
  const { renderToString } = await import(renderer);
  const { html } = await renderToString(
    '<form><ki-checkbox name="updates" value="yes">Updates</ki-checkbox>' +
      '<ki-switch name="notify" checked>Notify</ki-switch>' +
      '<ki-input name="topic" label="Topic" value="Original"></ki-input>' +
      '<ki-radio-group name="region" value="us" label="Region">' +
      '<ki-radio value="us">United States</ki-radio><ki-radio value="eu">Europe</ki-radio>' +
      '</ki-radio-group><ki-select name="locale" label="Locale" value="en">' +
      '<ki-option value="en">English</ki-option><ki-option value="es">Spanish</ki-option>' +
      '</ki-select><ki-rating name="score" label="Score" value="2"></ki-rating></form>',
    { fullDocument: false, serializeShadowRoot: 'scoped' },
  );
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
    for (const name of ['document', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Document', 'ShadowRoot', 'Element', 'Node', 'CustomEvent', 'Event', 'MutationObserver', 'customElements', 'requestAnimationFrame', 'CSSStyleSheet']) {
      Object.defineProperty(globalThis, name, { value: window[name], configurable: true });
    }
    const submissions = new Map();
    window.HTMLElement.prototype.attachInternals = function () {
      return {
        states: new Set(),
        setFormValue: (value) => submissions.set(this, value),
        setValidity(_flags, message) { this.validationMessage = message ?? ''; },
      };
    };
    globalThis.window = window;
    // Happy DOM upgrades the element without enqueueing callbacks for existing
    // observed attributes. Deliver the HTML upgrade reactions before load.
    const define = window.customElements.define.bind(window.customElements);
    window.customElements.define = (tag, constructor) => {
      define(tag, constructor);
      for (const host of document.querySelectorAll(tag)) {
        for (const name of constructor.observedAttributes) {
          if (host.hasAttribute(name)) host.attributeChangedCallback(name, null, host.getAttribute(name));
        }
      }
    };
    try {
      document.body.innerHTML = ${JSON.stringify(html)};
      const checkbox = document.querySelector('ki-checkbox');
      const originalCheck = checkbox.querySelector('input');
      originalCheck.checked = true;
      const toggle = document.querySelector('ki-switch');
      const originalToggle = toggle.querySelector('input');
      originalToggle.checked = false;
      const input = document.querySelector('ki-input');
      const originalText = input.querySelector('input');
      originalText.value = 'Early edit';
      originalText.setSelectionRange(1, 5);
      const group = document.querySelector('ki-radio-group');
      /** The option is in its own former shadow root and can be edited before registration. */
      const radio = group.querySelector('ki-radio[value=eu]');
      const originalRadio = radio.querySelector('input');
      originalRadio.checked = true;
      const select = document.querySelector('ki-select');
      const originalSelect = select.querySelector('select');
      assert.equal(originalSelect.value, 'en');
      originalSelect.value = 'es';
      const rating = document.querySelector('ki-rating');
      const picked = rating.querySelector('input[value="3"]');
      picked.checked = true;
      assert.equal(rating.querySelector('input[value="2"]').checked, false);
      const { defineCustomElements } = await import(${JSON.stringify(loader)});
      await defineCustomElements();
      await window.happyDOM.whenAsyncComplete();
      assert.equal(checkbox.shadowRoot.querySelector('input'), originalCheck);
      assert.equal(originalCheck.checked, true);
      assert.equal(submissions.get(checkbox), 'yes');
      assert.equal(toggle.shadowRoot.querySelector('input'), originalToggle);
      assert.equal(originalToggle.checked, false);
      assert.equal(submissions.get(toggle), null);
      assert.equal(input.shadowRoot.querySelector('input'), originalText);
      assert.equal(originalText.value, 'Early edit');
      assert.deepEqual([originalText.selectionStart, originalText.selectionEnd], [1, 5]);
      assert.equal(submissions.get(input), 'Early edit');
      assert.equal(radio.shadowRoot.querySelector('input'), originalRadio);
      assert.equal(originalRadio.checked, true);
      assert.equal(submissions.get(group), 'eu');
      assert.equal(select.shadowRoot.querySelector('select'), originalSelect);
      assert.equal(originalSelect.value, 'es');
      assert.equal(submissions.get(select), 'es');
      assert.equal(rating.shadowRoot.querySelector('input[value="3"]'), picked);
      assert.equal(picked.checked, true);
      assert.equal(submissions.get(rating), '3');
      rating.formResetCallback();
      await window.happyDOM.whenAsyncComplete();
      assert.equal(rating.shadowRoot.querySelector('input:checked').value, '2');
      assert.equal(submissions.get(rating), '2');
    } finally {
      await window.happyDOM.close();
    }
  `,
    ],
    { encoding: 'utf8', timeout: 10_000 },
  );
});
