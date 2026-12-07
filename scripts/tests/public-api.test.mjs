// @spec:018-project-integrity-hardening#S10
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';

import { canonicalJsonSha256 } from '../lib/canonical-json.mjs';
import { assemblePublicApiSnapshot, splitPublicApiSnapshot } from '../lib/public-api-storage.mjs';
import {
  readPublishedApiRelease,
  readPublishedElementsNamespaces,
} from '../lib/published-elements-namespaces.mjs';

const subjectUrl = new URL('../lib/public-api.mjs', import.meta.url);
const elementsPackage = '@kimen/elements';
const tokensPackage = '@kimen/tokens';

async function loadSubject() {
  let subject;
  try {
    subject = await import(subjectUrl.href);
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND') {
      assert.fail('T051 RED: scripts/lib/public-api.mjs is not implemented');
    }
    throw error;
  }

  assert.equal(
    typeof subject.createPublicApiSnapshot,
    'function',
    'createPublicApiSnapshot export is required',
  );
  assert.equal(
    typeof subject.classifyPublicApiChange,
    'function',
    'classifyPublicApiChange export is required',
  );
  assert.equal(
    typeof subject.evaluatePublicApiChange,
    'function',
    'evaluatePublicApiChange export is required',
  );
  return subject;
}

const clone = (value) => JSON.parse(JSON.stringify(value));

const publicFacet = (overrides = {}) => ({
  type: "'neutral' | 'danger'",
  default: 'neutral',
  required: false,
  description: 'Visual intent of the control.',
  deprecatedSince: null,
  replacement: null,
  ...overrides,
});

const publicExport = (target, overrides = {}) => ({
  target,
  deprecatedSince: null,
  replacement: null,
  ...overrides,
});

const legacyRootSymbol = (tag) => ({
  target: `./dist/components/${tag}.js`,
  deprecatedSince: '1.1.0',
  replacement: `${elementsPackage}/${tag}`,
});

function aSurface(overrides = {}) {
  return {
    packages: {
      [elementsPackage]: {
        version: overrides.elementsVersion ?? '1.2.0',
        exports: {
          '.': publicExport('./dist/index.js'),
          './ki-button': publicExport('./dist/components/ki-button.js'),
          './ki-dialog': publicExport('./dist/components/ki-dialog.js'),
        },
        components: {
          'ki-button': {
            properties: {
              variant: publicFacet(),
            },
            attributes: {
              variant: publicFacet(),
            },
            events: {},
            methods: {},
            slots: {},
            parts: {},
            cssProperties: {
              '--ki-button-bg': {
                type: 'color',
                description: 'Background color of the button.',
                deprecatedSince: null,
                replacement: null,
              },
            },
          },
        },
        rootSymbols: {
          KiButton: legacyRootSymbol('ki-button'),
          KiDialog: legacyRootSymbol('ki-dialog'),
        },
      },
      [tokensPackage]: {
        version: overrides.tokensVersion ?? '1.2.0',
        exports: {
          '.': publicExport('./dist/index.js'),
          './css/onmars-light.css': publicExport('./dist/css/onmars-light.css'),
        },
        tokens: {
          '--ki-text-base': {
            type: 'color',
            description: 'Default foreground color.',
            deprecatedSince: null,
            replacement: null,
          },
        },
      },
    },
    browserBaseline: overrides.browserBaseline ?? ['chromium', 'firefox', 'webkit'],
  };
}

function aDeclaration(baseline, candidate, overrides = {}) {
  return {
    schemaVersion: 1,
    packages: [elementsPackage],
    baselineVersion: baseline.surface.packages[elementsPackage].version,
    baselineSha256: baseline.surfaceSha256,
    candidateSha256: candidate.surfaceSha256,
    release: 'major',
    reason: 'Exercise the compatibility contract.',
    ...overrides,
  };
}

function aFirstReleaseDeclaration(candidate, overrides = {}) {
  return {
    schemaVersion: 1,
    firstRelease: true,
    packages: [elementsPackage, tokensPackage],
    baselineVersion: null,
    baselineSha256: null,
    candidateSha256: candidate.surfaceSha256,
    release: 'minor',
    reason: 'Declare the initial 0.1.0 public surface explicitly.',
    ...overrides,
  };
}

function addStylesheetSurface(surface, values) {
  surface.packages[tokensPackage].stylesheets = {
    './css/onmars-light.css': {
      target: './dist/css/onmars-light.css',
      contexts: {
        light: { ...values.light },
        dark: { ...values.dark },
      },
    },
  };
  return surface;
}

