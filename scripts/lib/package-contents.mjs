// What a published tarball may contain: what a consumer uses, nothing else.
// The candidate builder and every independent verifier apply these rules to
// the exact packed bytes, so they import nothing outside Node: the verifier
// job has no dependency install.
//
// A tarball fails on the first rule it breaks:
// 1. No packed path may be build cache, a test, story, gallery, fixture or
//    size-limit artefact, or carry the build machine's absolute path.
// 2. No declaration file or source map may name an absolute build path.
//    No package publishes a source map (#827; spec 151 S13 packs every built
//    package and finds none). Should one ship anyway, it must embed its
//    sources (`sourcesContent`), which are not published, and a source-map
//    link must name a shipped map.
// 3. Every packed file must be reachable: from package.json, its legal files
//    and README, the package's declared metadata assets, every path its
//    manifest fields and exports name, and the chain of imports, URL
//    references and source-map links from those.
// 4. The tarball and its unpacked contents stay within the package's budget.
import { posix } from 'node:path';

import { animationTarballBudget } from '../../packages/animation/scripts/scene-budgets.mjs';
import { validateSizeBudget } from './size-budget-values.mjs';

// Each package's metadata assets and size budget. No package publishes a
// source map (#827): the packages built only with `tsc -b` emit none, Elements
// and Animation leave the maps their builds write out through package.json
// `files` (their prune pass drops each module's link), and the Angular build
// removes the map ng-packagr writes (scripts/lib/unpublished-source-maps.mjs).
// - assets: files no import reaches that a consumer still reads: licences,
//   agent docs, the custom-elements manifest.
// - budget, in bytes: the tarball measured with pinned gzip and its unpacked
//   contents. The compressor change translated each packed base by the
//   measured difference on identical npm tar data, preserving its allowance.
//   Each base started at the size measured on 2026-11-25 plus about 3 %, and
//   raising one needs the founder's approval. The lean catalog runtime
//   lowered the catalog and mcp-server bases the same day to what they
//   measured after it, plus the same 3 %. The catalog tarball (315,307 B)
//   kept its base: 3 % over it would have raised the base.
export const packageContentRules = Object.freeze({
  '@kimen/elements': Object.freeze({
    assets: Object.freeze(['generated/custom-elements.json', 'llms.txt', 'llms/']),
    // The 0.6.0 batch measures +58,259 B packed and +618,552 B unpacked.
    // The subdivision retry module and its source map add 33,039 B unpacked.
    // The full package measures 13,154,092 B unpacked. Allow 64 B above it.
    // The fallback and form fixes unpack to 13,154,461 B. Allow 64 B above it.
    // Calendar interaction retries and Combobox resolution unpack to 13,154,676 B. Allow 64 B above it.
    // The shared Enter and Calendar press fixes measure 2,961,603 B packed
    // and 13,165,037 B unpacked. Allow 64 B above each measurement.
    // Both grids using the press guard measure 2,962,280 B packed and
    // 13,167,278 B unpacked. Allow 64 B above each measurement.
    // Spec 309 adds the Node ESM renderer and paired client runtime.
    // The train measures 3,611,964 B packed and 15,130,775 B unpacked.
    // Allow 256 B packed and 1 KiB unpacked for release metadata.
    // The merged package measures 15,161,266 B unpacked. Leave 64 B above it.
    // Sharing Calendar's week resolution with the server uses 15,161,624 B
    // unpacked. Leave 64 B above the measurement.
    // The merged Dialog train measures 3,618,316 B packed and 15,150,614 B unpacked.
    // Train 2 CI measures 3,646,785 B packed. The founder approved 8,215 B of headroom.
    // The founder approved the 15,290,000 B unpacked cap on 2026-12-06.
    // The 0.10.1 review CI measures 3,692,777 B packed and 15,551,293 B
    // unpacked. The founder lets size caps rise as needed (2026-12-08); the
    // headroom covers the release commit's changelog and version strings.
    // Leaving the 249 component source maps out (#827) brings the staged
    // tarball from 3,692,793 to 2,329,762 B packed with pinned gzip and from
    // 15,552,593 to 10,980,586 B unpacked. The caps keep the same headroom.
    // The 0.12 train (label-hidden, ki-activate, app shell aside) measures
    // 2,334,092 B packed in CI; the cap keeps the same headroom. Built-in
    // text in other languages (#863) brings it to 2,365,571 B packed (CI) and
    // 11,150,155 B unpacked; the caps keep the same headroom.
    // The 0.13 train (option groups, busy bar, tree reordering, flat bars)
    // measures 2,389,498 B packed in CI; the cap keeps the same headroom.
    // It unpacks to 11,248,383 B in CI; the unpacked cap keeps its headroom.
    // The design review train (#899) measures 2,396,302 B packed and
    // 11,281,029 B unpacked in CI; both caps keep their headroom.
    // The design windows train (#904) unpacks to 11,300,278 B in CI, and
    // 11,313,194 B with the shared upgrade hook (#903, npm pack); the unpacked
    // cap keeps its headroom. The native design review trains measure
    // 2,401,714 B packed in CI (shared numeric fallback, chart bars, contrast
    // tokens and the fab menu disabled paint), and 2,402,066 B with the third
    // train before its contrast and composer styles; the cap keeps the headroom.
    // The 0.15 component review measures 2,420,606 B packed and 11,399,692 B
    // unpacked; both caps keep their headroom for the release commit. Approved
    // on 2026-12-23.
    budget: Object.freeze({ packed: 2_426_540, unpacked: 11_416_498 }),
  }),
  '@kimen/tokens': Object.freeze({
    assets: Object.freeze(['fonts/InstrumentSans-OFL.txt', 'fonts/Newsreader-OFL.txt']),
    // Newsreader at weight 500 brings the package to 195,198 / 1,100,266 B
    // with 3 % packed and 0.1 % unpacked headroom.
    // The 0.6.0 batch measures +6,603 B packed and -63,740 B unpacked.
    // Spec 171 adds 4,212 B unpacked. Typed CSS exports add another 1,494 B.
    // The combined 0.7.2 styles and theme-checker inventory need 7,407 B unpacked.
    // Spec 264 measures 2,618,490 B unpacked with the separate scene sheet.
    // The train measures with pinned gzip. Allow 256 B packed and 1 KiB unpacked for release metadata.
    // Spec 313's bundled, minified theme compiler and its seed data bring the
    // package to 383,699 B packed and 2,719,301 B unpacked. The founder approved
    // 385,000 B and 2,723,000 B on 2026-12-06. None of it reaches a browser.
    budget: Object.freeze({ packed: 385_000, unpacked: 2_723_000 }),
  }),
  '@kimen/animation': Object.freeze({
    assets: Object.freeze(['generated/custom-elements.json']),
    // Release candidate run 46758912266: the versioned foundation packs to 193,697 B
    // and unpacks to 773,339 B. After the Process allowance (10,000 / 67,000 B),
    // its original rebase left 3,303 / 3,661 B of packed / unpacked headroom.
    // The combined scene candidate unpacks to 3,097,015 B.
    // Scene allowances contribute 2,282,848 B unpacked, leaving 4,833 B of headroom.
    // Whole-train versioned pack measures 549_087 B packed and 4_182_689 B unpacked.
    // Leaving the source maps out (#827) brings the staged tarball from
    // 555,366 to 204,581 B packed with pinned gzip and from 4,211,577 to
    // 2,533,387 B unpacked. The cap stays: it is this base plus each scene's
    // tarball allowance, and those allowances still count the scene's maps.
    budget: Object.freeze({ packed: 200_747, unpacked: 968_553 }),
  }),
  '@kimen/mcp-server': Object.freeze({
    assets: Object.freeze([
      'COMPAT.md',
      'dist/types/server.d.ts',
      // These resources are loaded from the packaged directory on tool calls.
      'dist/animation/job.js',
      'dist/animation/render.js',
      'dist/animation/custom.js',
      'dist/animation/custom-worker.js',
      'dist/animation/styles/tokens.css',
      'dist/animation/styles/material3.css',
      'dist/animation/styles/onmars-fonts.css',
      'dist/animation/styles/material3-fonts.css',
      'dist/animation/fonts/InstrumentSansVariable.woff2',
      'dist/animation/fonts/InstrumentSans-OFL.txt',
      'dist/animation/fonts/NewsreaderOnmars.woff2',
      'dist/animation/fonts/Newsreader-OFL.txt',
    ]),
    // Shared shadow styles bring this to 620,785 / 3,173,747 B, with
    // 3% packed and 0.1% unpacked headroom.
    // The 0.6.0 batch measures +19,407 B packed and -12,491 B unpacked.
    // The v0.6.0 unpacked package was already above its limit. Use zero headroom.
    // Lot Z measures 659,051 B packed with bundled zlib and 3,182,310 B unpacked.
    // Spec 263 adds 732 B packed through the shared live renderer.
    // Spec 274 versioned candidate with validate_explainer measures
    // 970_572 B packed and 4_478_268 B unpacked.
    // Whole-train versioned pack measures 1_358_865 B packed and 5_535_590 B unpacked.
    // The 0.9.0 focus and landmark fixes add 4_750 B unpacked to the server bundle,
    // measured against main from the same sources, rebased onto main's limit.
    // Spec 301's catalog host options brought the staged tarball to 5_554_409 B unpacked.
    // Spec 289's Elements date and time extractions change the embedded MCP Apps surface.
    // With bundled zlib the tarball measures 1_367_152 B packed and 5_555_080 B unpacked.
    // Keep 4,096 B of headroom in each cap. The 0.9.0 F3 visual fixes measured
    // 1_367_621 B packed on their own and fit inside this headroom.
    // Spec 306 with Data C and F3 unpacks to 5_559_277 B with bundled zlib.
    // F3 and spec 308 together measure 1_368_638 B packed and 5_559_557 B
    // unpacked. With spec 305, the merged candidate measures 1_368_734 B
    // packed and 5_559_774 B unpacked.
    // With Navigation C, the combined tarball unpacks to 5_560_098 B.
    // Adding spec 307 brings it to 5_560_396 B.
    // With the forms and dialog fixes merged, it unpacks to 5_562_049 B.
    // With the ToolCall and clipboard additions on top, the combined
    // tarball measures 1_370_453 B packed and 5_563_719 B
    // unpacked with bundled zlib. Keep 64 B above each measurement.
    // The web component fixes measure 1_372_360 B packed and 5_566_586 B
    // unpacked with bundled zlib. Each cap adds 64 B.
    // The compact CLDR validity data and rail styles bring the tarball to
    // 1_381_136 B packed and 5_581_583 B unpacked. Keep 64 B above each.
    // The form and week-data fixes bring it to 1_381_270 B packed and
    // 5_581_953 B unpacked with bundled zlib. Each cap adds 64 B.
    // With I8 merged, the combined tarball measures 1,372,022 B packed and
    // 5,568,025 B unpacked. Keep 64 B above the measurements.
    // The merge adds both branches' budget deltas from their common base.
    // The merged application measures 1_382_711 B packed and 5_587_065 B
    // unpacked using bundled zlib. Each cap adds 64 B.
    // The Enter and Calendar press fixes pack to 1,383,139 B with bundled
    // zlib. Allow 64 B above that measurement.
    // The shared grid press guard packs to 1,383,354 B. Allow 64 B above it.
    // The Select replay and clipping fixes bring the staged tarball to
    // 1,372,173 B packed with bundled zlib and 5,566,508 B unpacked.
    // Keep 64 B above each measurement.
    // The managed Select chunk is embedded in the MCP surface. The staged
    // tarball measures 1,372,346 B packed and 5,566,900 B unpacked. Allow 64 B.
    // Managed overlay motion and Select opening measure 1,372,725 B packed
    // after release staging with bundled zlib and 5,568,024 B unpacked.
    // Scripted anchor motion and pending Select input bring the release
    // tarball to 1,372,829 B packed with bundled zlib and 5,568,169 B
    // unpacked. Keep 64 B above each measurement.
    // The train measures 1,432,593 B packed and 5,614,876 B unpacked.
    // Allow 256 B packed and 1 KiB unpacked for release metadata.
    // The merged dialog measures 1,434,122 B packed and 5,619,436 B unpacked.
    // The founder approved 64 B above the 5,636,664 B CI unpacked measurement on 2026-12-06.
    // The design windows train (#904) packs to 1,436,782 B on main with the
    // decisions train, and 1,437,668 B with the shared upgrade hook (#903,
    // npm pack); 64 B above it. The native design review trains embed their
    // contracts and README and pack to 1,439,319 B in CI; 64 B above it.
    // The 0.15 component review packs to 1,445,688 B; 128 B above it, since the
    // release commit embeds the new version. Approved on 2026-12-23.
    budget: Object.freeze({ packed: 1_445_843, unpacked: 5_636_728 }),
  }),
  '@kimen/catalog': Object.freeze({
    assets: Object.freeze([]),
    // The 0.6.0 batch measures +91 B packed and +612 B unpacked.
    // Spec 263 adds 1,089 B packed for the shared guardrail entry points.
    // The full page-pattern train measures 527,279 B packed and 2,408,851 B unpacked.
    // The opt-in runtime is shared. Each opted-in scene adds its own allowance.
    // The combined scene candidate unpacks to 3,648,023 B, including the shared
    // validators. With 1,063,331 B of scene allowances, this leaves 5,308 B.
    // Whole-train versioned pack measures 737_290 B packed and 4_868_988 B unpacked.
    // The staged 0.10.0 catalog unpacks to 4,875,139 B. Spec 301's
    // restriction support, merged with the native form composites, brings it
    // to 4,888,072 B. The base limit plus scene allowances leaves 4,096 B of
    // unpacked headroom.
    // Use pinned gzip for the train's release archive measurements.
    // Leaving the source maps out (#827) brings the staged tarball from
    // 744,180 to 446,634 B packed with pinned gzip and from 4,565,384 to
    // 2,841,329 B unpacked. The base drops by the same 297,546 and 1,724,055 B,
    // rounded up to the next 1,000 B, so the headroom stays.
    budget: Object.freeze({ packed: 271_000, unpacked: 1_153_000 }),
  }),
  '@kimen/emitter': Object.freeze({
    assets: Object.freeze([]),
    // Raised for specs 168–170, approved by the founder on 2026-11-27.
    // Spec 301 adds the optional prompt and compact-schema entry points, which
    // ship their own restricted derivation so the root stays small. The staged
    // 0.10.0 tarball with its Catalog dependency pinned to 0.10.0 measures
    // 79,908 B packed and 289,476 B unpacked. With the root restriction guard
    // the tarball measures 80,073 B packed and 290,389 B unpacked. Reserve
    // 1,024 B packed and 4,096 B unpacked for release variance.
    // formatCatalogMarkdown (spec 314) brings the unpacked size to 294,867 B in
    // CI. The founder approved that size plus 64 B on 2026-12-06.
    // Leaving the source maps out (#827) brings the staged tarball from
    // 80,512 to 37,902 B packed with pinned gzip and from 293,332 to
    // 128,551 B unpacked. The caps drop by as much, rounded up to the next
    // 1,000 B, so the headroom stays.
    budget: Object.freeze({ packed: 41_000, unpacked: 131_000 }),
  }),
  '@kimen/adapter-a2ui': Object.freeze({
    assets: Object.freeze([]),
    // Spec 263 adds 49,087 B packed and 349,541 B unpacked. The two
    // generated schemas are standalone exports, outside the JS bundle.
    // The two opt-in catalog files grow through scene-local allowances.
    // Whole-train versioned pack measures 215_009 B packed and 1_732_663 B unpacked.
    // Leaving the source maps out (#827) brings the staged tarball from
    // 214,377 to 144,528 B packed with pinned gzip and from 1,733,593 to
    // 1,428,886 B unpacked. The base drops by the same 69,849 and 304,707 B,
    // rounded up to the next 1,000 B, so the headroom stays.
    // 0.13 (select groups, prompt busy bar, tree reordering) unpacks to
    // 1,434,326 B in CI, 1,002 B over; the base rises by 2,000 B.
    // The design windows train (#904) unpacks to 1,436,274 B, 950 B over;
    // the base rises by 2,000 B.
    budget: Object.freeze({ packed: 123_000, unpacked: 1_055_000 }),
  }),
  '@kimen/adapter-mcp-apps': Object.freeze({
    assets: Object.freeze([]),
    // Shared shadow styles bring this to 485,007 / 2,207,127 B, with
    // 3% packed and 0.1% unpacked headroom.
    // The 0.6.0 batch measures +665 B packed and +7,486 B unpacked.
    // The train measures 755,837 B packed and 2,990,753 B unpacked.
    // Leave 256 B packed and retain the existing unpacked cap.
    // The spec 312 round 3 tarball unpacks to 3,059,813 B with bundled zlib.
    // The 0.10.1 review CI measures 772,368 B packed and 3,136,013 B unpacked
    // (the combobox, table and tool-call rules reach every document). The
    // founder lets size caps rise as needed (2026-12-08); the headroom covers
    // the release commit.
    // Leaving the source maps out (#827) brings the staged tarball from
    // 768,667 to 730,298 B packed with pinned gzip and from 3,134,425 to
    // 2,994,120 B unpacked. The caps drop by as much, rounded up to the next
    // 1,000 B, so the headroom stays.
    // Built-in text in other languages (#863) and the 0.12 features bring it
    // to 741,023 B packed and 3,035,326 B unpacked; the caps keep the same
    // headroom, rounded up to the next 1,000 B.
    // 0.13 measures 748,012 B packed and 3,063,175 B unpacked in CI.
    // The design review train (#899) measures 750,474 B packed and
    // 3,071,558 B unpacked; the caps keep the same headroom, rounded up.
    // Train 2 (#900, page blocks keep their state) measures 753,496 B packed
    // and 3,080,012 B unpacked; same headroom, rounded up. The design
    // decisions train (#902) measures 3,082,614 B unpacked, the design
    // windows train (#904) 759,342 B packed and 3,110,923 B unpacked before
    // it and the shared upgrade hook (#903) 3,086,849 B unpacked before it;
    // together they pack to 760,868 B and unpack to 3,122,476 B (npm pack)
    // and keep the same headroom, rounded up. The 0.15 component review
    // measures 765,747 B packed and 3,145,902 B unpacked in CI; same headroom,
    // rounded up. Approved on 2026-12-23.
    budget: Object.freeze({ packed: 768_000, unpacked: 3_152_000 }),
  }),
  '@kimen/react': Object.freeze({
    assets: Object.freeze([]),
    // The merged server slot URL policy brings the staged tarball to 68,571 B.
    // Reserve 64 B for compressed release metadata with the pinned compressor.
    // The merged reset metadata and SSR client slots measure 81,516 B packed.
    // Train 2 CI measures 84,175 B packed. The founder approved 525 B of headroom.
    // Leaving the source maps out (#827) brings the staged tarball from
    // 83,161 to 66,094 B packed with pinned gzip and from 436,274 to
    // 371,193 B unpacked. The caps drop by as much, rounded up to the next
    // 1,000 B, so the headroom stays.
    budget: Object.freeze({ packed: 69_000, unpacked: 431_000 }),
  }),
  '@kimen/vue': Object.freeze({
    assets: Object.freeze([]),
    // The 0.6.0 batch measures +13 B packed and +49 B unpacked.
    // Use pinned gzip for the train's release archive measurements.
    // Leaving the source maps out (#827) brings the staged tarball from
    // 55,226 to 28,051 B packed with pinned gzip and from 360,364 to
    // 150,087 B unpacked. The caps drop by as much, rounded up to the next
    // 1,000 B, so the headroom stays.
    // 0.13 unpacks to 151,212 B in CI.
    budget: Object.freeze({ packed: 30_000, unpacked: 152_000 }),
  }),
  '@kimen/angular': Object.freeze({
    assets: Object.freeze([]),
    // The 0.6.0 batch measures +46 B packed and +213 B unpacked.
    // Use pinned gzip for the train's release archive measurements.
    // Removing the bundle's source map (#827) brings the staged tarball from
    // 83,158 to 53,411 B packed with pinned gzip and from 853,442 to
    // 533,803 B unpacked. The caps drop by as much, rounded up to the next
    // 1,000 B, so the headroom stays.
    budget: Object.freeze({ packed: 62_000, unpacked: 684_000 }),
  }),
  '@kimen/react-native': Object.freeze({
    assets: Object.freeze([]),
    // The caps the founder approved for the native pack
    // (scripts/gates/check-native-package-size.mjs), measured on the same bytes.
    budget: Object.freeze({ packed: 1_040_761, unpacked: 4_544_640 }),
  }),
});

