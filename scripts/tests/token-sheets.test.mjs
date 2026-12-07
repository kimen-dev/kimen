// @spec:166-tokens-core-and-component-sheets
//
// The core and per-tag token sheets, read as a consumer receives them: the
// built stylesheets of @kimen/tokens, its package exports, its size gate and
// the generated component documentation. The browser half of the contract
// (computed styles, overrides, themes and modes) lives in
// packages/elements/browser-tests/token-sheets.browser.spec.ts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { readComponentMetadataByTag } from '../../packages/elements/scripts/component-metadata.mjs';
import { MODES, modeValueName } from '../../packages/tokens/scripts/theme-stylesheet.mjs';
import { readBundleSizeBudgets } from '../lib/bundle-size-budget.mjs';
import { buildPublicStylesheetSurface } from '../lib/css-token-surface.mjs';
import { readAnimationSizeBudgets } from '../lib/size-budget-values.mjs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const sheet = (file) => read(`packages/tokens/dist/css/${file}`);
const tokensPackage = JSON.parse(read('packages/tokens/package.json'));
const tags = readdirSync(new URL('packages/elements/src/components/', root), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('ki-'))
  .map((entry) => entry.name)
  .sort();

const COMPONENT_SELECTOR = ':where(:root), :where([data-ki-theme])';
const FULL_SELECTOR = ':root, :where([data-ki-theme])';

/**
 * Every rule of a stylesheet, flattened: the enclosing `@media` prelude (or
 * ''), the selector with its whitespace collapsed, and its custom-property
 * declarations in order (`!important` stays part of the value).
 */