test('[S10] canonical snapshots sort set-like data and hash only the normalized surface', async () => {
  const { createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface();
  const reordered = clone(surface);
  reordered.browserBaseline.reverse();
  reordered.packages = {
    [tokensPackage]: reordered.packages[tokensPackage],
    [elementsPackage]: reordered.packages[elementsPackage],
  };
  reordered.packages[elementsPackage].rootSymbols = {
    KiDialog: reordered.packages[elementsPackage].rootSymbols.KiDialog,
    KiButton: reordered.packages[elementsPackage].rootSymbols.KiButton,
  };

  const snapshot = createPublicApiSnapshot(surface);
  const reorderedSnapshot = createPublicApiSnapshot(reordered);

  assert.equal(snapshot.schemaVersion, 1);
  assert.deepEqual(snapshot, reorderedSnapshot);
  assert.deepEqual(snapshot.surface.browserBaseline, ['chromium', 'firefox', 'webkit']);
  assert.deepEqual(Object.keys(snapshot.surface.packages), [elementsPackage, tokensPackage]);
  assert.equal(snapshot.surfaceSha256, canonicalJsonSha256(snapshot.surface));
  assert.match(snapshot.surfaceSha256, /^[0-9a-f]{64}$/);
});

test('adding declarations to a stylesheet is MINOR and removing them is MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface();
  const sheet = './css/onmars-light.css';
  const stylesheetModule = {
    target: './dist/css/onmars-light.css',
    declaration: null,
    symbols: {},
  };
  surface.packages[tokensPackage].modules = { [sheet]: stylesheetModule };
  const baseline = createPublicApiSnapshot(surface);
  stylesheetModule.declaration = './css/css.d.ts';
  const candidate = createPublicApiSnapshot(surface);

  assert.equal(classifyPublicApiChange({ baseline, candidate }).release, 'minor');
  assert.equal(
    classifyPublicApiChange({ baseline: candidate, candidate: baseline }).release,
    'major',
  );
});

test('anchor button attribute additions are MINOR and removals or renames are MAJOR', async () => {
  const {
    classifyPublicApiChange,
    createPublicApiDeclaration,
    createPublicApiSnapshot,
    evaluatePublicApiChange,
  } = await loadSubject();
  const surface = aSurface();
  const sheet = './css/anchor-button';
  const target = './dist/css/anchor-button.css';
  const tokens = surface.packages[tokensPackage];
  tokens.exports[sheet] = publicExport(target);
  tokens.exports['./css/base'] = publicExport('./dist/css/base.css');
  const contract = { target, anchorButton: true };
  tokens.stylesheets = {
    [sheet]: contract,
    './css/base': { target: './dist/css/base.css', pageContract: true },
  };
  const legacy = createPublicApiSnapshot(surface);
  contract.attributeValues = {
    'data-ki-button': ['primary', 'secondary'],
    'data-ki-size': ['md'],
    'data-ki-tone': ['neutral'],
  };
  const baseline = createPublicApiSnapshot(surface);
  const classify = (before, after) =>
    classifyPublicApiChange({ baseline: before, candidate: after }).release;
  assert.equal(classify(legacy, baseline), 'minor');

  contract.nativeButton = true;
  const withButton = createPublicApiSnapshot(surface);
  assert.equal(classify(baseline, withButton), 'minor');
  assert.equal(classify(withButton, baseline), 'major');
  delete contract.nativeButton;

  contract.attributeValues['data-ki-tone'].push('success');
  const added = createPublicApiSnapshot(surface);
  assert.equal(classify(baseline, added), 'minor');
  assert.equal(classify(added, baseline), 'major');
  const declaration = createPublicApiDeclaration({
    baseline,
    candidate: added,
    release: 'minor',
    reason: 'Publish an additional anchor button tone.',
  });
  assert.equal(
    evaluatePublicApiChange({ baseline, candidate: added, declarations: [declaration] }).decision,
    'passed',
  );

  contract.attributeValues['data-ki-tone'] = ['neutral'];
  contract.attributeValues['data-ki-size'] = ['medium'];
  assert.equal(classify(baseline, createPublicApiSnapshot(surface)), 'major');
});

test('native control opt-in attributes are public even without an enumerated value', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface();
  const sheet = './css/native-fields';
  const target = './css/native-fields.css';
  const tokens = surface.packages[tokensPackage];
  tokens.exports[sheet] = publicExport(target);
  const contract = { target, nativeControls: true, attributeValues: { 'data-ki-input': [] } };
  tokens.stylesheets = { [sheet]: contract };
  const baseline = createPublicApiSnapshot(surface);
  contract.attributeValues['data-ki-field'] = [];
  const candidate = createPublicApiSnapshot(surface);
  assert.equal(classifyPublicApiChange({ baseline, candidate }).release, 'minor');
  assert.equal(
    classifyPublicApiChange({ baseline: candidate, candidate: baseline }).release,
    'major',
  );
});

test('[S10] a description-only delta is PATCH', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[elementsPackage].components[
    'ki-button'
  ].properties.variant.description = 'Visual intent of the button control.';
  const candidate = createPublicApiSnapshot(candidateSurface);

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'patch');
});

test('[S10] a new optional public property is MINOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[elementsPackage].components['ki-button'].properties.tone = publicFacet({
    type: "'solid' | 'quiet'",
    default: 'solid',
    description: 'Visual prominence of the button.',
  });
  const candidate = createPublicApiSnapshot(candidateSurface);

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'minor');
});

test('[S10] an optional public property becoming required is MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant.required =
    true;
  const candidate = createPublicApiSnapshot(candidateSurface);

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'major');
});

test('[S10] narrowing a public type is MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant.type =
    "'neutral'";
  const candidate = createPublicApiSnapshot(candidateSurface);

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'major');
});

