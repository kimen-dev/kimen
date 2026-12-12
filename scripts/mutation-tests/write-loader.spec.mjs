import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it, onTestFinished } from 'vitest';

import { runtimeExportName, writeLoader } from '../../packages/elements/scripts/write-loader.mjs';

const components = [
  { tag: 'ki-button', className: 'KiButton', distModule: './dist/components/ki-button.js' },
  { tag: 'ki-card', className: 'KiCard', distModule: './dist/components/ki-card.js' },
];
const values = [{ name: 'KiButton', replacement: '@kimen/elements/ki-button' }];
const stencilTypes = 'export declare function setNonce(nonce: string): void;\n';

async function fixture(registrationHelper = false, icons = false) {
  const root = await mkdtemp(join(tmpdir(), 'kimen-write-loader-'));
  onTestFinished(() => rm(root, { force: true, recursive: true }));
  await mkdir(join(root, 'dist/components'), { recursive: true });
  await mkdir(join(root, 'loader'));
  const write = (target, contents) => writeFile(join(root, target), contents);
  await Promise.all([
    write('dist/components/index.js', 'export { q as setNonce } from "./stencil-client.js";\n'),
    write('dist/components/stencil-client.js', 'export function q() {}\n'),
    write('dist/components/ki-button.js', 'export class KiButton {}\n'),
    write('dist/components/ki-card.js', 'export class KiCard {}\n'),
    write('loader/index.d.ts', stencilTypes),
  ]);
  return {
    build: () =>
      writeLoader({
        packageRoot: root,
        components,
        values,
        registrationHelper,
        icons,
        registrations: [
          ['button', []],
          ['card', [0]],
        ],
      }),
    read: (target) => readFile(join(root, target), 'utf8'),
    remove: (target) => rm(join(root, target)),
  };
}

describe('write-loader', () => {
  it('takes the nonce binding from the Stencil runtime re-export', () => {
    const barrel = "export { a as getAssetPath, q as setNonce } from './stencil-client.js';";
    expect(runtimeExportName(barrel)).toBe('q');
  });

  it('refuses a nonce binding from a different module', () => {
    expect(() => runtimeExportName('export { q as setNonce } from "./other.js";')).toThrow(
      'does not re-export setNonce from ./stencil-client.js',
    );
  });

  it('accepts a runtime export with its public name', () => {
    expect(runtimeExportName('export {setNonce} from "./stencil-client.js";')).toBe('setNonce');
  });

  it('keeps the loader lazy, with one grouped entry per tag and an independent root facade', async () => {
    const { build, read } = await fixture(true);

    await build();

    const loader = await read('loader/index.js');
    expect(loader).toContain('"ki-button": () => import("./register/ki-button.js")');
    expect(loader).toContain('"ki-card": () => import("./register/ki-card.js")');
    expect(loader).toContain('const groups = [["button",[]],["card",[0]]];');
    expect(loader).toContain('export { closure, load };');
    expect(await read('loader/index.d.ts')).not.toContain('closure');
    await expect(read('loader/modules.js')).rejects.toMatchObject({ code: 'ENOENT' });
    expect(loader).toContain("import('../dist/components/stencil-client.js')");
    expect(loader).toContain('module.q(nonce)');
    expect(await read('loader/register/ki-button.js')).toContain(
      'export { KiButton as default } from "../../dist/components/ki-button.js";',
    );
    expect(await read('dist/index.js')).toContain(
      'export { KiButton } from "./components/ki-button.js";',
    );
    expect(await read('dist/index.js')).not.toContain('KiCard');
  });

  it('keeps the dispatch table private when there is no registration helper', async () => {
    const { build, read } = await fixture();
    await build();
    const loader = await read('loader/index.js');
    expect(loader).toContain('"ki-button": () => import("./register/ki-button.js")');
    expect(loader).not.toContain('export { closure, load };');
  });

  it('retains the Stencil declarations and declares observeRoot once on rebuild', async () => {
    const { build, read } = await fixture();

    await build();
    const first = await read('loader/index.d.ts');
    await build();

    expect(first).toContain(stencilTypes);
    expect(first).toContain('observeRoot(root: ShadowRoot | Element): Promise<void>');
    expect(await read('loader/index.d.ts')).toBe(first);
  });

  it('adds the glyph loader only where the package ships glyph modules', async () => {
    const without = await fixture(true);
    await without.build();
    const plain = await without.read('loader/index.js');
    expect(plain).not.toContain('icons');
    expect(plain).not.toContain('attributeFilter');
    expect(plain).not.toMatch(/ICON_/u);
    await expect(without.read('loader/icons.js')).rejects.toMatchObject({ code: 'ENOENT' });

    const withIcons = await fixture(true, true);
    await withIcons.build();
    const loader = await withIcons.read('loader/index.js');
    expect(loader).not.toMatch(/ICON_/u);
    expect(loader).toContain("import('./icons.js')");
    expect(loader).toContain("attributeFilter: ['name', 'icon-name']");
    expect(loader).toContain("element.localName === 'ki-icon' ? 'name' : 'icon-name'");
    expect(loader).toContain(
      "if (iconNames.size && !excluded.has('ki-icon')) loadIcons(iconNames);",
    );
    expect(loader).toContain("Symbol.for('kimen.icon-loading.v1')");
    expect(await withIcons.read('loader/icons.js')).toContain('export function loadIcons(names)');
  });

  it('imports only kebab-case glyph names, once each, and never rejects', async () => {
    const { build, read } = await fixture(true, true);
    await build();
    const registry = Symbol.for('kimen.icon-registry.v1');
    // The glyph module is a real file beside the loader, so the import is the real one.
    const root = await mkdtemp(join(tmpdir(), 'kimen-loader-icons-'));
    onTestFinished(() => rm(root, { force: true, recursive: true }));
    await mkdir(join(root, 'loader'));
    await mkdir(join(root, 'icons'));
    await writeFile(join(root, 'loader/icons.js'), await read('loader/icons.js'));
    await writeFile(
      join(root, 'icons/loader-spec-glyph.js'),
      "globalThis.loaderSpecImports = [...(globalThis.loaderSpecImports ?? []), 'loader-spec-glyph'];\n",
    );
    await writeFile(
      join(root, 'icons/Loader-Spec-Upper.js'),
      'throw new Error("never imported");\n',
    );
    await writeFile(join(root, 'secret.js'), 'throw new Error("never imported");\n');
    const { loadIcons } = await import(pathToFileURL(join(root, 'loader/icons.js')).href);
    globalThis[registry] = new Map([['loader-spec-registered', '<path />']]);
    await writeFile(
      join(root, 'icons/loader-spec-registered.js'),
      'throw new Error("already registered");\n',
    );

    const names = [
      'loader-spec-glyph',
      'loader-spec-glyph',
      'Loader-Spec-Upper',
      '../secret',
      '../icons/loader-spec-glyph',
      'loader-spec-glyph.js',
      '_registry',
      '',
      'loader-spec-registered',
      'loader-spec-missing',
    ];
    const results = await loadIcons(names);
    await loadIcons(['loader-spec-glyph']);

    const imported = [...(globalThis.loaderSpecImports ?? [])];
    Reflect.deleteProperty(globalThis, registry);
    delete globalThis.loaderSpecImports;
    expect(imported).toEqual(['loader-spec-glyph']);
    expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected']);
  });

  it('stops the build when Stencil omits an inventoried module', async () => {
    const { build, remove } = await fixture();
    await remove('dist/components/ki-card.js');

    await expect(build()).rejects.toThrow('ki-card.js');
  });
});
