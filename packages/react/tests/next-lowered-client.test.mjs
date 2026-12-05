// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';

test('S19: a direct element adopts its state when a bundler lowers fields to assignments', async () => {
  const happyDom = createRequire(import.meta.resolve('vitest')).resolve('happy-dom');
  const { Window } = await import(happyDom);
  const window = new Window({
    url: 'https://example.test/',
    settings: { disableCSSFileLoading: true },
  });
  for (const name of [
    'document',
    'Element',
    'HTMLElement',
    'HTMLDetailsElement',
    'HTMLAnchorElement',
    'Node',
    'CustomEvent',
    'Event',
    'MutationObserver',
    'customElements',
    'requestAnimationFrame',
    'CSSStyleSheet',
    'CSS',
  ]) {
    Object.defineProperty(globalThis, name, { value: window[name], configurable: true });
  }
  globalThis.window = window;
  const entry = import.meta.resolve('@kimen/elements/ki-sources');
  const hooks = registerHooks({
    load(url, context, next) {
      const loaded = next(url, context);
      if (url !== entry) return loaded;
      const { outputText } = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
        compilerOptions: {
          target: ts.ScriptTarget.ES2021,
          module: ts.ModuleKind.ESNext,
          useDefineForClassFields: false,
        },
      });
      assert.match(outputText, /this\.sources = \[\]/u);
      return { ...loaded, source: outputText };
    },
  });
  try {
    window.document.body.innerHTML =
      '<ki-sources><ki-source source-id="sample" title="Evidence" href="/evidence"></ki-source></ki-sources>';
    const { defineCustomElement } = await import(entry);
    defineCustomElement();
    await window.happyDOM.whenAsyncComplete();
    const host = window.document.querySelector('ki-sources');
    const source = host.shadowRoot.querySelector('[part="source"]');
    assert.equal(source.getAttribute('href'), '/evidence');
    assert.equal(source.href, 'https://example.test/evidence');
  } finally {
    hooks.deregister();
    await window.happyDOM.close();
  }
});