test('[S10] changing a public default is MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant.default =
    'danger';
  const candidate = createPublicApiSnapshot(candidateSurface);

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'major');
});

test('[S10] removing a public property is MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  delete candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant;
  const candidate = createPublicApiSnapshot(candidateSurface);

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'major');
});

test('[S10] reducing the supported browser baseline is MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(aSurface({ browserBaseline: ['chromium', 'firefox'] }));

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'major');
  assert.equal(
    result.changes.find(({ path }) => path === 'browserBaseline.webkit')?.packageName,
    elementsPackage,
  );
});

test('[S10] an additive effective CSS token is MINOR and belongs to the token package', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baselineSurface = addStylesheetSurface(aSurface(), {
    light: { '--ki-text-base': '#111111' },
    dark: { '--ki-text-base': '#eeeeee' },
  });
  const candidateSurface = addStylesheetSurface(aSurface(), {
    light: { '--ki-text-base': '#111111', '--ki-text-new': '#222222' },
    dark: { '--ki-text-base': '#eeeeee', '--ki-text-new': '#dddddd' },
  });
  const result = classifyPublicApiChange({
    baseline: createPublicApiSnapshot(baselineSurface),
    candidate: createPublicApiSnapshot(candidateSurface),
  });

  assert.equal(result.release, 'minor');
  assert.ok(
    result.changes
      .filter(({ path }) => path.includes('--ki-text-new'))
      .every(({ packageName }) => packageName === tokensPackage),
  );
});

test('[S10] changing an effective CSS token value is MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baselineSurface = addStylesheetSurface(aSurface(), {
    light: { '--ki-text-base': '#111111' },
    dark: { '--ki-text-base': '#eeeeee' },
  });
  const candidateSurface = addStylesheetSurface(aSurface(), {
    light: { '--ki-text-base': '#111111' },
    dark: { '--ki-text-base': '#dddddd' },
  });

  assert.equal(
    classifyPublicApiChange({
      baseline: createPublicApiSnapshot(baselineSurface),
      candidate: createPublicApiSnapshot(candidateSurface),
    }).release,
    'major',
  );
});

test('[S10] a declared API change cannot unset a resolved public CSS token', async () => {
  const { createPublicApiDeclaration, createPublicApiSnapshot, evaluatePublicApiChange } =
    await loadSubject();
  const baseline = createPublicApiSnapshot(
    addStylesheetSurface(aSurface(), {
      light: {
        '--ki-text-base': '#111111',
        '--ki-optional-start': 'initial',
        '--ki-optional-end': 'initial',
      },
      dark: { '--ki-text-base': '#eeeeee' },
    }),
  );
  for (const value of ['initial', 'unset', 'inherit', 'revert', 'revert-layer']) {
    const candidateSurface = clone(baseline.surface);
    candidateSurface.packages[tokensPackage].stylesheets['./css/onmars-light.css'].contexts.light[
      '--ki-text-base'
    ] = value;
    const candidate = createPublicApiSnapshot(candidateSurface);
    const declaration = createPublicApiDeclaration({
      baseline,
      candidate,
      release: 'major',
      reason: 'Remove the default text colour.',
    });
    const result = evaluatePublicApiChange({ baseline, candidate, declarations: [declaration] });
    assert.equal(result.decision, 'blocked', value);
    assert.deepEqual(result.reasons, [
      'packages.@kimen/tokens.stylesheets../css/onmars-light.css.contexts.light.--ki-text-base must retain a resolved value',
    ]);
  }
  assert.equal(evaluatePublicApiChange({ baseline, candidate: baseline }).decision, 'passed');
});

test('[S10] internal token type/default representation does not override published CSS', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baselineSurface = addStylesheetSurface(aSurface(), {
    light: { '--ki-text-base': '#111111' },
    dark: { '--ki-text-base': '#eeeeee' },
  });
  const candidateSurface = clone(baselineSurface);
  candidateSurface.packages[tokensPackage].tokens['--ki-text-base'].type = 'shadow';
  candidateSurface.packages[tokensPackage].tokens['--ki-text-base'].default = {
    color: '#111111',
  };

  assert.equal(
    classifyPublicApiChange({
      baseline: createPublicApiSnapshot(baselineSurface),
      candidate: createPublicApiSnapshot(candidateSurface),
    }).release,
    'patch',
  );
});

test('[S10] an unknown global delta is unowned and blocks without package attribution', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.futureGlobalContract = { enabled: true };
  const candidate = createPublicApiSnapshot(candidateSurface);
  const result = evaluatePublicApiChange({ baseline, candidate, declaration: null });

  assert.equal(result.decision, 'blocked');
  assert.equal(
    result.changes.find(({ path }) => path === 'surface.futureGlobalContract')?.packageName,
    null,
  );
  assert.match(result.reasons.join('\n'), /unknown global|unowned/iu);
});

test('[S10] a no-op declaration is rejected because no package changed', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(aSurface());

  assert.throws(
    () =>
      evaluatePublicApiChange({
        baseline,
        candidate,
        declaration: aDeclaration(baseline, candidate),
      }),
    /packages.*exactly|no package|no-op/iu,
  );
});

