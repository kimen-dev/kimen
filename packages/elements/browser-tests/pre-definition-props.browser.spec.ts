import { expect, it } from 'vitest';

import { components } from '../generated/docs.json';
import { upgradeFixtures } from './fixtures/pre-definition-props';

type Definition = () => void;
type Realm = Window & { receiveDefinition: (define: Definition) => void };

// Stencil omits `attr` for property-only props. Also include structured
// inputs with a serialized attribute representation.
const structuredType =
  /\[\]|\b(?:Array|ReadonlyArray|Record)<|\b(?:object|unknown|any)\b|\{\s*(?:\[|\w+\??:)|(?:^|\|\s*)(?:readonly\s+)?\[/u;
const candidates = components
  .map(({ tag, props }) => ({
    tag,
    properties: props
      .filter(
        ({ attr, complexType }) =>
          attr == null ||
          structuredType.test(complexType.resolved.replace(/"(?:\\.|[^"\\])*"/gu, '')),
      )
      .map(({ name }) => name),
  }))
  .filter(({ properties }) => properties.length > 0);

function loadDefinition(realm: Realm, tag: string): Promise<Definition> {
  const script = realm.document.createElement('script');
  script.type = 'module';
  const url = `/kimen-loader-fixture/dist/components/${tag}.js`;
  script.textContent = `import { defineCustomElement } from ${JSON.stringify(url)};
    globalThis.receiveDefinition(defineCustomElement);`;
  return new Promise((resolve, reject) => {
    realm.receiveDefinition = resolve;
    script.addEventListener(
      'error',
      () => {
        reject(new Error(`Could not load ${url}`));
      },
      { once: true },
    );
    realm.document.head.append(script);
  });
}

it.each(candidates)('$tag preserves property writes made before definition', async (entry) => {
  const { tag, properties } = entry;
  const fixtures = upgradeFixtures[tag];
  expect(fixtures, `Add a documented example for ${tag}`).toBeDefined();
  if (!fixtures) return;

  const frame = document.createElement('iframe');
  document.body.append(frame);
  try {
    const realm = frame.contentWindow as Realm;
    const doc = realm.document;
    const hosts = await Promise.all(
      fixtures.map(async (fixture) => {
        const host = doc.createElement(tag);
        const props = await fixture.setup(host);
        Object.assign(host, props);
        doc.body.append(host);
        return { host, props, read: fixture.read, afterMount: fixture.afterMount };
      }),
    );
    const samples = hosts.flatMap(({ props }) => Object.keys(props));
    expect(samples, `Add a valid value for each property of ${tag}`).toEqual(
      expect.arrayContaining(properties),
    );
    for (const companion of new Set(fixtures.flatMap(({ companions }) => companions ?? []))) {
      const defineCompanion = await loadDefinition(realm, companion);
      defineCompanion();
    }
    const define = await loadDefinition(realm, tag);
    expect(realm.customElements.get(tag)).toBeUndefined();

    define();

    const observed = hosts.map(({ host, read }) => {
      const state: { first?: boolean } = {};
      const root = host.shadowRoot;
      if (!read || !root) return { state, observer: undefined };
      const sample = () => {
        if (!root.querySelector(':not(style)')) return;
        observer.disconnect();
        state.first = read(host);
      };
      const observer = new MutationObserver(sample);
      observer.observe(root, { childList: true });
      sample();
      return { state, observer };
    });
    try {
      for (const [index, { host, props, read, afterMount }] of hosts.entries()) {
        expect(host.matches(':defined')).toBe(true);
        for (const name of properties.filter((name) => Object.hasOwn(props, name))) {
          expect.soft(Reflect.get(host, name), `${tag}.${name} after upgrade`).toEqual(props[name]);
        }
        if (read) {
          const first = () => observed[index]?.state.first;
          await expect.poll(first).not.toBeUndefined();
          expect(first(), `${tag} first render with ${Object.keys(props).join(', ')}`).toBe(true);
        }
        if (afterMount) await expect.poll(() => afterMount(host)).toBe(true);
      }
    } finally {
      observed.forEach(({ observer }) => observer?.disconnect());
    }
  } finally {
    frame.remove();
  }
});

it('preserves a detached element through explicit upgrade and later writes', async () => {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  try {
    const realm = frame.contentWindow as Realm;
    const host = realm.document.createElement('ki-terminal');
    const lines = ['before definition'];
    host.lines = lines;
    const define = await loadDefinition(realm, 'ki-terminal');
    expect(realm.customElements.get('ki-terminal')).toBeUndefined();
    define();
    realm.customElements.upgrade(host);
    expect(host.matches(':defined')).toBe(true);
    expect(host.lines).toBe(lines);

    realm.document.body.append(host);
    const output = () => host.shadowRoot?.querySelector('[part="output"]')?.textContent;
    await expect.poll(output).toBe('before definition');
    host.lines = ['after upgrade'];
    await expect.poll(output).toBe('after upgrade');
  } finally {
    frame.remove();
  }
});
