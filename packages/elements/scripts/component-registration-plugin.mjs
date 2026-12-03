import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
// The inventory belongs to the repository gates, outside the package graph.
const inventoryModule = new URL('../../../scripts/lib/component-inventory.mjs', import.meta.url)
  .href;
const registrations = 'virtual:kimen-component-registrations';
const fixtures = 'virtual:kimen-component-fixtures';
const animationDocs = 'virtual:kimen-animation-docs';
const exampleContracts = 'virtual:kimen-doc-example-contracts';

/** Emit static per-component imports for the browser gate and the docs demos. */
export function componentRegistrationPlugin({
  workspaceRoot = repositoryRoot,
  usePackageExports = false,
  includeAnimation = false,
} = {}) {
  return {
    name: 'kimen-component-registration',
    /** @param {string} id */
    resolveId(id) {
      if (includeAnimation && (id === animationDocs || id === exampleContracts)) return `\0${id}`;
      return id === registrations || id === fixtures ? `\0${id}` : null;
    },
    /** @param {string} id */
    async load(id) {
      if (id === `\0${exampleContracts}`) {
        const inventory = await Promise.all(
          ['elements', 'animation'].map(async (packageName) => {
            const path = resolve(
              workspaceRoot,
              'packages',
              packageName,
              'generated/custom-elements.json',
            );
            this.addWatchFile(path);
            const { modules } = JSON.parse(await readFile(path, 'utf8'));
            return modules.flatMap(({ declarations }) =>
              declarations
                .filter(({ tagName }) => tagName)
                .map(({ tagName, attributes, slots }) => [
                  tagName,
                  {
                    packageName,
                    attributes: (attributes ?? []).map(({ name }) => name),
                    slots: (slots ?? []).map(({ name }) => name),
                  },
                ]),
            );
          }),
        );
        return `export default new Map(${JSON.stringify(inventory.flat())});`;
      }
      if (id === `\0${animationDocs}`) {
        // Keep this test-only import out of the Nx package build graph.
        const path = resolve(workspaceRoot, 'packages/animation/generated/docs.json');
        return `export { default } from ${JSON.stringify(path)};`;
      }
      if (id !== `\0${registrations}` && id !== `\0${fixtures}`) return null;

      // The mutation config also loads this plugin from a CommonJS bundle.
      const { discoverComponents } = await import(inventoryModule);
      const components = (await discoverComponents({ workspaceRoot })).map((entry) => ({
        ...entry,
        packageName: 'elements',
        tokenSheet: entry.tag,
      }));
      if (includeAnimation) {
        const { animationInventory } = await import(
          new URL('../../animation/scripts/inventory.mjs', import.meta.url).href
        );
        for (const scene of await animationInventory()) {
          components.push({
            ...scene,
            packageName: 'animation',
            tokenSheet: 'ki-scene',
            sourceModule: resolve(scene.directory, `${scene.tag}.tsx`),
          });
        }
      }
      if (id === `\0${fixtures}`) {
        const imports = components.map(({ sourceModule }, index) => {
          const gallery = resolve(workspaceRoot, dirname(sourceModule), 'gallery.ts');
          return `import gallery${index} from ${JSON.stringify(gallery)};`;
        });
        const entries = components.map(({ tag, metadata }, index) => {
          const { barePage, pointer, visual } = metadata;
          const material3Dark = visual?.material3Dark === true;
          return `${JSON.stringify(tag)}: { gallery: gallery${index}, barePage: ${JSON.stringify(barePage)}, pointer: ${JSON.stringify(pointer)}, material3Dark: ${material3Dark} }`;
        });
        return [...imports, `export const componentFixtures = { ${entries.join(',\n')} };`].join(
          '\n',
        );
      }

      const imports = components.map(({ tag, distModule, packageName }, index) => {
        const specifier =
          usePackageExports && packageName === 'elements'
            ? `@kimen/${packageName}/${tag}`
            : resolve(workspaceRoot, 'packages', packageName, distModule);
        return `import { defineCustomElement as define${index} } from ${JSON.stringify(specifier)};`;
      });
      const definitions = components.map(
        ({ tag }, index) => `[${JSON.stringify(tag)}, define${index}]`,
      );
      return [
        ...imports,
        `const registrations = [${definitions.join(',\n')}];`,
        `export const componentEntries = ${JSON.stringify(
          components.map(({ tag, packageName, tokenSheet }) => ({ tag, packageName, tokenSheet })),
        )};`,
        'export const componentTags = componentEntries.map(({ tag }) => tag);',
        'export function defineAllComponents() {',
        '  for (const [tag, define] of registrations) {',
        '    define();',
        '    if (!customElements.get(tag)) throw new Error(`Built component did not register ${tag}`);',
        '  }',
        '}',
      ].join('\n');
    },
  };
}