test('[S10] an unknown public-surface delta fails closed as MAJOR', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = clone(baseline);
  candidate.surface.packages[elementsPackage].components['ki-button'].futureFacets = {
    teleportTarget: { description: 'A facet from a newer snapshot grammar.' },
  };
  candidate.surfaceSha256 = canonicalJsonSha256(candidate.surface);

  const result = classifyPublicApiChange({ baseline, candidate });

  assert.equal(result.release, 'major');
});

test('[S10] snapshot comparison rejects a stale baseline digest', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  baseline.surface.packages[elementsPackage].components[
    'ki-button'
  ].properties.variant.description = 'Tampered after hashing.';
  const candidate = createPublicApiSnapshot(aSurface());

  assert.throws(
    () => classifyPublicApiChange({ baseline, candidate }),
    /baseline.*(?:digest|surfaceSha256)/i,
  );
});

test('[S10] snapshot comparison rejects a stale candidate digest', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(aSurface());
  candidate.surface.browserBaseline = ['chromium'];

  assert.throws(
    () => classifyPublicApiChange({ baseline, candidate }),
    /candidate.*(?:digest|surfaceSha256)/i,
  );
});

test('[S10] a declaration bound to an older baseline digest is stale', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(aSurface());
  const declaration = aDeclaration(baseline, candidate, {
    baselineSha256: 'a'.repeat(64),
  });

  assert.throws(
    () => evaluatePublicApiChange({ baseline, candidate, declaration }),
    /baseline.*digest/i,
  );
});

test('[S10] a declaration bound to an older candidate digest is stale', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(aSurface());
  const declaration = aDeclaration(baseline, candidate, {
    candidateSha256: 'b'.repeat(64),
  });

  assert.throws(
    () => evaluatePublicApiChange({ baseline, candidate, declaration }),
    /candidate.*digest/i,
  );
});

test('[S10] a declaration must name exactly the packages whose public surface changed', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[tokensPackage].tokens['--ki-text-base'].description =
    'Changed token documentation.';
  const candidate = createPublicApiSnapshot(candidateSurface);
  const declaration = aDeclaration(baseline, candidate, { packages: [elementsPackage] });

  assert.throws(
    () => evaluatePublicApiChange({ baseline, candidate, declaration }),
    /packages.*@kimen\/tokens|@kimen\/tokens.*packages/iu,
  );
});

test('[S10] a declaration naming another baseline version is stale', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(aSurface());
  const declaration = aDeclaration(baseline, candidate, {
    baselineVersion: '1.1.0',
  });

  assert.throws(
    () => evaluatePublicApiChange({ baseline, candidate, declaration }),
    /baseline.*version/i,
  );
});

test('[S10] a missing baseline fails unless the declaration is explicitly first-release', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const candidate = createPublicApiSnapshot(aSurface({ elementsVersion: '0.1.0' }));

  assert.throws(
    () => evaluatePublicApiChange({ baseline: null, candidate, declaration: null }),
    /baseline.*first.release|first.release.*baseline/i,
  );
});

test('[S10] an exact explicit first-release declaration is accepted as MINOR', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const candidate = createPublicApiSnapshot(
    aSurface({ elementsVersion: '0.1.0', tokensVersion: '0.1.0' }),
  );
  const declaration = aFirstReleaseDeclaration(candidate);

  const result = evaluatePublicApiChange({ baseline: null, candidate, declaration });

  assert.equal(result.release, 'minor');
  assert.equal(result.decision, 'passed');
});

test('[S10] declaring less than the actual release class blocks the candidate', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[elementsPackage].components['ki-button'].properties.tone = publicFacet({
    type: "'solid' | 'quiet'",
    default: 'solid',
    description: 'Visual prominence of the button.',
  });
  const candidate = createPublicApiSnapshot(candidateSurface);
  const declaration = aDeclaration(baseline, candidate, { release: 'patch' });

  const result = evaluatePublicApiChange({ baseline, candidate, declaration });

  assert.equal(result.release, 'minor');
  assert.equal(result.decision, 'blocked');
});

test('[S10] an undeclared breaking removal is blocked', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface({ elementsVersion: '2.0.0' });
  delete candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant;
  const candidate = createPublicApiSnapshot(candidateSurface);

  const result = evaluatePublicApiChange({ baseline, candidate, declaration: null });

  assert.equal(result.release, 'major');
  assert.equal(result.decision, 'blocked');
});

test('[S10] a declared removal passes after deprecation and replacement shipped one prior MINOR', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baselineSurface = aSurface();
  baselineSurface.packages[elementsPackage].components[
    'ki-button'
  ].properties.variant.deprecatedSince = '1.1.0';
  baselineSurface.packages[elementsPackage].components['ki-button'].properties.variant.replacement =
    'tone';
  const candidateSurface = aSurface({ elementsVersion: '2.0.0' });
  delete candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant;
  const baseline = createPublicApiSnapshot(baselineSurface);
  const candidate = createPublicApiSnapshot(candidateSurface);
  const declaration = aDeclaration(baseline, candidate);

  const result = evaluatePublicApiChange({ baseline, candidate, declaration });

  assert.equal(result.release, 'major');
  assert.equal(result.decision, 'passed');
});