for (const [name, { budget }] of Object.entries(packageContentRules)) {
  validateSizeBudget(`${name} size budget`, budget, ['packed', 'unpacked']);
}

export function packageContentBudget(name) {
  return animationTarballBudget(name, packageContentRules[name].budget);
}

// Every tarball carries these; npm adds the first, a release requires the rest.
const ALWAYS_REACHED = Object.freeze(['package.json', 'LICENSE', 'NOTICE', 'README.md']);

const basename = (path) => path.slice(path.lastIndexOf('/') + 1);
const directories = (path) => path.split('/').slice(0, -1);
const inDirectory = (names) => (path) => directories(path).some((name) => names.includes(name));

// [what it is, how to recognise its path, what to do instead]
const FORBIDDEN_PATHS = Object.freeze([
  [
    'TypeScript build info',
    (path) => path.endsWith('.tsbuildinfo'),
    'keep tsBuildInfoFile outside the files the package packs',
  ],
  [
    'an absolute build path',
    (path) => /(?:^|\/)(?:home|Users)\//u.test(path) || /(?:^|\/)[A-Za-z]:(?:\/|$)/u.test(path),
    'compile only the package sources, so no output path is derived from the build machine',
  ],
  [
    'Stencil build cache',
    inDirectory(['.stencil']),
    'compile only the package sources, so nothing is emitted from .stencil',
  ],
  [
    'stories',
    (path) => basename(path).includes('.stories.'),
    'keep stories out of the compiled program',
  ],
  [
    'tests',
    (path) =>
      /\.(?:spec|test)\./u.test(basename(path)) ||
      inDirectory([
        '__screenshots__',
        '__snapshots__',
        '__tests__',
        'browser-tests',
        'test',
        'tests',
      ])(path),
    'keep tests out of the compiled program',
  ],
  [
    'fixtures',
    inDirectory(['__fixtures__', 'fixtures']),
    'keep fixtures out of the compiled program',
  ],
  [
    'galleries',
    (path) => /^galler(?:y|ies)\./u.test(basename(path)),
    'keep galleries out of the compiled program',
  ],
  [
    'size-limit entries',
    inDirectory(['size-limit']),
    'keep size-limit entries out of the compiled program',
  ],
]);