function rules(css) {
  const source = css.replaceAll(/\/\*[\s\S]*?\*\//gu, '');
  const result = [];
  const stack = [];
  let buffer = '';
  let depth = 0;
  for (const character of source) {
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (depth > 0) {
      buffer += character;
      continue;
    }
    if (character === '{') {
      const prelude = buffer.trim().replaceAll(/\s+/gu, ' ');
      buffer = '';
      if (prelude.startsWith('@media')) {
        stack.push({ media: prelude });
      } else {
        const rule = {
          media: stack.findLast((frame) => frame.media)?.media ?? '',
          selector: prelude,
          declarations: new Map(),
        };
        result.push(rule);
        stack.push({ rule });
      }
    } else if (character === ';' || character === '}') {
      const declaration = buffer.trim();
      buffer = '';
      const rule = stack.at(-1)?.rule;
      if (rule !== undefined && declaration !== '') {
        const colon = declaration.indexOf(':');
        rule.declarations.set(
          declaration.slice(0, colon).trim(),
          declaration
            .slice(colon + 1)
            .trim()
            .replaceAll(/\s+/gu, ' '),
        );
      }
      if (character === '}') stack.pop();
    } else {
      buffer += character;
    }
  }
  return result;
}

const customProperties = (css) =>
  new Set(
    rules(css).flatMap(({ declarations }) =>
      [...declarations.keys()].filter((name) => name.startsWith('--')),
    ),
  );
const mainRule = (css, selector) => rules(css).find((rule) => rule.selector === selector);
const references = (value) => [...value.matchAll(/var\((--[a-z0-9_-]+)/gu)].map((m) => m[1]);
// The component token families a sheet carries, by name prefix.
const declaresFamily = (names, prefix) => [...names].some((name) => name.startsWith(prefix));

const full = sheet('tokens.css');
const fullNames = customProperties(full);
const fullMain = mainRule(full, FULL_SELECTOR);

test('S2 every registered tag has its own token sheet, and the core exists', () => {
  assert.ok(tags.length > 100, 'the component inventory was not found');
  const missing = tags.filter(
    (tag) => !existsSync(new URL(`packages/tokens/dist/css/${tag}.css`, root)),
  );
  assert.deepEqual(missing, []);
  assert.ok(existsSync(new URL('packages/tokens/dist/css/core.css', root)));
});

const hasSheetContent = (css) =>
  declaresFamily(customProperties(css), '--ki-') ||
  [...css.matchAll(/\/\*([\s\S]*?)\*\//gu)].some(([, comment]) =>
    /\b(?:tokens?|core)\b/iu.test(comment),
  );

test('S12 every tag stylesheet has token declarations or a comment', () => {
  const missingContent = ['ki-scene', ...tags].filter(
    (tag) => !hasSheetContent(sheet(`${tag}.css`)),
  );
  assert.deepEqual(missingContent, []);
});

test('S12 an empty CSS rule or a blank comment cannot satisfy the tag sheet guard', () => {
  assert.equal(hasSheetContent(':where(:root), :where([data-ki-theme]) {}'), false);
  assert.equal(hasSheetContent('/* */'), false);
});

test('S1 the ki-button sheet declares the button tokens and no other component token', () => {
  const names = customProperties(sheet('ki-button.css'));
  const button = [...fullNames].filter(
    (name) => name.startsWith('--ki-button-') && !name.startsWith('--ki-button-group-'),
  );
  const buttonModeValues = button
    .flatMap((name) => MODES.map((mode) => modeValueName(mode, name)))
    .filter((name) => fullNames.has(name));
  assert.ok(button.length > 100);
  assert.deepEqual([...names].sort(), [...button, ...buttonModeValues].sort());
});

test('S1 the core declares no component token and no foundation', () => {
  const core = sheet('core.css');
  const names = customProperties(core);
  const componentNames = new Set(tags.flatMap((tag) => [...customProperties(sheet(`${tag}.css`))]));
  assert.deepEqual(
    [...names].filter((name) => componentNames.has(name)),
    [],
  );
  assert.deepEqual(
    [...names].filter((name) => name.startsWith('--ki-foundation-')),
    [],
  );
  for (const rule of rules(core)) {
    for (const [name, value] of rule.declarations) {
      for (const reference of references(value)) {
        assert.ok(
          names.has(reference),
          `${name} reads ${reference}, which the core does not declare`,
        );
      }
    }
  }
});

test('S3 the ki-pagination sheet brings the tokens of the components it renders', () => {
  const names = customProperties(sheet('ki-pagination.css'));
  for (const family of [
    '--ki-pagination-',
    '--ki-button-',
    '--ki-icon-button-',
    '--ki-icon-',
    '--ki-counter-',
  ]) {
    assert.ok(declaresFamily(names, family), `ki-pagination's sheet lacks ${family}*`);
  }
  assert.equal(declaresFamily(names, '--ki-alert-'), false);
});

test('S4 the core keeps the full sheet’s colour-scheme contract and selectors', () => {
  const core = rules(sheet('core.css'));
  const fullRules = rules(full);
  assert.deepEqual(
    core.slice(0, 3).map(({ selector, declarations }) => [selector, [...declarations]]),
    fullRules.slice(0, 3).map(({ selector, declarations }) => [selector, [...declarations]]),
  );
  assert.ok(mainRule(sheet('core.css'), FULL_SELECTOR), 'the core has no token root rule');
  assert.deepEqual(
    core.map(({ media, selector }) => `${media} ${selector}`),
    fullRules.map(({ media, selector }) => `${media} ${selector}`),
  );
});

test('S5 a tag sheet declares its tokens at zero specificity', () => {
  for (const tag of tags) {
    const css = sheet(`${tag}.css`);
    const [first] = rules(css);
    if (first === undefined) continue;
    assert.equal(first.media, '', `${tag}: the token rule must come first`);
    assert.equal(first.selector, COMPONENT_SELECTOR, `${tag}: token rule selector`);
  }
});

test('S7 the ki-card sheet re-points its more-contrast tokens as the full sheet does', () => {
  const card = rules(sheet('ki-card.css'));
  const modeRules = (list) =>
    list
      .filter(({ media, selector }) => media !== '' || selector.includes('data-ki-contrast'))
      .map(({ media, selector, declarations }) => [
        `${media} ${selector}`,
        [...declarations].filter(([name]) => name.startsWith('--ki-card-')),
      ])
      .filter(([, declarations]) => declarations.length > 0);
  const expected = modeRules(rules(full));
  assert.ok(expected.length >= 2, 'the full sheet re-points card tokens under more contrast');
  assert.deepEqual(modeRules(card), expected);
});

test('every split declaration carries the expression the full sheet gives it', () => {
  const fullByRule = new Map(
    rules(full).map(({ media, selector, declarations }) => [
      `${media}|${selector === COMPONENT_SELECTOR ? FULL_SELECTOR : selector}`,
      declarations,
    ]),
  );
  for (const file of ['core.css', 'ki-scene.css', ...tags.map((tag) => `${tag}.css`)]) {
    for (const { media, selector, declarations } of rules(sheet(file))) {
      const key = `${media}|${selector === COMPONENT_SELECTOR ? FULL_SELECTOR : selector}`;
      const expected = fullByRule.get(key);
      assert.ok(expected, `${file}: ${key} is not a rule of the full sheet`);
      for (const [name, value] of declarations) {
        assert.equal(value, expected.get(name), `${file}: ${name} under ${key}`);
      }
    }
  }
});

test('S13 the core and the tag sheets together declare every token in the full sheet', () => {
  const split = new Set([
    ...customProperties(sheet('core.css')),
    ...customProperties(sheet('ki-scene.css')),
    ...tags.flatMap((tag) => [...customProperties(sheet(`${tag}.css`))]),
  ]);
  const expected = [...fullNames];
  assert.deepEqual([...split].sort(), expected.sort());
  assert.ok(fullMain.declarations.size > 3000);
});

// The full sheet keeps only the published onmars v1 glass images (spec 062
// S4, until 1.0.0); every other foundation is private, and material3 names
// none, so it reassigns only names the full sheet declares.
test('the full sheet declares the published foundations only, and material3 names none', () => {
  assert.deepEqual([...fullNames].filter((name) => name.startsWith('--ki-foundation-')).sort(), [
    '--ki-foundation-onmars-v1-dialog-bg-image',
    '--ki-foundation-onmars-v1-tooltip-arrow-end',
    '--ki-foundation-onmars-v1-tooltip-arrow-start',
    '--ki-foundation-onmars-v1-tooltip-bg-image',
  ]);
  assert.doesNotMatch(sheet('tokens.material3.css'), /--ki-foundation-/u);
  const undeclared = [...customProperties(sheet('tokens.material3.css'))].filter(
    (name) => !fullNames.has(name),
  );
  assert.deepEqual(undeclared, []);
});

test('S6 material3 reads only tokens the core, the tag sheets and itself declare', () => {
  const material3 = sheet('tokens.material3.css');
  const declared = new Set([
    ...customProperties(sheet('core.css')),
    ...customProperties(sheet('ki-scene.css')),
    ...tags.flatMap((tag) => [...customProperties(sheet(`${tag}.css`))]),
    ...customProperties(material3),
  ]);
  const missing = rules(material3).flatMap(({ declarations }) =>
    [...declarations].flatMap(([name, value]) =>
      references(value)
        .filter((reference) => !declared.has(reference))
        .map((reference) => `${name} -> ${reference}`),
    ),
  );
  assert.deepEqual(missing, []);
});

test('S8 the existing stylesheets keep the surface the public API records', () => {
  const recorded = JSON.parse(read('packages/elements/generated/public-api/index.json')).surface
    .packages['@kimen/tokens'].stylesheets;
  const existing = ['./css', './css/base', './css/material3'];
  const targetOf = (subpath) => tokensPackage.exports[subpath].default;
  const surface = buildPublicStylesheetSurface({
    packageExports: Object.fromEntries(
      existing.map((subpath) => [subpath, { target: targetOf(subpath) }]),
    ),
    stylesheetSources: Object.fromEntries(
      existing.map((subpath) => [
        subpath,
        readFileSync(new URL(targetOf(subpath), new URL('packages/tokens/', root)), 'utf8'),
      ]),
    ),
    publicTokenNames: Object.keys(recorded['./css'].contexts.light),
  });
  for (const subpath of existing) {
    assert.deepEqual(surface[subpath], recorded[subpath], subpath);
  }
});

test('S8 every existing export keeps its key and target, beside the two new ones', () => {
  assert.deepEqual(
    Object.fromEntries(
      ['./css', './css/base', './css/material3', './css/core', './css/ki-*'].map((key) => [
        key,
        tokensPackage.exports[key].default,
      ]),
    ),
    {
      './css': './dist/css/tokens.css',
      './css/base': './dist/css/base.css',
      './css/material3': './dist/css/tokens.material3.css',
      './css/core': './dist/css/core.css',
      './css/ki-*': './dist/css/ki-*.css',
    },
  );
  assert.deepEqual(tokensPackage.sideEffects, ['./css/*.css', './dist/css/*.css']);
});

test('the token size gate refuses a numeric string in the Animation budget source', async (t) => {
  const originalRead = fs.readFileSync;
  const readBudget = t.mock.method(fs, 'readFileSync', (path, ...args) => {
    const contents = originalRead(path, ...args);
    if (!(path instanceof URL) || !path.pathname.endsWith('/animation/size-budgets.json')) {
      return contents;
    }
    const budgets = JSON.parse(contents);
    budgets.sceneSheet.brotli = String(budgets.sceneSheet.brotli);
    return JSON.stringify(budgets);
  });
  syncBuiltinESMExports();
  try {
    const config = new URL('packages/tokens/.size-limit.mjs?invalid-budget', root);
    await assert.rejects(import(config.href), /sceneSheet\.brotli.*positive integer/u);
  } finally {
    readBudget.mock.restore();
    syncBuiltinESMExports();
  }
});

test('the token size gate uses the configured ceilings and page imports', async () => {
  const configPath = fileURLToPath(new URL('packages/tokens/.size-limit.mjs', root));
  const { default: entries } = await import(configPath);
  const limitOf = (name) => entries.find((entry) => entry.name === name)?.limit;
  const metadata = readComponentMetadataByTag(
    fileURLToPath(new URL('packages/elements/src/components/', root)),
  );
  const allowances = new Map(tags.map((tag) => [tag, metadata.get(tag)?.sizeBudget]));
  const { tokenStylesheets, tokenSheets } = readBundleSizeBudgets();
  for (const [artifact, metric] of [
    ['onmars tokens stylesheet', 'onmars'],
    ['material3 tokens stylesheet', 'material3'],
    ['page contract stylesheet', 'base'],
  ]) {
    assert.equal(limitOf(artifact), `${tokenStylesheets[metric]} B`);
  }
  assert.equal(limitOf('native anchor button stylesheet'), `${tokenSheets.anchorButton} B`);
  const { sceneSheet } = readAnimationSizeBudgets();
  assert.equal(limitOf('compact Animation scene sheet'), `${sceneSheet.brotli} B`);
  assert.equal(limitOf('core tokens stylesheet'), `${tokenSheets.core} B`);
  assert.equal(
    limitOf('page with ki-button: core and ki-button sheets'),
    `${tokenSheets.buttonPage} B`,
  );
  assert.equal(
    limitOf('ten-component page: core and their sheets'),
    `${tokenSheets.tenComponentPage} B`,
  );
  const tagEntries = entries.filter((entry) => entry.name.startsWith('tag sheet '));
  assert.deepEqual(
    tagEntries.map((entry) => entry.name),
    tags.map((tag) => `tag sheet ${tag}`),
  );
  assert.ok(allowances.get('ki-markdown')?.tokenTagSheet?.brotli > 0);
  for (const [tag, sizeBudget] of allowances) {
    const limit = tokenSheets.tagSheet + (sizeBudget?.tokenTagSheet?.brotli ?? 0);
    assert.equal(limitOf(`tag sheet ${tag}`), `${limit} B`);
  }
  // A page is measured as one bundle of exactly the sheets it loads.
  const imports = (entryName) => {
    const { path } = entries.find((entry) => entry.name === entryName);
    return [
      ...read(`packages/tokens/${path}`).matchAll(
        /@import url\("\.\.\/dist\/css\/([a-z0-9-]+)\.css"\);/gu,
      ),
    ].map((match) => match[1]);
  };
  assert.deepEqual(imports('page with ki-button: core and ki-button sheets'), [
    'core',
    'ki-button',
  ]);
  assert.deepEqual(imports('ten-component page: core and their sheets'), [
    'core',
    'ki-button',
    'ki-input',
    'ki-select',
    'ki-option',
    'ki-checkbox',
    'ki-dialog',
    'ki-card',
    'ki-tabs',
    'ki-tab',
    'ki-tab-panel',
    'ki-alert',
    'ki-toast',
    'ki-toaster',
    'ki-table',
  ]);
});

test('S10 the three page bundles fit their configured Brotli ceilings', async (t) => {
  const tokensRoot = new URL('packages/tokens/', root);
  const tokenRequire = createRequire(new URL('package.json', tokensRoot));
  const loadTool = (name) => import(pathToFileURL(tokenRequire.resolve(name)).href);
  const [{ default: sizeLimit }, { default: esbuild }, { default: file }, { default: entries }] =
    await Promise.all([
      loadTool('size-limit'),
      loadTool('@size-limit/esbuild'),
      loadTool('@size-limit/file'),
      import(new URL('.size-limit.mjs', tokensRoot).href),
    ]);

  const checks = [
    'core tokens stylesheet',
    'page with ki-button: core and ki-button sheets',
    'ten-component page: core and their sheets',
  ].map((name) => {
    const entry = entries.find((candidate) => candidate.name === name);
    assert.ok(entry, `No size gate entry for ${name}`);
    assert.match(entry.limit, /^\d+ B$/u);
    return {
      ...entry,
      files: [fileURLToPath(new URL(entry.path, tokensRoot))],
      sizeLimit: Number.parseInt(entry.limit, 10),
    };
  });

  // Capture the compressed bytes before Size Limit subtracts its fixed bundler overhead.
  const recordCompressedBytes = {
    name: 'record-compressed-bytes',
    step60(_config, check) {
      check.compressedBytes = check.size;
    },
  };
  await sizeLimit([esbuild, file, recordCompressedBytes], {
    cwd: fileURLToPath(tokensRoot),
    checks,
  });
  for (const { name, compressedBytes, size, sizeLimit: ceiling, passed } of checks) {
    t.diagnostic(
      `${name} weighs ${compressedBytes} B Brotli (${size} B in Size Limit, ${ceiling} B ceiling)`,
    );
    assert.equal(
      passed,
      true,
      `${name} weighs ${size} B and exceeds the configured ceiling of ${ceiling} B`,
    );
  }
});

test('the page-bundle regression rejects a lowered configured ceiling', () => {
  const probe = new URL('fixtures/lower-ten-component-budget.mjs', import.meta.url);
  const env = {
    ...process.env,
    NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import=${probe.href}`].filter(Boolean).join(' '),
  };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(
    process.execPath,
    ['--test', '--test-name-pattern=^S10 ', fileURLToPath(import.meta.url)],
    {
      encoding: 'utf8',
      env,
    },
  );
  assert.ifError(result.error);
  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  assert.match(
    result.stdout + result.stderr,
    /ten-component page[^\n]*exceeds the configured ceiling of 1 B/u,
  );
});

test('S11 each component’s agent documentation names the token sheets it needs', () => {
  for (const tag of tags) {
    const document = read(`packages/elements/llms/${tag}.md`);
    assert.match(document, /^## Token stylesheets$/mu, tag);
    assert.ok(document.includes('`@kimen/tokens/css/core`'), `${tag} names the core`);
    assert.ok(document.includes(`\`@kimen/tokens/css/${tag}\``), `${tag} names its own sheet`);
  }
});

test('S11 each component’s site page names the token sheets it needs', () => {
  const api = read('site/docs/src/components/CemApi.astro');
  assert.match(api, /@kimen\/tokens\/css\/core/u);
  assert.match(api, /@kimen\/tokens\/css\/\$\{tag\}/u);
});

test('S13 a tag that borrows a Button token does not ship the Button family', () => {
  const css = sheet('ki-time-input.css');
  assert.match(css, /--ki-button-xs-radius:/u);
  assert.doesNotMatch(css, /--ki-button-xl-height:/u);
});