test('[S10] a same-version deprecation is too recent for removal', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baselineSurface = aSurface();
  baselineSurface.packages[elementsPackage].components[
    'ki-button'
  ].properties.variant.deprecatedSince = '1.2.0';
  baselineSurface.packages[elementsPackage].components['ki-button'].properties.variant.replacement =
    'tone';
  const candidateSurface = aSurface({ elementsVersion: '2.0.0' });
  delete candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant;
  const baseline = createPublicApiSnapshot(baselineSurface);
  const candidate = createPublicApiSnapshot(candidateSurface);
  const declaration = aDeclaration(baseline, candidate);

  const result = evaluatePublicApiChange({ baseline, candidate, declaration });

  assert.equal(result.release, 'major');
  assert.equal(result.decision, 'blocked');
  assert.match(result.reasons.join('\n'), /deprecat.*minor/i);
});

test('[S10] removal without replacement metadata stays blocked even when MAJOR is declared', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const candidateSurface = aSurface({ elementsVersion: '2.0.0' });
  delete candidateSurface.packages[elementsPackage].components['ki-button'].properties.variant;
  const baseline = createPublicApiSnapshot(aSurface());
  const candidate = createPublicApiSnapshot(candidateSurface);
  const declaration = aDeclaration(baseline, candidate);

  const result = evaluatePublicApiChange({ baseline, candidate, declaration });

  assert.equal(result.release, 'major');
  assert.equal(result.decision, 'blocked');
  assert.match(result.reasons.join('\n'), /deprecat|replacement/i);
});

test('[S10] every legacy root symbol requires deprecation and a direct-subpath replacement', async () => {
  const { createPublicApiSnapshot } = await loadSubject();
  const missingReplacement = aSurface();
  missingReplacement.packages[elementsPackage].rootSymbols.KiDialog.replacement = '';
  const wrongReplacement = aSurface();
  wrongReplacement.packages[elementsPackage].rootSymbols.KiDialog.replacement =
    `${elementsPackage}/ki-button`;
  const missingDeprecation = aSurface();
  missingDeprecation.packages[elementsPackage].rootSymbols.KiButton.deprecatedSince = null;

  assert.throws(
    () => createPublicApiSnapshot(missingReplacement),
    /KiDialog.*replacement|replacement.*KiDialog/i,
  );
  assert.throws(
    () => createPublicApiSnapshot(wrongReplacement),
    /KiDialog.*replacement|replacement.*KiDialog/i,
  );
  assert.throws(
    () => createPublicApiSnapshot(missingDeprecation),
    /KiButton.*deprecated|deprecated.*KiButton/i,
  );
});

test('[S10] the frozen legacy root rejects a new symbol even with complete metadata', async () => {
  const { createPublicApiSnapshot, evaluatePublicApiChange } = await loadSubject();
  const baseline = createPublicApiSnapshot(aSurface());
  const candidateSurface = aSurface();
  candidateSurface.packages[elementsPackage].rootSymbols.KiAvatar = legacyRootSymbol('ki-avatar');
  const candidate = createPublicApiSnapshot(candidateSurface);
  const declaration = aDeclaration(baseline, candidate, { release: 'major' });

  const result = evaluatePublicApiChange({ baseline, candidate, declaration });

  assert.equal(result.decision, 'blocked');
  assert.match(result.reasons.join('\n'), /root.*(?:frozen|new symbol)|new.*root symbol/i);
});

test('adding optional members to the elements loader namespaces is minor', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  for (const [subpath, symbol, namespace] of [
    ['./loader', 'Components', 'Components'],
    ['./loader', 'JSX', 'LocalJSX'],
    ['./components', 'Components', 'Components'],
    ['./components', 'JSX', 'LocalJSX'],
  ]) {
    const surface = aSurface();
    const elements = surface.packages[elementsPackage];
    const target = `${subpath}/index.js`;
    const declaration = `${subpath}/index.d.ts`;
    const prefix = `declare namespace ${namespace} {\n    interface KiMenu {\n`;
    const suffix = '    }\n}';
    const entry = {
      kinds: ['namespace'],
      signature: `${prefix}        "anchor": string;\n${suffix}`,
    };
    elements.exports[subpath] = publicExport(target);
    elements.modules = { [subpath]: { target, declaration, symbols: { [symbol]: entry } } };
    const baseline = createPublicApiSnapshot(surface);

    for (const [member, release] of [
      ['        "label"?: string;\n', 'minor'],
      ['        "label": string;\n', 'major'],
      ['        "anchor"?: string;\n', 'major'],
    ]) {
      const anchor = member.includes('"anchor"') ? '' : '        "anchor": string;\n';
      entry.signature = `${prefix}${anchor}${member}${suffix}`;
      const candidate = createPublicApiSnapshot(surface);
      assert.equal(classifyPublicApiChange({ baseline, candidate }).release, release);
    }
  }
});