const DECLARATION = /\.d\.[cm]?ts$/u;
const SCRIPT = /\.[cm]?js$/u;
const STYLESHEET = /\.css$/u;
// An absolute path where a string, a parenthesis, an assignment or whitespace
// begins, so that a URL such as https://example.com/home/ does not count.
const ABSOLUTE_PATH_IN_TEXT = /(?:^|[\s'"`(=])(?:\/(?:home|Users)\/|[A-Za-z]:[\\/])/mu;

function describe(name, label, paths, remedy) {
  const shown = paths.slice(0, 5).map((path) => `package/${path}`);
  const more = paths.length > shown.length ? ` and ${paths.length - shown.length} more` : '';
  return `${name} tarball ships ${label} ${shown.join(', ')}${more}; ${remedy}`;
}

function text(bytes) {
  return bytes.toString('utf8');
}

function sourceMap(bytes) {
  try {
    const map = JSON.parse(text(bytes));
    return map !== null && typeof map === 'object' && Array.isArray(map.sources) ? map : null;
  } catch {
    return null;
  }
}

// A map embeds every source it names: the sources are not published.
function embedsSources(map) {
  return (
    map !== null &&
    Array.isArray(map.sourcesContent) &&
    map.sourcesContent.length === map.sources.length &&
    map.sourcesContent.every((source) => typeof source === 'string')
  );
}

const ABSOLUTE_SOURCE = /^(?:\/|[A-Za-z]:[\\/]|file:)/u;

// The packed paths the source-map links of a script, declaration or
// stylesheet name. An inline (data:) or remote map is not a packed file.
function sourceMapTargets(path, bytes) {
  const source = text(bytes);
  const links = STYLESHEET.test(path)
    ? [...matches(SOURCE_MAP_BLOCK, source, 1)]
    : SCRIPT.test(path) || DECLARATION.test(path)
      ? [...matches(SOURCE_MAP_LINE, source, 1)]
      : [];
  return links
    .filter((link) => !/^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/|#)/u.test(link))
    .map((link) => posix.normalize(posix.join(posix.dirname(path), link.replace(/[?#].*$/su, ''))));
}

// ---------------------------------------------------------------- references

const STATIC_SPECIFIER = /\b(?:from|import)\s*(['"])([^'"\r\n]+)\1/gu;
const REQUIRE_SPECIFIER = /\brequire\s*\(\s*(['"])([^'"\r\n]+)\1\s*\)/gu;
const URL_SPECIFIER = /\bnew\s+URL\s*\(\s*(['"])([^'"\r\n]+)\1\s*,\s*import\.meta\.url\s*\)/gu;
const REFERENCE_PATH = /\/\/\/\s*<reference\s+path\s*=\s*(['"])([^'"\r\n]+)\1/gu;
const SOURCE_MAP_LINE = /^\/\/[#@]\s*sourceMappingURL=(\S+)\s*$/gmu;
const SOURCE_MAP_BLOCK = /\/\*[#@]\s*sourceMappingURL=(\S+?)\s*\*\//gu;
const CSS_IMPORT = /@import\s+(?:url\(\s*)?(['"]?)([^'")\s;]+)\1/gu;
const CSS_URL = /\burl\(\s*(['"]?)([^'")\s]+)\1\s*\)/gu;
const DYNAMIC_IMPORT = /\bimport\s*\(/gu;

function* matches(pattern, source, group = 2) {
  for (const match of source.matchAll(pattern)) yield match[group];
}

// Skips whitespace and comments from `index`; returns the next index.
function skipTrivia(source, index) {
  let position = index;
  while (position < source.length) {
    if (/\s/u.test(source[position])) position += 1;
    else if (source.startsWith('/*', position)) {
      const end = source.indexOf('*/', position + 2);
      position = end === -1 ? source.length : end + 2;
    } else if (source.startsWith('//', position)) {
      const end = source.indexOf('\n', position);
      position = end === -1 ? source.length : end + 1;
    } else break;
  }
  return position;
}

// The argument of `import(` when it is a string or a template literal: a
// template literal becomes a pattern in which each substitution is `*`.
function dynamicImportArgument(source, index) {
  const start = skipTrivia(source, index);
  const quote = source[start];
  if (quote === "'" || quote === '"') {
    const end = source.indexOf(quote, start + 1);
    if (end === -1) return undefined;
    const value = source.slice(start + 1, end);
    return /[\r\n]/u.test(value) ? undefined : { specifier: value, pattern: false };
  }
  if (quote !== '`') return undefined;
  let pattern = '';
  let position = start + 1;
  while (position < source.length) {
    const character = source[position];
    if (character === '`') return { specifier: pattern, pattern: pattern.includes('*') };
    if (character === '\\') {
      pattern += source[position + 1] ?? '';
      position += 2;
    } else if (character === '$' && source[position + 1] === '{') {
      let depth = 1;
      position += 2;
      while (position < source.length && depth > 0) {
        if (source[position] === '{') depth += 1;
        else if (source[position] === '}') depth -= 1;
        position += 1;
      }
      if (!pattern.endsWith('*')) pattern += '*';
    } else {
      pattern += character;
      position += 1;
    }
  }
  return undefined;
}

function* references(path, bytes) {
  const isDeclaration = DECLARATION.test(path);
  if (isDeclaration || SCRIPT.test(path)) {
    const source = text(bytes);
    const kind = isDeclaration ? 'declaration' : 'module';
    for (const specifier of matches(STATIC_SPECIFIER, source)) yield { specifier, kind };
    for (const match of source.matchAll(DYNAMIC_IMPORT)) {
      const argument = dynamicImportArgument(source, match.index + match[0].length);
      if (argument !== undefined) yield { ...argument, kind };
    }
    for (const specifier of matches(SOURCE_MAP_LINE, source, 1)) yield { specifier, kind: 'asset' };
    if (isDeclaration) {
      for (const specifier of matches(REFERENCE_PATH, source)) yield { specifier, kind };
    } else {
      for (const specifier of matches(REQUIRE_SPECIFIER, source)) yield { specifier, kind };
      for (const specifier of matches(URL_SPECIFIER, source)) yield { specifier, kind: 'asset' };
    }
  } else if (STYLESHEET.test(path)) {
    const source = text(bytes);
    for (const specifier of matches(CSS_IMPORT, source)) yield { specifier, kind: 'asset' };
    for (const specifier of matches(CSS_URL, source)) yield { specifier, kind: 'asset' };
    for (const specifier of matches(SOURCE_MAP_BLOCK, source, 1))
      yield { specifier, kind: 'asset' };
  }
}

// Whether `text` matches `pattern`, in which each `*` stands for at least
// `shortest` characters. Patterns come from tarball contents, so this is a
// linear scan, never a regular expression built from them.
function globMatches(text, pattern, shortest) {
  const parts = pattern.split('*');
  if (parts.length === 1) return text === pattern;
  const first = parts[0];
  const last = parts.at(-1);
  const end = text.length - last.length;
  if (!text.startsWith(first) || !text.endsWith(last) || end < first.length) return false;
  let position = first.length;
  for (const part of parts.slice(1, -1)) {
    const index = text.indexOf(part, position + shortest);
    if (index === -1 || index + part.length > end) return false;
    position = index + part.length;
  }
  return end - position >= shortest;
}

// An exports pattern's `*` spans directories and names at least one
// character; a template-literal import's substitution stays within one path
// segment and may be empty.
const exportsPattern = (pattern) => (path) => globMatches(path, pattern, 1);
const importPattern = (pattern) => (path) => {
  const parts = pattern.split('/');
  const segments = path.split('/');
  return (
    parts.length === segments.length &&
    parts.every((part, index) => globMatches(segments[index], part, 0))
  );
};

// The packed paths a relative reference from `from` can name, most specific first.
function candidates(from, { specifier, kind }) {
  const target = specifier.replace(/[?#].*$/su, '');
  const resolved = posix.normalize(posix.join(posix.dirname(from), target));
  if (kind === 'declaration') {
    return [
      resolved.replace(/\.([cm]?)js$/u, '.d.$1ts'),
      resolved.replace(/\.([cm]?)ts$/u, '.d.$1ts'),
      `${resolved}.d.ts`,
      `${resolved}/index.d.ts`,
      resolved,
    ];
  }
  if (kind === 'module') {
    return [resolved, `${resolved}.js`, `${resolved}.mjs`, `${resolved}/index.js`];
  }
  return [resolved];
}

// A module specifier is relative only with ./ or ../; an asset reference (a
// source map, a stylesheet url()) is relative unless it has a scheme, starts
// at the root or names a fragment.
const isRelative = ({ specifier, kind }) =>
  kind === 'asset'
    ? !/^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/|#)/u.test(specifier)
    : specifier.startsWith('./') || specifier.startsWith('../');

// TypeScript pairs a module with its declaration file: reaching one reaches
// the other, so a compiled package keeps each module and declaration together.
function counterparts(path) {
  const module = /^(.*)\.([cm]?)js$/u.exec(path);
  if (module) return [`${module[1]}.d.${module[2]}ts`];
  const declaration = /^(.*)\.d\.([cm]?)ts$/u.exec(path);
  if (declaration) return [`${declaration[1]}.${declaration[2]}js`];
  return [];
}

// Every string a manifest field or the exports map points at.
function manifestTargets(manifest) {
  const targets = [];
  const collect = (value) => {
    if (typeof value === 'string') targets.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value !== null && typeof value === 'object') Object.values(value).forEach(collect);
  };
  for (const field of ['main', 'module', 'types', 'typings', 'browser', 'customElements']) {
    if (typeof manifest[field] === 'string') targets.push(manifest[field]);
  }
  collect(manifest.bin);
  collect(manifest.exports);
  return targets.map((target) => posix.normalize(target.replace(/^\.\//u, '')));
}

/** The packed paths a consumer can reach, from the manifest and the declared assets inward. */
export function reachablePaths(files, manifest, assets) {
  const paths = [...files.keys()];
  const reached = new Set();
  const queue = [];
  const reach = (path) => {
    if (files.has(path) && !reached.has(path)) {
      reached.add(path);
      queue.push(path);
    }
  };
  const reachPattern = (matches) => {
    for (const path of paths) if (matches(path)) reach(path);
  };
  ALWAYS_REACHED.forEach(reach);
  for (const asset of assets) {
    if (asset.endsWith('/')) paths.filter((path) => path.startsWith(asset)).forEach(reach);
    else reach(asset);
  }
  for (const target of manifestTargets(manifest)) {
    if (target.includes('*')) reachPattern(exportsPattern(target));
    else reach(target);
  }
  while (queue.length > 0) {
    const from = queue.pop();
    counterparts(from).forEach(reach);
    for (const reference of references(from, files.get(from))) {
      if (!isRelative(reference)) continue;
      if (reference.pattern) {
        const resolved = posix.normalize(posix.join(posix.dirname(from), reference.specifier));
        reachPattern(importPattern(resolved));
        continue;
      }
      const found = candidates(from, reference).find((path) => files.has(path));
      if (found !== undefined) reach(found);
    }
  }
  return reached;
}

// The Nx project, build scripts and development dependencies only matter in
// this repository (scripts/release/stage-package.mjs removes them).
function repositoryManifestFields(bytes) {
  if (bytes === undefined) return [];
  let manifest;
  try {
    manifest = JSON.parse(text(bytes));
  } catch {
    return [];
  }
  if (manifest === null || typeof manifest !== 'object') return [];
  return ['devDependencies', 'nx', 'scripts'].filter((field) => Object.hasOwn(manifest, field));
}

// npm shows the README on the package page: a relative link that names a file
// outside the tarball is broken there.
function readmeLinksOutsidePackage(files) {
  const readme = files.get('README.md');
  if (readme === undefined) return [];
  const links = [...text(readme).matchAll(/\]\(([^)\s]+)\)/gu)].map(([, href]) => href);
  return [
    ...new Set(
      links.filter((href) => {
        if (/^(?:[A-Za-z][A-Za-z0-9+.-]*:|#|\/)/u.test(href)) return false;
        const target = posix.normalize(href.replace(/[?#].*$/su, ''));
        return !files.has(target);
      }),
    ),
  ];
}

/**
 * Yield the rules a packed tarball breaks in diagnostic order.
 * `entries` are the parsed tar entries (names under `package/`), `packedSize`
 * the gzip tarball length.
 */
export function* packageContentViolations(name, entries, packedSize) {
  const rules = packageContentRules[name];
  if (rules === undefined) {
    yield `${name} has no package content rules`;
    return;
  }
  const files = new Map();
  for (const entry of entries) {
    if (entry.type === '0' && entry.name.startsWith('package/')) {
      files.set(entry.name.slice('package/'.length), entry.bytes);
    }
  }
  const paths = [...files.keys()].sort();

  const repositoryFields = repositoryManifestFields(files.get('package.json'));
  if (repositoryFields.length > 0) {
    yield `${name} package.json carries repository fields ${repositoryFields.join(', ')}; stage the release manifest without them`;
  }

  const unpackedLinks = readmeLinksOutsidePackage(files);
  if (unpackedLinks.length > 0) {
    yield `${name} README.md links to files the tarball does not ship: ${unpackedLinks.slice(0, 5).join(', ')}; use absolute repository URLs`;
  }

  for (const [label, test, remedy] of FORBIDDEN_PATHS) {
    const found = paths.filter(test);
    if (found.length > 0) yield describe(name, label, found, remedy);
  }
  const absolute = paths.filter(
    (path) => DECLARATION.test(path) && ABSOLUTE_PATH_IN_TEXT.test(text(files.get(path))),
  );
  if (absolute.length > 0) {
    yield describe(
      name,
      'declarations naming an absolute build path in',
      absolute,
      'emit declarations only for the package sources',
    );
  }
  const sourceMaps = paths
    .filter((path) => path.endsWith('.map'))
    .map((path) => [path, sourceMap(files.get(path))]);
  const absoluteSources = sourceMaps
    .filter(([, map]) => map?.sources.some((source) => ABSOLUTE_SOURCE.test(String(source))))
    .map(([path]) => path);
  if (absoluteSources.length > 0) {
    yield describe(
      name,
      'source maps naming an absolute build path in',
      absoluteSources,
      'map the sources relative to the output',
    );
  }
  const maps = sourceMaps.filter(([, map]) => !embedsSources(map)).map(([path]) => path);
  if (maps.length > 0) {
    yield describe(
      name,
      'source maps without their sources',
      maps,
      'embed sourcesContent (inlineSources) in every published source map',
    );
  }
  const dangling = paths.filter((path) =>
    sourceMapTargets(path, files.get(path)).some((target) => !files.has(target)),
  );
  if (dangling.length > 0) {
    yield describe(
      name,
      'links to source maps it does not ship in',
      dangling,
      'drop the sourceMappingURL comment: no package publishes a source map (#827)',
    );
  }
  let manifest;
  try {
    manifest = JSON.parse(text(files.get('package.json') ?? Buffer.from('null')));
  } catch {
    manifest = null;
  }
  if (manifest === null || typeof manifest !== 'object') {
    yield `${name} tarball has no readable package/package.json`;
  } else {
    const reached = reachablePaths(files, manifest, rules.assets);
    const unreachable = paths.filter((path) => !reached.has(path));
    if (unreachable.length > 0) {
      yield describe(
        name,
        'files no export, manifest field, metadata asset or import reaches',
        unreachable,
        'stop packing them, or declare the entry point that uses them',
      );
    }
  }

  const unpackedSize = [...files.values()].reduce((total, bytes) => total + bytes.length, 0);
  const budget = packageContentBudget(name);
  if (packedSize > budget.packed) {
    yield `${name} tarball is ${packedSize} B, over its ${budget.packed} B budget; raising it needs the founder's approval`;
  }
  if (unpackedSize > budget.unpacked) {
    yield `${name} unpacks to ${unpackedSize} B, over its ${budget.unpacked} B budget; raising it needs the founder's approval`;
  }
}

/** The first broken rule for callers that only need to fail closed. */
export function packageContentViolation(name, entries, packedSize) {
  return packageContentViolations(name, entries, packedSize).next().value;
}
