// @spec:018-project-integrity-hardening#S6
import { glob, readFile, realpath, stat } from 'node:fs/promises';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

import { visualGalleryThemes } from '../../packages/elements/browser-tests/visual/theme-matrix.ts';
import { RELEASE_BROWSER_ENGINES } from '../release/compose-gate-evidence.mjs';

const visualSpec = /^(.+)\.visual(?:\.dark)?\.browser\.spec\.ts$/u;
const namedGalleryRunners = new Map([
  ['runAnchorButtonGallery', 'anchor-button'],
  ['runNativeControlGallery', 'native-controls'],
]);

function comparisonNames(path, source) {
  const defaultName = visualSpec.exec(basename(path))[1];
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const names = new Set();
  function addComparisons(name, schemes) {
    if (!schemes.length || schemes.some((scheme) => scheme !== 'light' && scheme !== 'dark')) {
      throw new Error(`${path}: could not count visual gallery schemes`);
    }
    for (const scheme of schemes) {
      for (const theme of visualGalleryThemes(name, scheme)) {
        const screenshot = `${name}-${theme}-${scheme}-gallery`;
        if (names.has(screenshot)) throw new Error(`${path}: duplicate comparison ${screenshot}`);
        names.add(screenshot);
      }
    }
  }
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const name = namedGalleryRunners.get(node.expression.getText(file));
      if (name) {
        const [scheme] = node.arguments;
        addComparisons(name, scheme && ts.isStringLiteral(scheme) ? [scheme.text] : []);
      }
    }
    if (ts.isCallExpression(node) && node.expression.getText(file) === 'runVisualSuite') {
      const [options] = node.arguments;
      if (!options || !ts.isObjectLiteralExpression(options)) {
        throw new Error(`${path}: visual suite needs an options object`);
      }
      const identity = options.properties.find(({ name }) =>
        ['name', 'component'].includes(name?.getText(file)),
      );
      const name =
        identity && ts.isPropertyAssignment(identity) && ts.isStringLiteral(identity.initializer)
          ? identity.initializer.text
          : defaultName;
      const property = options.properties.find(({ name }) => name?.getText(file) === 'scheme');
      const schemes = [];
      if (
        property &&
        ts.isPropertyAssignment(property) &&
        ts.isStringLiteral(property.initializer)
      ) {
        schemes.push(property.initializer.text);
      } else if (property && ts.isShorthandPropertyAssignment(property)) {
        const statement = node.parent.parent.parent;
        if (ts.isForOfStatement(statement) && ts.isVariableDeclarationList(statement.initializer)) {
          const [declaration] = statement.initializer.declarations;
          const values = ts.isAsExpression(statement.expression)
            ? statement.expression.expression
            : statement.expression;
          if (declaration?.name.getText(file) === 'scheme' && ts.isArrayLiteralExpression(values)) {
            schemes.push(
              ...values.elements.map((value) => ts.isStringLiteral(value) && value.text),
            );
          }
        }
      }
      addComparisons(name, schemes);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  if (!names.size) throw new Error(`${path}: no visual comparisons declared`);
  return [...names];
}

export async function discoverVisualComparisons(workspace) {
  const root = await realpath(workspace);
  const inventory = new Map();
  for (const scope of ['elements', 'animation']) {
    const browser = `packages/${scope}/browser-tests`;
    const directories =
      scope === 'elements' ? [browser, 'packages/elements/src/components'] : [browser];
    for await (const path of glob(
      directories.map((directory) => `${directory}/**/*.visual*.browser.spec.ts`),
      {
        cwd: root,
        exclude: ['**/__screenshots__/**'],
      },
    )) {
      const physical = await realpath(join(root, path));
      inventory.set(relative(root, physical), {
        scope,
        directory: join(root, browser, '__screenshots__', basename(physical)),
        names: comparisonNames(physical, await readFile(physical, 'utf8')),
      });
    }
  }
  return inventory;
}

export async function checkVisualComparisons({ inventory, receipts, engine, shard }) {
  const [index, count] = shard.split('/').map(Number);
  const discovered = new Map();
  const failures = [];
  for (const { spec, name, status } of receipts) {
    const planned = inventory.get(spec);
    if (!planned?.names.includes(name) || (planned.scope === 'animation' && index !== count)) {
      failures.push(`${spec}/${name}: unexpected ${engine} comparison`);
      continue;
    }
    const compared = discovered.get(spec) ?? new Map();
    if (compared.has(name)) failures.push(`${spec}/${name}: duplicate ${engine} comparison`);
    compared.set(name, status);
    discovered.set(spec, compared);
  }
  const lines = [];
  for (const scope of ['elements', 'animation']) {
    const plans = [...inventory].filter(([, plan]) => plan.scope === scope);
    const total = plans.reduce((sum, [, plan]) => sum + plan.names.length, 0);
    if (!total) failures.push(`${scope}: visual comparison plan not run (no specs)`);
    lines.push(`browser\trelease-visual-plan:${scope}:${String(total)}\tgreen\n`);
    for (const [spec, { directory, names }] of plans) {
      // An entire file may belong to another Elements shard. The composer
      // checks every file ran exactly once across the engine's full set.
      const compared = discovered.get(spec);
      const requiredHere = scope === 'animation' ? index === count : count === 1;
      for (const name of names) {
        const baseline = join(directory, `${name}-${engine}-linux.png`);
        if (!(await stat(baseline, { throwIfNoEntry: false }))?.isFile()) {
          failures.push(`${spec}/${basename(baseline)}: not run (missing baseline)`);
        } else if ((requiredHere || compared) && compared?.get(name) !== 'passed') {
          failures.push(
            `${spec}/${name}: ${engine} comparison ${compared?.get(name) === 'failed' ? 'failed' : 'not run'}`,
          );
        }
      }
      if (compared)
        lines.push(
          `browser\trelease-visual-spec:${scope}/${basename(spec)}:${String(compared.size)}\tgreen\n`,
        );
    }
  }
  if (failures.length) throw new Error(failures.join('\n'));
  return lines.join('');
}

const invoked = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (invoked) {
  try {
    const [, , engine, shard, file] = process.argv;
    if (!RELEASE_BROWSER_ENGINES.includes(engine) || !shard || !file) {
      throw new Error('usage: check-release-visual-evidence.mjs <engine> <shard> <receipts>');
    }
    const inventory = await discoverVisualComparisons(process.cwd());
    const receipts = (await readFile(file, 'utf8')).split('\n').filter(Boolean).map(JSON.parse);
    process.stdout.write(await checkVisualComparisons({ inventory, receipts, engine, shard }));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