test('[S10] optional fields on exported event detail interfaces are additive', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface();
  const entry = {
    kinds: ['type'],
    signature: 'interface CloseDetail {\n    reason: string;\n}',
  };
  surface.packages[elementsPackage].modules = {
    './ki-dialog': {
      target: './dist/components/ki-dialog.js',
      declaration: './dist/components/ki-dialog.d.ts',
      symbols: { CloseDetail: entry },
    },
  };
  const baseline = createPublicApiSnapshot(surface);
  for (const [members, release] of [
    ['reason: string;\n    openingId?: number;', 'minor'],
    ['reason: string;\n    openingId: number;', 'major'],
    ['reason: boolean;\n    openingId?: number;', 'major'],
  ]) {
    entry.signature = `interface CloseDetail {\n    ${members}\n}`;
    const candidate = createPublicApiSnapshot(surface);
    assert.equal(classifyPublicApiChange({ baseline, candidate }).release, release);
  }
});

test('[S10] compares additive legacy class fields with their published signature', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface({ elementsVersion: '0.0.0' });
  const signature = (members) => `export declare class KiDialog {\n    ${members}\n}`;
  const entry = { kinds: ['type', 'value'], signature: signature('heading: string;') };
  surface.packages[elementsPackage].modules = {
    '.': {
      target: './dist/index.js',
      declaration: './dist/index.d.ts',
      symbols: { KiDialog: entry },
    },
  };
  const baseline = createPublicApiSnapshot(surface);
  for (const [member, release] of [
    ['description?: string;', 'minor'],
    ['description: string;', 'major'],
    ['protected description?: string;', 'major'],
  ]) {
    entry.signature = signature(`heading: string;\n    ${member}`);
    const candidate = createPublicApiSnapshot(surface);
    assert.equal(classifyPublicApiChange({ baseline, candidate }).release, release);
  }
});

test('[S10] rejects a legacy class reverted to its bootstrap signature', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const bootstrap = JSON.parse(
    readFileSync(new URL('../../changes/api/baselines/0.0.0.json', import.meta.url), 'utf8'),
  );
  const { baseline } = readPublishedApiRelease();
  const surface = clone(baseline.surface);
  const symbols = surface.packages[elementsPackage].modules['.'].symbols;
  const published = symbols.KiTextarea;
  const legacy = bootstrap.surface.packages[elementsPackage].modules['.'].symbols.KiTextarea;
  assert.match(published.signature, /checkValidity\(\)/u);
  assert.doesNotMatch(legacy.signature, /checkValidity\(\)/u);

  symbols.KiTextarea = legacy;
  const candidate = createPublicApiSnapshot(surface);
  const result = classifyPublicApiChange({ baseline, candidate });
  assert.ok(
    result.changes.some(
      (change) =>
        change.release === 'major' &&
        change.path === 'packages.@kimen/elements.modules...symbols.KiTextarea',
    ),
  );
});

test('[S10] uses shipped event details for type changes and reversions to bootstrap', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const detail = (fields) => ({
    kinds: ['type'],
    signature: `interface CloseDetail {\n    ${fields}\n}`,
  });
  const original = detail('reason: string;');
  const shipped = detail('reason: string;\n    openingId?: number;');
  for (const subpath of ['.', './loader', './components']) {
    const surface = aSurface({ elementsVersion: '0.0.0' });
    const module = {
      target: './dist/index.js',
      declaration: './dist/index.d.ts',
      symbols: { CloseDetail: shipped },
    };
    const elements = surface.packages[elementsPackage];
    elements.modules = { [subpath]: module };
    const baseline = createPublicApiSnapshot(surface);
    for (const [candidateDetail, expected] of [
      [detail('reason: string;\n    openingId?: string;'), 'major'],
      [original, 'major'],
      [detail('reason: string;\n    openingId?: number;\n    extra?: string;'), 'minor'],
    ]) {
      elements.modules[subpath] = {
        ...module,
        symbols: { CloseDetail: candidateDetail },
      };
      const candidate = createPublicApiSnapshot(surface);
      assert.equal(classifyPublicApiChange({ baseline, candidate }).release, expected, subpath);
    }
  }
});

test('[S10] reads loader and direct-import detail signatures from the protected release', () => {
  const published = readPublishedElementsNamespaces();
  for (const subpath of ['./loader', './ki-dialog']) {
    assert.match(
      published[subpath].KiDialogCloseDetail.signature,
      /interface KiDialogCloseDetail/u,
    );
  }
});

test('[S10] uses the published component shard when only a direct import changes', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface();
  const subpath = './ki-button';
  const fixture = (type, extra = '') => ({
    kinds: ['type'],
    signature: `interface FixtureDetail {\n    reason: ${type};\n    revision?: number;${extra}\n}`,
  });
  const module = {
    target: './dist/components/ki-button.js',
    declaration: './dist/components/ki-button.d.ts',
    symbols: { FixtureDetail: fixture("'closed'") },
  };
  surface.packages[elementsPackage].modules = { [subpath]: module };

  const parts = splitPublicApiSnapshot(createPublicApiSnapshot(surface));
  const index = JSON.parse(parts.get('index.json'));
  const shards = [...parts]
    .filter(([path]) => path.startsWith('components/'))
    .map(([path, bytes]) => [path.slice('components/'.length, -'.json'.length), JSON.parse(bytes)]);
  assert.equal(index.surface.packages[elementsPackage].modules[subpath], undefined);
  const baseline = assemblePublicApiSnapshot(index, shards);
  for (const [candidateSymbol, expected] of [
    [fixture("'closed'", '\n    requestId?: string;'), 'minor'],
    [fixture('string'), 'major'],
  ]) {
    module.symbols.FixtureDetail = candidateSymbol;
    const candidate = createPublicApiSnapshot(surface);
    const result = classifyPublicApiChange({ baseline, candidate });
    assert.equal(result.release, expected);
    assert.deepEqual(
      result.changes.map(({ path }) => path),
      ['packages.@kimen/elements.modules../ki-button.symbols.FixtureDetail'],
    );
  }
});

test('[S10] classifies namespace edits against the latest published signature', async () => {
  const {
    classifyPublicApiChange,
    createPublicApiDeclaration,
    createPublicApiSnapshot,
    evaluatePublicApiChange,
  } = await loadSubject();
  const bootstrap = aSurface({ elementsVersion: '0.0.0' });
  const elements = bootstrap.packages[elementsPackage];
  const subpath = './loader';
  const target = './loader/index.js';
  const old = {
    kinds: ['namespace'],
    signature:
      'declare namespace LocalJSX {\n    interface KiMenuAttributes {\n        "anchor": string;\n    }\n}',
  };
  elements.exports[subpath] = publicExport(target);
  elements.modules = {
    [subpath]: { target, declaration: './loader/index.d.ts', symbols: { JSX: old } },
  };
  const original = createPublicApiSnapshot(bootstrap);
  const shipped09 = JSON.parse(
    gunzipSync(
      readFileSync(
        new URL('../../changes/api/accepted/0.9.0-elements-namespaces.json.gz', import.meta.url),
      ),
    ).toString('utf8'),
  ).JSX;
  const needle = '    interface KiMenuAttributes {\n';
  const add = (signature, member) => signature.replaceAll(needle, `${needle}        ${member}\n`);
  const shippedLater = { ...shipped09, signature: add(shipped09.signature, '"post09"?: string;') };
  elements.modules[subpath].symbols.JSX = shippedLater;
  const baseline = createPublicApiSnapshot(bootstrap);
  const next = clone(bootstrap);
  const publishedModule = next.packages[elementsPackage].modules[subpath];

  publishedModule.symbols.JSX = {
    ...shipped09,
    signature: add(shipped09.signature, '"post09"?: number;'),
  };
  const breaking = classifyPublicApiChange({
    baseline,
    candidate: createPublicApiSnapshot(next),
  });
  assert.equal(breaking.release, 'major');
  assert.equal(classifyPublicApiChange({ baseline, candidate: original }).release, 'major');

  publishedModule.symbols.JSX = {
    ...shippedLater,
    signature: add(shippedLater.signature, '"newName"?: string;'),
  };
  const candidate = createPublicApiSnapshot(next);
  assert.equal(classifyPublicApiChange({ baseline, candidate }).release, 'minor');
  const declaration = createPublicApiDeclaration({
    baseline,
    candidate,
    release: 'minor',
    reason: 'Add an optional field.',
  });
  assert.equal(
    evaluatePublicApiChange({
      baseline: candidate,
      candidate,
      declarations: [declaration],
      previousPublications: [baseline],
    }).decision,
    'passed',
  );
});

test('optional instance properties on existing elements root classes are minor additions', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface();
  const button = {
    kinds: ['type', 'value'],
    signature: 'export declare class KiButton {\n    toggle: boolean;\n}',
  };
  surface.packages[elementsPackage].modules = {
    '.': {
      target: './dist/index.js',
      declaration: './dist/types/index.d.ts',
      symbols: { KiButton: button },
    },
  };
  const baseline = createPublicApiSnapshot(surface);

  for (const [member, release] of [
    ['controlled?: boolean;', 'minor'],
    ['controlled: boolean;', 'major'],
    ['static controlled?: boolean;', 'major'],
    ['protected controlled?: boolean;', 'major'],
  ]) {
    const next = clone(surface);
    next.packages[elementsPackage].modules['.'].symbols.KiButton.signature =
      button.signature.replace('\n}', `\n    ${member}\n}`);
    const changed = classifyPublicApiChange({ baseline, candidate: createPublicApiSnapshot(next) });
    assert.equal(changed.release, release, member);
  }
});

test('[S10] classifies optional instance fields against the released elements class', async () => {
  const { classifyPublicApiChange, createPublicApiSnapshot } = await loadSubject();
  const surface = aSurface({ elementsVersion: '0.0.0' });
  const elements = surface.packages[elementsPackage];
  const signature = (members) => `export declare class KiButton {\n${members}\n}`;
  const button = { kinds: ['type', 'value'], signature: signature('    label: string;') };
  elements.modules = {
    '.': {
      target: elements.exports['.'].target,
      declaration: './dist/index.d.ts',
      symbols: { KiButton: button },
    },
  };
  const shipped = '    label: string;\n    focus(): void;';
  button.signature = signature(shipped);
  const baseline = createPublicApiSnapshot(surface);
  for (const [member, release] of [
    ['    extra?: string;', 'minor'],
    ['    extra: string;', 'major'],
    ['    protected extra?: string;', 'major'],
    ['    static extra?: string;', 'major'],
  ]) {
    button.signature = signature(`${shipped}\n${member}`);
    const candidate = createPublicApiSnapshot(surface);
    assert.equal(classifyPublicApiChange({ baseline, candidate }).release, release);
  }
  button.signature = signature('    label: string;\n    focus(): number;\n    extra?: string;');
  const candidate = createPublicApiSnapshot(surface);
  assert.equal(classifyPublicApiChange({ baseline, candidate }).release, 'major');
});

function legacyClassSurface(version, members) {
  const surface = aSurface({ elementsVersion: version });
  const elements = surface.packages[elementsPackage];
  elements.modules = {
    '.': {
      target: elements.exports['.'].target,
      declaration: './dist/index.d.ts',
      symbols: {
        KiButton: {
          kinds: ['type', 'value'],
          signature: `export declare class KiButton {\n${members.join('\n')}\n}`,
        },
      },
    },
  };
  return surface;
}

test('[S10] an earlier major declaration cannot authorize removal from the latest published class', async () => {
  const { createPublicApiDeclaration, createPublicApiSnapshot, evaluatePublicApiChange } =
    await loadSubject();
  const firstBaseline = createPublicApiSnapshot(
    legacyClassSurface('1.1.0', ['    label: number;']),
  );
  const candidate = createPublicApiSnapshot(legacyClassSurface('1.2.0', ['    label: string;']));
  const baseline = createPublicApiSnapshot(
    legacyClassSurface('1.3.0', ['    label: string;', '    hint?: string;']),
  );
  const oldDeclaration = createPublicApiDeclaration({
    baseline: firstBaseline,
    candidate,
    release: 'major',
    reason: 'Change the type of the label.',
  });
  const options = {
    baseline,
    candidate,
    declarations: [oldDeclaration],
    previousPublications: [candidate, firstBaseline],
  };
  const reversal = evaluatePublicApiChange(options);
  assert.equal(reversal.release, 'major');
  assert.equal(reversal.decision, 'blocked');
  assert.match(reversal.reasons.join('\n'), /Undeclared public API delta: .*KiButton/u);

  const newDeclaration = createPublicApiDeclaration({
    ...options,
    release: 'major',
    reason: 'Remove the published hint field.',
  });
  assert.equal(
    evaluatePublicApiChange({ ...options, declarations: [oldDeclaration, newDeclaration] })
      .decision,
    'passed',
  );
});

test('[S10] a versioned release baseline classifies an optional legacy instance field as minor', async () => {
  const {
    classifyPublicApiChange,
    createPublicApiDeclaration,
    createPublicApiSnapshot,
    evaluatePublicApiChange,
  } = await loadSubject();
  const baseline = createPublicApiSnapshot(legacyClassSurface('1.2.0', ['    label: string;']));
  const candidate = createPublicApiSnapshot(
    legacyClassSurface('1.3.0', ['    label: string;', '    hint?: string;']),
  );
  assert.equal(classifyPublicApiChange({ baseline, candidate }).release, 'minor');

  const declaration = createPublicApiDeclaration({
    baseline,
    candidate,
    release: 'minor',
    reason: 'Add an optional hint field.',
  });
  assert.equal(
    evaluatePublicApiChange({ baseline, candidate, declarations: [declaration] }).decision,
    'passed',
  );
});

test('[S10] consecutive releases retire both exact declaration bindings', async () => {
  const { createPublicApiDeclaration, createPublicApiSnapshot, evaluatePublicApiChange } =
    await loadSubject();
  const release = (version, result) =>
    createPublicApiSnapshot(legacyClassSurface(version, [`    checkValidity(): ${result};`]));
  const previous = release('1.2.0', 'boolean');
  const firstRelease = release('1.3.0', 'number');
  const secondRelease = release('1.4.0', 'boolean');
  const first = createPublicApiDeclaration({
    baseline: previous,
    candidate: firstRelease,
    release: 'major',
    reason: 'Publish the numeric validity result.',
  });
  assert.equal(
    evaluatePublicApiChange({
      baseline: previous,
      candidate: firstRelease,
      declarations: [first],
    }).decision,
    'passed',
  );

  assert.equal(
    evaluatePublicApiChange({
      baseline: firstRelease,
      candidate: firstRelease,
      declarations: [first],
      previousPublications: [previous],
    }).decision,
    'passed',
  );

  const secondOptions = {
    baseline: firstRelease,
    candidate: secondRelease,
    declarations: [first],
    previousPublications: [previous],
  };
  const second = createPublicApiDeclaration({
    ...secondOptions,
    release: 'major',
    reason: 'Restore the boolean validity result.',
  });
  assert.equal(
    evaluatePublicApiChange({
      ...secondOptions,
      declarations: [first, second],
    }).decision,
    'passed',
  );

  const after = {
    baseline: secondRelease,
    declarations: [first, second],
    previousPublications: [firstRelease, previous],
  };
  assert.equal(evaluatePublicApiChange({ ...after, candidate: secondRelease }).decision, 'passed');
  const undeclared = evaluatePublicApiChange({ ...after, candidate: firstRelease });
  assert.equal(undeclared.release, 'major');
  assert.equal(undeclared.decision, 'blocked');
});
