import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { readAnimationScenes } from '../../packages/animation/scripts/scene-budgets.mjs';
import { readComponentMetadataByTag } from '../../packages/elements/scripts/component-metadata.mjs';
import { SSR_CLIENT_BROTLI_ALLOWANCE } from '../../packages/elements/scripts/ssr-policy.mjs';
import { validateSizeBudget } from './size-budget-values.mjs';

// The pre-discovery ceilings include the headroom already granted to shared
// code and existing components. Keep that headroom fixed. Merge main and
// measure the same generated artifacts with and without the component change.
// Record and review only its measured positive marginal bytes in component.json
// under sizeBudget. Rebase these constants only for approved shared-code growth.
const BASE_BUDGETS = {
  // Document 2's batch (2026-11-20) measured the MCP Apps document at 1,404,541 /
  // 343,083 / 262,075 B and kimen-mcp at 3,802,610 / 746,808 / 524,979 B, more than
  // the per-component allowances (many measured against an older main). The base
  // absorbs that approved growth so the release can ship; re-measuring each
  // component's marginal is a follow-up.
  // Plus about 1% for Linux CI's zlib/brotli output, which differs slightly from macOS.
  // Spec 152 (guardrail containment, approved 2026-11-20) measured against
  // main 61eb8d2b: the reference and form-action checks in the shared catalog
  // code add 1,383 / 349 / 306 B to the MCP Apps document and 3,176 / 697 /
  // 341 B to kimen-mcp.
  // The glyphs components draw themselves had been dropped from both by an undeclared
  // side effect; restoring them (2026-11-20) measured +859 B raw for the document and
  // +879 B raw for kimen-mcp, which the raw bases absorb. The compressed growth fits.
  // Deriving the 500-step alphas from their ramp with color-mix() (0.1.1 integrator
  // feedback, item 1; approved 2026-11-21) measured +1,066 B raw for kimen-mcp, which
  // embeds the token stylesheets; the raw base absorbs it. The compressed growth fits,
  // and the MCP Apps document stays within its base.
  // Spec 153 (action collect, approved 2026-11-21) measured against main
  // 618df310: the collect checks, the dispatch-time validity gate and the agent
  // texts add 2,350 / 744 / 685 B to the MCP Apps document and 5,770 / 1,764 /
  // 1,285 B to kimen-mcp, which also carries the document.
  // Spec 157 (MCP Apps live updates, approved 2026-11-21) paints the document through
  // the live surface, which the bundler dropped before because nothing imported it,
  // so the live-surface code of specs 035 and 155 now ships in both. Measured against
  // main f79f91f1 on macOS: +18,218 / 5,856 / 4,981 B for the document and
  // +18,736 / 5,951 / 5,025 B for kimen-mcp, added here exactly so the headroom stays
  // what it was. The founder approved re-basing by the cost measured there (2026-11-21).
  // Spec 154 (action per event, approved 2026-11-21) measured against main
  // fb7f11c0: the per-event wiring and checks, now in the live surface the document
  // ships too, and the agent texts add 1,156 / 331 / 300 B to the MCP Apps document
  // and 4,166 / 1,109 / 974 B to kimen-mcp.
  // Spec 155 Task 4 (the live surface's reset op) measured against main
  // 0b5c847c on macOS: +1,197 / 337 / 298 B for the document and +1,197 / 342 /
  // 299 B for kimen-mcp, added here exactly so the headroom stays what it was.
  // The founder approved re-basing all three metrics by that cost (2026-11-22).
  // Spec 158 (read-only native tables, approved 2026-11-22) measured against main
  // 3556b3dd on macOS: the seven catalog entries, the table content model, the
  // emitter's self-validating example and, in kimen-mcp only, the guide's table
  // section add 5,553 / 1,495 / 1,190 B to the MCP Apps document and 13,334 /
  // 3,250 / 2,121 B to kimen-mcp, which carries the document and its own catalog.
  // The founder approved re-basing all three metrics by that cost (2026-11-22).
  // Spec 161 (an action is a report, approved 2026-11-24) measured against main
  // 3329aea1 on macOS: the event descriptions that say when eight events fire
  // without a gesture add 518 / 198 / 146 B to the MCP Apps document and
  // 1,044 / 307 / 99 B to kimen-mcp, which carries the document and its own
  // catalog. The founder approved re-basing all three metrics by that cost
  // (2026-11-24).
  // Spec 162 (action-rate budget, approved 2026-11-24) measured against main
  // e96a74d5 on macOS: the per-surface token bucket in the shared catalog code,
  // its diagnostic, the bridge's fired-on revision and the host's local actions
  // add 1,472 / 672 / 420 B to the MCP Apps document and 1,661 / 735 / 355 B to
  // kimen-mcp, added here exactly so the headroom stays what it was. The founder
  // approved re-basing all three metrics by that cost, two review fixes included
  // (2026-11-24).
  // Preference modes over themes (integrator feedback 0.1.3, item 1) measured
  // against main 14909122 on macOS: the 37 mode tokens and the important mode
  // rules grow the embedded onmars stylesheet, adding 5,131 / 434 / 539 B to the
  // MCP Apps document and 5,131 / 407 / 420 B to kimen-mcp, on top of specs 161
  // and 162. Approved by the founder (2026-11-24).
  // Spec 163 (MCP Apps waiting placeholder, approved 2026-11-24) measured against
  // main aa00748e on macOS: the text-free skeleton, its busy mark and the timer
  // that stills it add 358 / 127 / 93 B to the MCP Apps document and 358 / 123 /
  // 329 B to kimen-mcp. Only the document's raw bytes outgrew their headroom
  // (154 B left on that main); the founder approved re-basing that one metric by
  // the 358 B the placeholder costs (2026-11-24, «Sí, sube 358 B»), added on top
  // of the preference-modes base above.
  // The lean catalog runtime (2026-11-25) re-based both DOWN, measured on macOS:
  // the catalog parses with zod/mini, imported as a module namespace (the
  // server's `import { z } from 'zod'` pulled in all of classic zod), and its
  // validator and renderer read the generated structure without the guidance
  // prose. Against main b1382831 the document was 1,527,736 / 374,475 /
  // 283,998 B and kimen-mcp 3,993,653 / 791,451 / 551,735 B; with the change,
  // merged with main 15af665b (0.3.0, spec 165), they measure 1,296,064 /
  // 299,593 / 224,886 B and 3,222,799 / 642,510 / 474,809 B. Each limit (base
  // plus the component allowances) is that size plus about 1 % of gzip and
  // brotli for Linux CI's output and 0.1 % of raw bytes, which esbuild emits
  // alike everywhere: 1,297,361 / 302,589 / 227,135 and 3,226,022 / 648,936 /
  // 479,558 B.
  // The per-component modules' Stencil runtime compiled for Kimen
  // (externalRuntime: false, 2026-11-25) measured against main ac20a900 on
  // macOS: -45,945 / 15,040 / 13,040 B for the document and -46,089 / 14,995 /
  // 13,015 B for kimen-mcp, taken off here exactly so the headroom stays what
  // it was.
  // Dropping private foundations on 2026-11-26 measured 1,232,198 / 282,366 /
  // 210,069 B for the document and 3,158,789 / 625,295 / 460,045 B for
  // kimen-mcp. The bases give those totals 0.1% raw and 1% compressed headroom
  // after the existing component allowances are added.
  // Short vDOM keys reduced those artifacts to 1,219,810 / 270,846 /
  // 202,532 B and 3,146,401 / 613,611 / 452,333 B against main 955eda0d,
  // with the same headroom after adding the component allowances.
  // Shared shadow styles reduce the document to 1,190,231 / 265,998 /
  // 202,174 B and kimen-mcp to 3,116,544 / 608,851 / 452,205 B. The totals
  // include component allowances and 0.1% raw and 1% compressed headroom.
  // Integrator feedback 0.6.0, measured together against ec60e8a8.
  // The component metadata accounts for the raw button and top-nav growth.
  // These bases absorb the remaining shared cost, with the v0.6.0 headroom.
  // Kimen 0.8.0 train: independent lot measurements underestimate the
  // integrated raw MCP documents and executable and the guarded host's raw
  // and gzip output. Raise only the measured overruns, with the established
  // local-to-CI and release-version headroom. Component allowances still apply.
  // The v0.8.0 release PR #712 on main a2a4e4dc plus the version bump measured
  // 1,975,620 / 471,849 / 352,610 B for the MCP Apps document, 242,207 / 66,642 /
  // 57,955 B for data, 382,857 / 86,562 / 72,551 B for form, 4,282,347 / 939,727 /
  // 706,088 B for kimen-mcp, and 270,270 / 63,288 / 54,401 B for the GenUI host
  // (raw / gzip level 9 with bundled zlib / Brotli). CI exceeded the Brotli
  // limits of 352,572 B for the document and 705,993 B for kimen-mcp by 38 B and
  // 95 B. Bring limits short of 0.1% raw or 1% compressed headroom up to those
  // margins after allowances, rounded up, as approved by the founder (2026-12-01).
  mcpApps: { raw: 481_175, gzip: 83_355, brotli: 69_470 },
  mcpAppsData: { raw: 341_934, gzip: 70_971, brotli: 60_753 },
  mcpAppsForm: { raw: 430_159, gzip: 86_340, brotli: 71_949 },
  mcpServer: { raw: 1_677_019, gzip: 320_020, brotli: 309_099 },
  // A browser host that validates and renders agent specs (validateUiSpec and
  // renderUiSpec from the packed @kimen/catalog, bundled for production:
  // packages/catalog/scripts/host-weight.mjs). Set on 2026-11-25 at what it
  // measured on macOS with the lean runtime above, merged with main 15af665b,
  // 125,455 / 29,479 / 25,933 B (715,883 / 169,806 / 136,980 B before), with the
  // same margins. No component declares an allowance here: a component that
  // joins the catalog grows the host by its structure, so re-base this by the
  // cost it measures.
  genuiHost: { raw: 128_208, gzip: 30_848, brotli: 26_454 },
  // #316 and #341 together measured 5.30 kB for Material 3 after regeneration.
  // Document 2's shared semantic tokens (radii, popup, floating-list, feature-tile…) added
  // about 420 B of onmars growth no single component owns; approved 2026-11-20 to publish.
  // Document 2's batch 2 (Sources, InteractiveList, InputVariants, FullscreenDialog)
  // measured 20,246 B together with Carousel, 80 B more than the sum of the marginals
  // each measured alone: minified and brotlied, the combined additions compress worse.
  // Preference modes over themes measured +348 B for onmars (20,284 to 20,632 B
  // minified and brotlied) and -223 B for material3, which no longer re-asserts
  // its mode values. Pending founder approval.
  // Dropping private foundations measured 18,868 B for onmars and 5,340 B
  // for material3. Their limits add 1% after component allowances.
  tokenStylesheets: { onmars: 11_747, material3: 5_180, base: 250 },
  // Spec 166's split sheets, approved by the founder on 2026-11-25: the core,
  // a page with ki-button (core and its sheet), the ten-component page of the
  // weight report (core and its fourteen sheets), and a ceiling for every tag
  // sheet. Fixed: no component marginal adds to them. Measured on macOS at
  // 6,812 / 8,075 / 11,187 B and 1,971 B for the largest sheet (ki-prompt-input).
  tokenSheets: {
    core: 7_012,
    buttonPage: 8_331,
    tenComponentPage: 11_448,
    tagSheet: 2_200,
    // Spec 172: 1,988 B minified Brotli (+313 B for native button selectors
    // and disabled palettes), with the same 64 B margin as the native sheets.
    anchorButton: 2_052,
    // Spec 310: each minified Brotli stylesheet measurement plus 64 B.
    nativeFields: 2_463,
    nativeChip: 1_104,
    nativeChoices: 2_394,
  },
  // Whole pages, script and token stylesheets, in brotli bytes
  // (packages/elements/scripts/page-weight.mjs): one ki-button, and the ten
  // components of a typical form page. `pages` is the primary figure, the
  // documented token setup: the core and one sheet per tag the page writes
  // (spec 166, the default since the founder's approval of 2026-11-26).
  // `fullSheetPages` loads the full sheet instead, the simple alternative.
  // Shared shadow styles bring the button pages to 18,375 and 29,254 B
  // and the ten-component pages to 46,868 and 54,596 B. The limits add 1%.
  pages: {
    button: 18_902 + SSR_CLIENT_BROTLI_ALLOWANCE,
    tenComponents: 47_389 + SSR_CLIENT_BROTLI_ALLOWANCE,
  },
  fullSheetPages: {
    button: 29_936 + SSR_CLIENT_BROTLI_ALLOWANCE,
    tenComponents: 55_238 + SSR_CLIENT_BROTLI_ALLOWANCE,
  },
};

function validateBudgets(budgets) {
  for (const [target, limits] of Object.entries(budgets)) {
    validateSizeBudget(`Bundle budget ${target}`, limits);
  }
}

validateBudgets(BASE_BUDGETS);

// Shared byte deltas for the 0.6.0 integration batch against ec60e8a8.
// Component allowances cover the earlier raw MCP Apps changes. These deltas
// include the bundled checker, QA and live component tokens, preserving v0.6.0 headroom.
const INTEGRATOR_060_SHARED_DELTAS = {
  mcpApps: { raw: 3_932, gzip: 822, brotli: 516 },
  mcpAppsData: { raw: 430, gzip: 100, brotli: 76 },
  mcpAppsForm: { raw: 2_714, gzip: 357, brotli: 290 },
  mcpServer: { raw: 70_146, gzip: 20_525, brotli: 16_072 },
  genuiHost: { raw: 73, gzip: 10, brotli: 35 },
  tokenStylesheets: { onmars: 19, material3: 33 },
  tokenSheets: { core: -12, buttonPage: 42, tenComponentPage: 31 },
  pages: { button: 258, tenComponents: 265 },
  fullSheetPages: { button: 242, tenComponents: 265 },
};

// Shared byte deltas for the second integrator batch on 0.6.0 (lots D–P),
// measured on the combined branch after merging main at 64f08e3b. Each lot's
// component allowance covers its own growth; these cover what only the
// combination adds (compression is not additive), approved by the founder.
// Gzip is the CI runner's (Linux Node's bundled zlib), which compresses these
// documents a few hundred bytes larger than a macOS Homebrew build.
const INTEGRATOR_LOTS_D_P_SHARED_DELTAS = {
  mcpApps: { raw: 1_076, gzip: 1_431, brotli: 327 },
  mcpAppsData: { raw: 119 },
  mcpAppsForm: { gzip: 341 },
  genuiHost: { raw: 262 },
  fullSheetPages: { button: 98, tenComponents: 155 },
};

// Shared byte deltas for the third integrator batch on 0.6.0 (lots W1–W13), measured
// on the combined branch after merging main at b0403aab. As above, each lot's
// component allowance covers its own growth and these cover what only the
// combination adds; size raises for the batch were approved by the founder.
// Gzip is measured with Node's bundled zlib, as on the CI runner, plus 2 %.
const INTEGRATOR_LOTS_W_SHARED_DELTAS = {
  mcpApps: { raw: 1_585, gzip: 2_625, brotli: 2_107 },
  mcpAppsData: { raw: 979, brotli: 37 },
  mcpAppsForm: { raw: 1_299, gzip: 412, brotli: 425 },
  genuiHost: { raw: 131 },
  tokenStylesheets: { onmars: 145 },
  pages: { tenComponents: 353 },
  fullSheetPages: { button: 293, tenComponents: 538 },
};

// Shared byte deltas for the onmars essence batch (lots X0–X9, the mobile
// navigation height lot, their follow-ups and the semantic alias sweep), measured on the combined branch on top of main at 688970fe.
// Each lot's component allowance covers its own growth; these cover what only
// the combination adds, including the theme checker data kimen-mcp bundles.
// Size raises for the batch were approved by the founder. Gzip is Node's
// bundled zlib, as on the CI runner, plus 2 %. The form profile and kimen-mcp
// Brotli figures also hold release headroom: the v0.7.0 release commit (version
// and docs text the bundles embed) moved them by +31 and +97 B over a
// zero-headroom limit, so they carry those bytes plus 128 and 512 B.
const ONMARS_ESSENCE_SHARED_DELTAS = {
  mcpApps: { gzip: 986 },
  mcpAppsData: { gzip: 348, brotli: 410 },
  mcpAppsForm: { gzip: 312, brotli: 187 },
  mcpServer: { gzip: 6_116, brotli: 5_662 },
  genuiHost: { raw: 9 },
  tokenStylesheets: { onmars: 49, material3: 30 },
  pages: { button: 41, tenComponents: 45 },
  fullSheetPages: { button: 120, tenComponents: 120 },
};

// The Stencil runtime handing formDisabledCallback the element's own disabled
// state (WebKit delivers a stale one on upgrade), measured on macOS against
// main cc06a0ee, which left both ten-component pages at zero headroom: they
// grow by 59 B brotli; the button pages measure 10 B smaller.
const FORM_DISABLED_STATE_SHARED_DELTAS = {
  pages: { tenComponents: 59 },
  fullSheetPages: { tenComponents: 59 },
};

// The 0.7.1 engine fixes (live formDisabledCallback state, popover arrow) on
// the MCP Apps documents, gzip measured with Node's bundled zlib as on the CI
// runner: the full, form and data documents went 4, 12 and 16 B over their
// limits. Each carries its overrun plus 64 B.
const ENGINE_FIXES_071_SHARED_DELTAS = {
  mcpApps: { gzip: 68 },
  mcpAppsForm: { gzip: 76 },
  mcpAppsData: { gzip: 80 },
};

// Lot Z combines the eight 0.7.2 lots. These are the overruns left after the
// component allowances, with 64 B of CI compression margin per raised limit.
// Gzip uses Node's bundled zlib 1.3.1. The merged page contract measures
// 397 B Brotli, so it needs less than the sum of the separate CSS allowances.
const INTEGRATOR_072_SHARED_DELTAS = {
  mcpApps: { raw: 50, gzip: 160, brotli: 246 },
  mcpAppsData: { raw: 84, gzip: 122, brotli: 102 },
  mcpAppsForm: { raw: 106, gzip: 184, brotli: 108 },
  mcpServer: { raw: 12_651, brotli: 1_149 },
  // Lot Z2 adds 69 B for Y9: a measured 5 B overrun plus 64 B of headroom.
  genuiHost: { raw: 106 },
  tokenStylesheets: { base: -22 },
};

// Lot L0b embeds split tokens in the data and form profiles. The new ceilings
// use 208,558 / 56,582 / 49,040 B and 349,717 / 76,489 / 63,656 B respectively,
// plus 0.1% raw, 2% gzip (Node's bundled zlib 1.3.1), and 1% Brotli, rounded up.
// The full document and standalone server are byte-identical.
const PROFILE_TOKEN_SHARED_DELTAS = {
  mcpAppsData: { raw: -147_023, gzip: -14_403, brotli: -11_991 },
  mcpAppsForm: { raw: -104_223, gzip: -10_869, brotli: -9_495 },
};

// Lot L16a page patterns. Measured from the branch base under Node 26.5.0.
// Byte deltas below include 64 B per metric for build variance. The MCP
// server raw allowance also covers the base's measured 2,622 B overage.
// Stock form and data documents omit block expanders and their glyphs.
const PAGE_PATTERN_SHARED_DELTAS = {
  mcpApps: { raw: 28_237, gzip: 8_383, brotli: 6_946 },
  mcpAppsData: { raw: 4_206, gzip: 1_097, brotli: 948 },
  mcpAppsForm: { raw: 4_366, gzip: 944, brotli: 1_037 },
  mcpServer: { raw: 68_864, gzip: 18_265, brotli: 14_331 },
  genuiHost: { raw: 27_853, gzip: 8_289, brotli: 7_169 },
};

// Spec 263 measured after merging fb8b3ad3. These are overruns of the
// inherited ceilings: 776 / 219 B (raw / Brotli) for the full document,
// 476 and 459 B raw for data and form, and 1,704 / 650 B for kimen-mcp.
// The compacted kimen-mcp binary measures 3,125,236 / 647,680 / 491,446 B.
// Add 64 B on raised MCP Brotli ceilings for CI compression variance.
// The compacted GenUI host measures 126,795 / 29,783 / 26,229 B on macOS
// against 126,324 / 29,624 / 26,045 B on that same base. Its deltas preserve
// the inherited headroom for the shared validation and ARIA paths.
const KIMEN_A2UI_LIVE_SHARED_DELTAS = {
  mcpApps: { raw: 776, brotli: 283 },
  mcpAppsData: { raw: 476 },
  mcpAppsForm: { raw: 459 },
  mcpServer: { raw: 1_704, brotli: 714 },
  genuiHost: { raw: 471, gzip: 159, brotli: 184 },
};

// Lot L9 on fb8b3ad3, measured with bundled zlib to match Linux CI.
// The full document and server entries cover the difference between the
// assembled artifacts and the earlier component allowances, preserving main's
// headroom. The split profiles contain none of the new components. Their
// measured deltas cover the shared offline transcript validation.
const AI_MEDIA_SHARED_DELTAS = {
  mcpApps: { raw: 8, gzip: 108, brotli: 39 },
  mcpAppsData: { raw: 743, gzip: 181, brotli: 152 },
  mcpAppsForm: { raw: 743, gzip: 179, brotli: 198 },
  mcpServer: { raw: -25, gzip: 1_028, brotli: -170 },
};

// 0.8.0 train T2: the compressed MCP outputs and button page bundles
// need additional CI and release-version headroom after the lot refreshes.
const RELEASE_080_T2_SHARED_DELTAS = {
  mcpApps: { gzip: 3_649 },
  mcpServer: { gzip: 8_894, brotli: 2_454 },
  pages: { button: 160 },
  fullSheetPages: { button: 246 },
};

// Lot L16b and F16b. Raised limits cover the measured overrun plus 64 B each.
// Use the larger gzip result from Homebrew Node 26 and Node's bundled zlib.
// The data and form profiles fit their existing limits.
const REMAINING_PAGE_PATTERNS_SHARED_DELTAS = {
  mcpApps: { raw: 34_021, gzip: 9_916, brotli: 1_346 },
  mcpServer: { raw: 83_322, gzip: 23_044, brotli: 11_361 },
  genuiHost: { raw: 36_639, gzip: 9_417, brotli: 8_186 },
};

// 0.8.0 train T4 measured the integrated page patterns and browser fixes.
// Add 64 B above the measured raw and Brotli overruns.
const RELEASE_080_T4_SHARED_DELTAS = {
  mcpApps: { raw: 1_661, brotli: 1_916 },
  mcpServer: { raw: 3_772, brotli: 439 },
};

// 0.8.0 train T5 measures full MCP Apps at 1,975,105 raw bytes
// and kimen-mcp at 4,281,666 raw and 705,753 Brotli bytes.
// The three overrun limits retain 64 B above the measured artifacts.
const RELEASE_080_T5_SHARED_DELTAS = {
  mcpApps: { raw: 433 },
  mcpServer: { raw: 445, brotli: 204 },
};

// T6b measures 1,975,346 raw bytes for MCP Apps and 4,281,907 raw /
// 705,929 Brotli bytes for kimen-mcp. Keep 64 B above each overrun.
const RELEASE_080_T6B_SHARED_DELTAS = {
  mcpApps: { raw: 241 },
  mcpServer: { raw: 241, brotli: 176 },
};

// T7 measures 1,975,735 raw / 352,508 Brotli bytes for MCP Apps and
// 4,282,298 raw bytes for kimen-mcp. Keep 64 B above each overrun.
const RELEASE_080_T7_SHARED_DELTAS = {
  mcpApps: { raw: 389, brotli: 282 },
  mcpServer: { raw: 391 },
};

// Spec 264. Only the full token sheets carry the Animation palette and
// defaults. The compact Elements sheets and the base GenUI host retain their
// existing limits. Measured full sheets are 23,318 B onmars and 6,912 B Material 3.
// The button page that embeds the full sheet measures 34,516 B Brotli.
const ANIMATION_FULL_SHEET_DELTAS = {
  tokenStylesheets: { onmars: 304, material3: 111 },
  fullSheetPages: { button: 223 },
};

// Spec 274 brings the Explainer validator and the scene roster into the stdio bundle.
// The versioned train measures 4_419_539 / 957_405 / 722_957 B.
const ANIMATION_EXPLAINER_DELTAS = {
  mcpServer: { raw: 133_287, gzip: 8_581, brotli: 10_196 },
};

// Spec 275. The contained SVG renderer and discovery data extend the stdio build.
// Versioned startup measures 4_409_537 raw, 1_038_581 gzip and 751_444 Brotli bytes.
// The existing raw limit covers startup. Compressed limits leave room for compressor variance.
const ANIMATION_STORYBOARD_SHARED_DELTAS = {
  mcpServer: { raw: 0, gzip: 91_294, brotli: 32_155 },
};

// 0.9.0 corrections. Combined with the Animation corrections (#735), the
// opt-in registration (#747) and the native navigation lot (#742), the focus
// and landmark fixes bring kimen-mcp startup to 4_422_345 raw bytes, 2_428 B
// over the limit without this delta. With the native AI views (#746) also on
// main, the MCP Apps document measures 1_981_207 raw bytes, 291 B over its
// limit. Keep 64 B above each overrun.
const RELEASE_090_FOCUS_SHARED_DELTAS = {
  mcpApps: { raw: 355 },
  mcpServer: { raw: 2_492 },
};

// 0.9.0 visual corrections (F3). The round 5 MCP Apps document measures
// 1_986_445 raw bytes. With Data B and the board singular fix, startup
// measures 4_429_192 raw and 756_309 Brotli bytes with bundled zlib.
// Keep 64 B above the measured Brotli size.
const RELEASE_090_F3_SHARED_DELTAS = {
  mcpApps: { raw: 938 },
  mcpServer: { raw: 993, brotli: 735 },
};

// Native overlay composites. Their shared Elements behaviour modules (menu
// selection, notification read state, FAB scroll, show-more expansion and
// confirmation decision) combined with the 0.9.0 focus fixes bring the MCP Apps
// document to 1_981_440 raw bytes and kimen-mcp startup to 4_422_618, 169 B
// and 209 B over their limits. Keep 64 B above each overrun.
// Combined with Data B, startup Brotli measures 755_597 B against 755_500 B.
// The Overlay allowance keeps 64 B above that measurement.
const NATIVE_OVERLAY_COMPOSITES_SHARED_DELTAS = {
  mcpApps: { raw: 233 },
  mcpServer: { raw: 273, brotli: 161 },
};

// Catalog host options (spec 301), measured on main 1d23d9eb. The MCP Apps
// document and kimen-mcp startup measure 1_982_845 and 4_424_876 raw bytes,
// 663 B and 1_516 B over their main limits. Keep 64 B above each overrun.
const CATALOG_HOST_OPTIONS_SHARED_DELTAS = {
  mcpApps: { raw: 727 },
  mcpServer: { raw: 1_580 },
};

// Root catalog provenance puts MCP startup at 4,434,718 B raw and 757,905 B
// Brotli with bundled zlib. Keep 64 B above each measurement.
const ROOT_CATALOG_PROVENANCE_SHARED_DELTAS = {
  mcpServer: { raw: 170, brotli: 85 },
};

// Native data leaves. Their shared Elements behaviour modules (button group
// and pagination paint, timeline announcements) combined with the 0.9.0 focus
// fixes bring the MCP Apps document to 1_981_472 raw bytes and kimen-mcp
// startup to 4_422_650, 201 B and 241 B over their limits. Keep 64 B above
// each overrun.
const NATIVE_DATA_LEAVES_SHARED_DELTAS = {
  mcpApps: { raw: 265 },
  mcpServer: { raw: 305 },
};

// Native display content. Its shared Elements behaviour modules (card, list and
// image interaction, lightbox enlargement) combined with the 0.9.0 focus fixes
// bring the MCP Apps document to 1_981_584 raw bytes and kimen-mcp startup to
// 4_422_762, 313 B and 353 B over their limits. Keep 64 B above each overrun.
const NATIVE_DISPLAY_CONTENT_SHARED_DELTAS = {
  mcpApps: { raw: 377 },
  mcpServer: { raw: 417 },
};

// Native form composites. Their shared Elements behaviour modules (search
// requests, select and rating selection, slider transitions and form state)
// combined with the 0.9.0 focus fixes bring the MCP Apps document to
// 1_982_118 raw bytes and kimen-mcp startup to 4_423_296, 847 B and 887 B over
// their limits. Keep 64 B above each overrun.
const NATIVE_FORM_COMPOSITES_SHARED_DELTAS = {
  mcpApps: { raw: 911 },
  mcpServer: { raw: 951 },
};

// Navigation B shares the Elements navigation rules with React Native.
// The full MCP Apps resource measures 1_983_629 raw bytes after round 2,
// 78 B above the previous cap. After F2, startup for kimen-mcp measures
// 4_426_208 raw bytes and 755_758 Brotli bytes, 37 B and 258 B over its caps.
// Keep 64 B above each measurement.
const NATIVE_NAVIGATION_B_SHARED_DELTAS = {
  mcpApps: { raw: 142 },
  mcpServer: { raw: 101, brotli: 322 },
};

// The chart reading and table transition extractions also reach web bundles.
// With Navigation B and Overlays B, MCP Apps measured 1,984,543 B raw and
// MCP startup measured 4,426,573 B raw and 755,901 B Brotli. The existing
// Brotli caps cover the compressed bundles with at least 64 B to spare.
// The full-sheet table page still measures 60,884 B Brotli.
// After integrating F3 (#762), MCP Apps measures 1,987,021 B raw and MCP
// startup 4,429,797 B raw with bundled zlib. Keep 64 B above each.
const NATIVE_DATA_COMPOSITES_SHARED_DELTAS = {
  mcpApps: { raw: 201 },
  mcpServer: { raw: 202 },
  fullSheetPages: { tenComponents: 103 },
};

// Spec 308 shares transcript following, history actions, reply order and
// attachment rules with native. With F3 and bundled zlib, MCP Apps measures
// 1,987,625 raw bytes and startup measures 4,430,401 raw and 756,524 Brotli
// bytes. Preserve 64 bytes above the measurements where a cap needs room.
const NATIVE_AI_CONVERSATION_SHARED_DELTAS = {
  mcpApps: { raw: 805 },
  mcpServer: { raw: 806, brotli: 322 },
};

// The standalone avatar reservation measures 520 B Brotli in base.css and
// 34,665 B / 60,997 B on the full-sheet fixture pages. MCP embeds the same
// CSS: 1,988,888 B raw in Apps and 4,431,715 B in startup. Keep 64 B headroom.
const INITIAL_HTML_GEOMETRY_SHARED_DELTAS = {
  tokenStylesheets: { base: 184 },
  fullSheetPages: { button: 149, tenComponents: 113 },
  mcpApps: { raw: 1062 },
  mcpServer: { raw: 1112 },
};

// Explicit Card reflection and equal Avatar host boxes reach the shared MCP
// artifacts. Measured raw: 1,989,407 B Apps and 4,432,234 B startup, plus 64 B.
const INITIAL_HTML_GEOMETRY_REVIEW_SHARED_DELTAS = {
  mcpApps: { raw: 519 },
  mcpServer: { raw: 519 },
};

// Form default activation, Dialog focus and Select ARIA run in the shared web
// bundles. With bundled zlib, MCP Apps now measures 1,989,495 B raw and MCP
// startup measures 4,432,271 B raw and 757,579 B Brotli. The ten-component
// page measures 49,413 B Brotli with split tokens and 61,271 B with the full
// sheet. The affected caps allow 64 B above their measured sizes.
// With Navigation C and AI Composites merged, MCP Apps measures 476,758 B
// gzip and 356,438 B Brotli. Keep 64 B above both compressed measurements.
// The merged Wizard measures 32,415 B marginal and 38,707 B standalone.
const FORMS_DIALOG_SELECT_SHARED_DELTAS = {
  mcpApps: { raw: 1669, gzip: 254, brotli: 365 },
  mcpServer: { raw: 1668, brotli: 465 },
  pages: { tenComponents: 177 },
  fullSheetPages: { tenComponents: 387 },
};

// Spec 306 reuses Elements wizard and account rules in React Native.
// Combined with F3, Apps and startup measure 1,987,128 B and 4,429,904 B
// raw. Keep 64 B above each measurement.
const NATIVE_NAVIGATION_C_SHARED_DELTAS = {
  mcpApps: { raw: 308 },
  mcpServer: { raw: 309 },
};

// Native AI composites share the Elements citation, Markdown and transcript rules.
// With F3 merged, MCP Apps measures 1_987_102 raw bytes and startup 4_429_878.
// Keep 64 B above the measured raw sizes. Compressed and tarball sizes fit
// their existing limits.
const NATIVE_AI_COMPOSITES_SHARED_DELTAS = {
  mcpApps: { raw: 282 },
  mcpServer: { raw: 283 },
};

// Select's managed positioning is bundled into the full and form surfaces.
// Bundled zlib measurements plus 64 B give the ceilings below. The same
// positioner reaches the standalone Select and its Wizard, Filter Bar, Form
// and Time Slot Picker consumers. Their component ceilings use the same headroom.
const SELECT_COMPATIBILITY_SHARED_DELTAS = {
  mcpApps: { raw: 1833, gzip: 500, brotli: 403 },
  mcpAppsForm: { raw: 7595, gzip: 2433, brotli: 1979 },
  mcpServer: { raw: 1831, gzip: 401, brotli: 253 },
  pages: { tenComponents: 2310 },
  fullSheetPages: { tenComponents: 2310 },
};

// Select's equal-write bridge ships in the shared Stencil client. Managed
// overlays also share position tracking. Rebase the affected component and
// surface ceilings to the bundled-zlib measurements plus 64 bytes. Combined
// MCP startup gzip measured 1,050,151 bytes before the allowance.
const SELECT_REVIEW_SHARED_DELTAS = {
  mcpApps: { raw: 917, gzip: 365, brotli: 103 },
  mcpAppsForm: { raw: 935, gzip: 552, brotli: 303 },
  mcpServer: { raw: 918, gzip: 431, brotli: 587 },
  pages: { tenComponents: 301 },
  fullSheetPages: { tenComponents: 301 },
};

// These artifacts carry the same hydration-ready Elements browser runtime.
const SSR_CLIENT_EMBEDDED_DELTA = Object.freeze({
  raw: 10_000,
  gzip: 3_900,
  brotli: SSR_CLIENT_BROTLI_ALLOWANCE,
});
const SSR_CLIENT_SHARED_DELTAS = {
  mcpApps: SSR_CLIENT_EMBEDDED_DELTA,
  mcpAppsData: SSR_CLIENT_EMBEDDED_DELTA,
  mcpAppsForm: SSR_CLIENT_EMBEDDED_DELTA,
  mcpServer: SSR_CLIENT_EMBEDDED_DELTA,
};

// Spec 294 shares the URL origin boundary with native. With bundled zlib,
// startup measures 757_279 Brotli bytes. Keep 64 B above that measurement.
const NATIVE_GENUI_ORIGIN_SHARED_DELTAS = {
  mcpServer: { brotli: 165 },
};

// ToolCall disclosure and CodeBlock clipboard changes carry into the MCP bundles.
// With bundled zlib, MCP Apps measures 1,988,413 B raw and MCP startup measures
// 4,431,342 B raw and 757,201 B Brotli. Allow 64 B above each overrun.
const TOOL_CALL_AND_CLIPBOARD_SHARED_DELTAS = {
  mcpApps: { raw: 587 },
  mcpServer: { raw: 739, brotli: 87 },
};

// ToolCall activation, reconnection and focus handling bring MCP Apps to
// 1,988,748 B raw and MCP startup to 4,431,677 B raw with bundled zlib.
// Keep 64 B above each measurement.
const TOOL_CALL_DISCLOSURE_SHARED_DELTAS = {
  mcpApps: { raw: 335 },
  mcpServer: { raw: 335 },
};

// Click cancellation and focus restoration bring MCP Apps to 1,989,357 B
// raw and MCP startup to 4,432,288 B raw with bundled zlib. Keep 64 B above
// each measurement.
const TOOL_CALL_CANCELLATION_AND_FOCUS_SHARED_DELTAS = {
  mcpApps: { raw: 609 },
  mcpServer: { raw: 611 },
};

// With specs 306 and 307 merged, MCP Apps measures 356,314 B Brotli.
// Keep 64 B above that measurement.
const TOOL_CALL_NATIVE_MERGE_SHARED_DELTAS = {
  mcpApps: { brotli: 241 },
};

// Merging the forms and dialog fixes (#768) with these additions brings MCP
// Apps to 477,187 B gzip and 356,816 B Brotli, and MCP startup to
// 1,049,319 B gzip and 757,820 B Brotli with bundled zlib. Keep 64 B above
// each combined measurement.
const TOOL_CALL_FORMS_MERGE_SHARED_DELTAS = {
  mcpApps: { gzip: 429, brotli: 137 },
  mcpServer: { gzip: 383, brotli: 154 },
};

// Lot I8. Measured from the complete bundles with bundled zlib. Each
// delta raises an exceeded limit to measured bytes plus 64.
const CONTROL_STATE_SHARED_DELTAS = {
  mcpApps: { raw: 2562, brotli: 378 },
  mcpAppsForm: { raw: 438 },
  mcpServer: { raw: 2600, brotli: 361 },
  pages: { button: 362, tenComponents: 284 },
  fullSheetPages: { button: 492, tenComponents: 494 },
};

// Lot I8 review. Menu teardown and controlled input cancellation raised
// the shared bundles and seven component entries. Updated ceilings are
// measured bytes plus 64, using bundled zlib.
const CONTROL_STATE_REVIEW_SHARED_DELTAS = {
  mcpApps: { raw: 993, gzip: 289, brotli: 110 },
  mcpAppsForm: { raw: 91 },
  mcpServer: { raw: 993, brotli: 136 },
};

// Lot I8 browser follow-up. Checked-star keyboard and pointer handling raises
// the full MCP bundle ceilings to measured bytes plus 64 with bundled zlib.
const CONTROL_STATE_BROWSER_SHARED_DELTAS = {
  mcpApps: { raw: 1175, gzip: 349, brotli: 115 },
  mcpServer: { raw: 1175, gzip: 322, brotli: 260 },
};

// Lot I8 closing review. Popup ownership moves the exceeded page, MCP and
// component ceilings to the bundled-zlib measurements plus 64 bytes.
const CONTROL_STATE_OWNERSHIP_SHARED_DELTAS = {
  mcpAppsForm: { raw: 183 },
  mcpServer: { brotli: 235 },
  pages: { tenComponents: 96 },
  fullSheetPages: { tenComponents: 96 },
};

// Lot I8 merged with the forms, dialog and ToolCall changes. Only exceeded
// ceilings rise to the combined bundled-zlib measurement plus 64 bytes.
const CONTROL_STATE_MAIN_MERGE_SHARED_DELTAS = {
  mcpApps: { gzip: 617, brotli: 237 },
  mcpAppsForm: { raw: 787, gzip: 132 },
  mcpServer: { gzip: 883 },
  pages: { tenComponents: 211 },
};

// Lot I9 merged with I4 (#768) and I6a (#770). With bundled zlib, MCP Apps
// measures 477,427 B gzip and 356,889 B Brotli, and MCP startup measures
// 1,049,566 B gzip and 758,097 B Brotli. The ten-component page measures
// 49,732 B Brotli with split tokens and 61,535 B with the full sheet.
// The MCP Apps form profile measures 386,161 B raw.
// Keep 64 B above each combined measurement.
const INITIAL_HTML_GEOMETRY_MERGE_SHARED_DELTAS = {
  mcpApps: { gzip: 240, brotli: 73 },
  mcpAppsForm: { raw: 679 },
  mcpServer: { gzip: 247, brotli: 277 },
  pages: { tenComponents: 319 },
  fullSheetPages: { tenComponents: 151 },
};

// The textarea limit, conversation links and file previews affect both MCP
// bundles. With bundled zlib, Apps measures 1,993,486 raw, 477,720 gzip
// and 357,036 Brotli bytes. Server startup measures 4,436,628 raw,
// 1,049,859 gzip and 758,390 Brotli bytes. Each revised cap has 64 B reserve.
const TEXTAREA_CONVERSATION_FILE_SHARED_DELTAS = {
  mcpApps: { raw: 1870, gzip: 533, brotli: 220 },
  mcpServer: { raw: 2080, gzip: 540, brotli: 570 },
};

// Portable conversation destinations and web focus restoration. With bundled
// zlib the Apps document measures 1,995,024 / 478,493 / 357,935 B and the server
// measures 4,438,200 / 1,050,592 / 759,021 B (raw / gzip / Brotli). The host
// measures 271,495 B raw. Reserve 64 B above each measured overrun.
const CONVERSATION_DESTINATION_FOCUS_SHARED_DELTAS = {
  mcpApps: { raw: 1538, gzip: 773, brotli: 899 },
  mcpServer: { raw: 1572, gzip: 733, brotli: 631 },
  genuiHost: { raw: 135 },
};

// The shared week-start resolver and form interactions raise the MCP Apps
// resource to 1_994_488 B raw, 478_695 B gzip and 357_812 B Brotli. MCP startup
// measures 4_437_430 B raw, 1_051_024 B gzip and 758_851 B Brotli with bundled
// zlib. The ten-component page measures 49_572 B with tag sheets and
// 61_430 B with the full sheet. Each increase leaves 64 B of headroom.
const WEB_COMPONENT_FIXES_SHARED_DELTAS = {
  mcpApps: { raw: 2_872, gzip: 1_508, brotli: 996 },
  mcpServer: { raw: 2_882, gzip: 1_705, brotli: 1_031 },
  pages: { tenComponents: 159 },
  fullSheetPages: { tenComponents: 159 },
};

// Spec 294 merged with I6a (#770), using bundled zlib. MCP Apps measures
// 356,965 B Brotli, and MCP startup measures 1,049,396 B gzip.
// Add room only for those overruns, with 64 B above each measurement.
const NATIVE_GENUI_TOOL_CALL_MERGE_SHARED_DELTAS = {
  mcpApps: { brotli: 149 },
  mcpServer: { gzip: 77 },
};

// Batched dev-dependency update (#789): the Stencil 4.45.6 runtime adds 33 B
// Brotli to the ten-component page with either sheet; 64 B of headroom.
const STENCIL_4456_RUNTIME_SHARED_DELTAS = {
  pages: { tenComponents: 97 },
  fullSheetPages: { tenComponents: 97 },
};

// The batch merged with I8 (#777): MCP Apps measures 358,051 B Brotli, MCP
// startup 1,050,696 B gzip and the button page 19,957 / 35,085 B Brotli
// (core and tag sheets / full sheet). 64 B above each measurement.
const STENCIL_4456_CONTROL_STATE_SHARED_DELTAS = {
  mcpApps: { brotli: 130 },
  mcpServer: { gzip: 95 },
  pages: { button: 77 },
  fullSheetPages: { button: 77 },
};

// Lot I8 merged with the native GenUI renderer (#774), using bundled zlib.
// MCP Apps measures 478,509 B gzip and 357,921 B Brotli; 64 B above each.
const CONTROL_STATE_GENUI_MERGE_SHARED_DELTAS = {
  mcpApps: { gzip: 67, brotli: 116 },
  // The «form» subset document measures 87,987 B gzip and 73,822 B Brotli.
  mcpAppsForm: { gzip: 191, brotli: 259 },
};

// Root catalog provenance and the chart label paint order bring MCP startup to
// 4,439,535 B raw, 1,051,163 B gzip and 758,961 B Brotli with bundled zlib.
// The full MCP Apps document is 478,684 B gzip. Allow 64 B above each.
const GATE_BLIND_SPOTS_MERGE_SHARED_DELTAS = {
  mcpServer: { raw: 49, gzip: 467, brotli: -101 },
  mcpApps: { gzip: 175 },
};

// Shared provenance and registered plot validation, measured with bundled
// zlib. Each changed ceiling leaves 64 B above the measured artifact.
// Startup: 4,442,573 raw / 1,052,365 gzip / 759,856 Brotli.
// Full MCP Apps: 1,997,580 raw / 479,150 gzip / 358,416 Brotli.
// Data: 67,682 gzip / 58,819 Brotli. Form: 388,303 / 88,456 / 74,196.
// GenUI host: 272,727 raw / 64,164 gzip / 55,129 Brotli.
const SHARED_CATALOG_VALIDATION_DELTAS = {
  mcpServer: { raw: 3_038, gzip: 1_202, brotli: 895 },
  mcpApps: { raw: 1_234, gzip: 466, brotli: 365 },
  mcpAppsData: { gzip: 135, brotli: 348 },
  mcpAppsForm: { raw: 1_322, gzip: 469, brotli: 374 },
  genuiHost: { raw: 1_367, gzip: 307, brotli: 247 },
};

// Lot I9 merged with the native GenUI renderer (#774), using bundled zlib.
// MCP startup measures 758,431 B Brotli; 64 B above the measurement.
const INITIAL_HTML_GENUI_MERGE_SHARED_DELTAS = {
  mcpServer: { brotli: 169 },
  // The «data» subset document measures 58,584 B Brotli after the merge.
  mcpAppsData: { brotli: 113 },
};

// Select lot merged with the native GenUI renderer (#774), using bundled zlib.
// MCP Apps measures 478,133 B gzip and 357,552 B Brotli; 64 B above each.
const SELECT_GENUI_MERGE_SHARED_DELTAS = {
  mcpApps: { gzip: 81, brotli: 81 },
};

// Stencil replay handling and clipped-anchor tracking share code across
// components. Keep 64 B above the bundled-zlib measurements for each overrun,
// including MCP startup at 1,050,460 B gzip and 759,107 B Brotli.
const SELECT_REPLAY_AND_CLIPPING_SHARED_DELTAS = {
  mcpApps: { raw: 399, gzip: 193, brotli: 121 },
  mcpAppsForm: { raw: 447, gzip: 498, brotli: 383 },
  mcpServer: { gzip: 232, brotli: 282 },
  pages: { tenComponents: 227 },
  fullSheetPages: { tenComponents: 227 },
};

// MCP Apps embeds the fallback in its self-contained document. Keep 64 B
// above the measured raw and compressed overruns with bundled zlib.
const SELECT_LAZY_POSITION_SHARED_DELTAS = {
  mcpApps: { raw: 392, gzip: 205, brotli: 89 },
  mcpServer: { raw: 447, gzip: 191 },
};

// The standalone MCP Apps document embeds the deferred CLDR validator. It
// measures 2_009_830 B raw, 487_367 B gzip, and 364_636 B Brotli. MCP startup
// measures 4_452_427 B raw, 1_060_379 B gzip, and 765_426 B Brotli with bundled
// zlib. Keep 64 B above each measurement.
const CLDR_VALIDITY_SHARED_DELTAS = {
  mcpApps: { raw: 15_342, gzip: 8_672, brotli: 6_675 },
  mcpServer: { raw: 14_997, gzip: 9_278, brotli: 6_410 },
};

// The merged spec 309 build with bundled zlib measures 360,198 B Brotli for
// MCP Apps and 1,053,402 B gzip for MCP startup. Allow 64 B above the overruns.
const SSR_REVIEW_MERGE_SHARED_DELTAS = {
  mcpApps: { brotli: 158 },
  mcpServer: { gzip: 106 },
};

// The spec 309 review fixes leave MCP startup at 1,053,486 B gzip and
// 761,185 B Brotli with bundled zlib. Keep 64 B above each measurement.
const SSR_REVIEW_FOLLOWUP_SHARED_DELTAS = {
  mcpServer: { gzip: 84, brotli: 125 },
};

// The shared weekday resolver for native opt-in validation changes the
// standalone MCP Apps document to 364_723 B Brotli. Keep 64 B above it.
const NATIVE_LOCALE_SUBDIVISIONS_SHARED_DELTAS = {
  mcpApps: { brotli: 87 },
};

// Eager Date Picker form state, exact web week starts, and mixed field
// blocking bring the MCP Apps document to 2_010_200 B raw and 487_483 B
// gzip, and MCP startup to 4_452_797 B raw and 1_060_499 B gzip with
// bundled zlib. Each increased cap leaves 64 B above the measurement.
const IMPLICIT_ENTRY_AND_WEEK_DATA_SHARED_DELTAS = {
  mcpApps: { raw: 370, gzip: 116 },
  mcpServer: { raw: 370, gzip: 120 },
};

// Shared overlay motion tracking and the Select opening state add to the
// self-contained documents. Each exceeded cap gets measured plus 64 B.
const SELECT_CLIPPED_MOTION_SHARED_DELTAS = {
  mcpApps: { raw: 1124, gzip: 317, brotli: 254 },
  mcpAppsForm: { raw: 160, brotli: 150 },
  mcpServer: { raw: 1124, gzip: 482, brotli: 266 },
  pages: { tenComponents: 66 },
  fullSheetPages: { tenComponents: 66 },
};

// Select's pending input and scripted anchor motion affect the shared
// artifacts. Each exceeded cap gets measured plus 64 B with bundled zlib.
const SELECT_SCRIPTED_MOTION_SHARED_DELTAS = {
  mcpApps: { raw: 145, gzip: 85, brotli: 127 },
  mcpAppsForm: { raw: 161 },
  mcpServer: { raw: 145, gzip: 147 },
  pages: { tenComponents: 120 },
  fullSheetPages: { tenComponents: 120 },
};

// Integration train measurements with bundled zlib, with 64 B above each overrun.
const TRAIN_SHARED_DELTAS = {
  // NJ1 brings the form document to 410,295 B raw on the train.
  mcpAppsForm: { raw: 2278, gzip: 394, brotli: 633 },
  pages: { button: 138 },
  // The merged SSR runtime brings the ten-component full-sheet page to 68,650 B Brotli.
  fullSheetPages: { tenComponents: 79 },
  // The Workflow shape tokens and styles bring these to 2,038,141 B and 4,481,372 B raw.
  mcpApps: { raw: 1111, brotli: 216 },
  mcpServer: { raw: 1925 },
};

// Merging controlled inputs into the Select lot raises a few combined sizes.
// Bundled-zlib measurements set exceeded caps to measured bytes plus 64.
const SELECT_CONTROL_STATE_MERGE_SHARED_DELTAS = {
  mcpAppsForm: { raw: 791, gzip: 209, brotli: 376 },
  mcpServer: { gzip: 258 },
  pages: { button: 90 },
  fullSheetPages: { button: 90 },
};

// The merged spec 309 example fixes bring MCP startup to 1,055,087 B gzip
// and 762,669 B Brotli with bundled zlib. Allow 64 B above each measurement.
const SSR_DOCUMENTED_EXAMPLES_SHARED_DELTAS = {
  mcpServer: { gzip: 396, brotli: 492 },
  // The ten-component page measures 53,169 B with tag sheets and
  // 65,027 B with the full sheet. Keep 64 B above each Brotli measurement.
  pages: { tenComponents: 90 },
  fullSheetPages: { tenComponents: 91 },
};

// With live popup styles, bundled zlib measures 359,227 B Brotli for MCP Apps
// and 760,521 B for MCP startup. Keep 64 B above both measurements.
const OVERLAY_STYLE_TRACKING_SHARED_DELTAS = {
  mcpApps: { brotli: 128 },
  mcpServer: { brotli: 156 },
};

// Spec 309's form and overlay styles bring MCP startup to 4,449,824 B raw
// and 762,868 B Brotli. Allow 64 B above the bundled-zlib overruns.
const SSR_FORM_AND_OVERLAY_SHARED_DELTAS = {
  // The full MCP Apps resource measures 2,007,191 / 482,536 / 361,280 B.
  mcpApps: { raw: 845, gzip: 127, brotli: 126 },
  mcpServer: { raw: 508, brotli: 199 },
};

// Select with Stencil 4.45.6 measures 760,616 B for MCP startup Brotli
// with bundled zlib. Retain the combined allowances and keep 64 B above it.
const SELECT_STENCIL_4456_MERGE_SHARED_DELTAS = {
  mcpServer: { brotli: 95 },
};

// With Stencil 4.45.6 and spec 309's saved draft and scoped examples, the
// full MCP Apps resource measures 2,007,550 B raw and 482,661 B gzip.
// MCP startup measures 4,450,183 B raw and 1,055,264 B gzip. Allow 64 B
// above the measured overruns with bundled zlib.
const SSR_SCOPED_EXAMPLES_MERGE_SHARED_DELTAS = {
  mcpApps: { raw: 359, gzip: 125 },
  mcpServer: { raw: 359, gzip: 82 },
};

// Select localization and managed layout measure 359,447 B for MCP Apps
// Brotli, 397,210 B for the form document raw, and 761,013 B for MCP startup
// Brotli with bundled zlib. Each exceeded cap gets 64 B above its measure.
const SELECT_LOCALIZATION_AND_LAYOUT_SHARED_DELTAS = {
  mcpApps: { brotli: 90 },
  mcpAppsForm: { raw: 140 },
  mcpServer: { brotli: 397 },
};

// Spec 309's first-paint invariant fixes leave the released browser entry
// within its allowance. With bundled zlib, keep 64 B above the measured
// document and startup overruns.
const SSR_INVARIANTS_SHARED_DELTAS = {
  mcpApps: { raw: 356, gzip: 159, brotli: 77 },
  mcpAppsForm: { brotli: 154 },
  mcpServer: { raw: 356, gzip: 151 },
};

// Shared Select reconciliation brings the form document to 397,338 B raw
// and 77,082 B Brotli with bundled zlib. Keep 64 B above each measurement.
const SELECT_RECONCILIATION_SHARED_DELTAS = {
  mcpAppsForm: { raw: 128, brotli: 69 },
};

// Scoped projection and field fixes add 652 B to the measured raw ceilings
// with 64 B of headroom. The compressed allowances use the same bundled zlib.
const SSR_SCOPED_EQUIVALENCE_SHARED_DELTAS = {
  mcpApps: { raw: 652, gzip: 168, brotli: 100 },
  mcpServer: { raw: 652, gzip: 150 },
};

// The shared field-initialization guard adds 89 raw bytes to each embedded
// runtime. Rebase both documents with 64 B above the bundled-zlib candidate.
const STENCIL_FIELD_INITIALIZATION_SHARED_DELTAS = {
  mcpApps: { raw: 89 },
  mcpServer: { raw: 89 },
};

// The merged chart validation brings MCP startup to 4,485,972 raw bytes and
// the Catalog host to 272,935 raw, 64,242 gzip and 55,226 Brotli.
// The full, data and form MCP Apps documents measure 2,040,138, 255,406
// and 411,890 raw bytes respectively.
// Each raised cap allows 64 B above the bundled-zlib measurement.
const REGISTERED_CHART_MERGE_SHARED_DELTAS = {
  mcpServer: { raw: 1513 },
  mcpApps: { raw: 763 },
  mcpAppsData: { raw: 578 },
  mcpAppsForm: { raw: 273 },
  genuiHost: { raw: 73, gzip: 78, brotli: 97 },
};

// The first-paint direction and slot styles measure 763,020 B Brotli for
// MCP startup with bundled zlib. Keep 64 B above the measured size.
const SSR_FIRST_PAINT_STYLE_SHARED_DELTAS = {
  mcpServer: { brotli: 152 },
};

// Merged SSR control adoption raises the embedded document and startup sizes.
// Each exceeded metric keeps 64 B above the bundled-zlib measurement.
const SSR_NATIVE_CONTROL_SHARED_DELTAS = {
  mcpApps: { raw: 2503, gzip: 618, brotli: 420 },
  mcpAppsForm: { raw: 1681, gzip: 421, brotli: 96 },
  mcpServer: { raw: 2503 },
  pages: { tenComponents: 432 },
  fullSheetPages: { tenComponents: 335 },
};

// Merging the control-state changes and completing the form and calendar fixes
// moves the MCP Apps document to 2_015_273 / 488_987 / 366_124 B and startup
// to 4_457_909 / 1_062_013 / 766_950 B (raw / gzip / Brotli). The form subset
// is 387_378 B raw and 88_139 B gzip. The ten-component page measures
// 50_232 B with tag sheets and 62_090 B with the full sheet. Each delta
// adds 64 B above the bundled-zlib measurement for an exceeded cap.
const SHARED_FORM_AND_WEEK_MERGE_DELTAS = {
  mcpApps: { raw: 343, gzip: 182, brotli: 445 },
  mcpAppsForm: { raw: 397, gzip: 152 },
  mcpServer: { raw: 344, gzip: 309, brotli: 532 },
  pages: { tenComponents: 69 },
  fullSheetPages: { tenComponents: 70 },
};

// The self-contained MCP document embeds the subdivision module. With
// bundled zlib, MCP startup measures 767_267 B Brotli. Allow 64 B above it.
const SUBDIVISION_MODULE_SHARED_DELTAS = {
  mcpServer: { brotli: 317 },
};

// After the Combobox and Calendar fixes, MCP startup measures 767_615 B
// Brotli with bundled zlib. Allow 64 B above that measurement.
const WEB_CALENDAR_AND_COMBOBOX_SHARED_DELTAS = {
  mcpServer: { brotli: 348 },
};

// After sharing the Enter guard and preserving Calendar activation, bundled
// zlib measures 489_532 B gzip and 366_492 B Brotli for MCP Apps, 73_973 B
// Brotli for its form profile, and 1_062_542 B gzip for MCP startup.
// Allow 64 B above each exceeded measurement.
const ENTER_AND_CALENDAR_ACTIVATION_SHARED_DELTAS = {
  mcpApps: { gzip: 545, brotli: 238 },
  mcpAppsForm: { brotli: 151 },
  mcpServer: { gzip: 434 },
};

// With shared grid press handling, bundled zlib measures 489_704 B gzip
// and 366_724 B Brotli for MCP Apps, and 1_062_716 B gzip for MCP startup.
// Allow 64 B above each exceeded measurement.
const GRID_ACTIVATION_SHARED_DELTAS = {
  mcpApps: { gzip: 172, brotli: 232 },
  mcpServer: { gzip: 174 },
};

// The merged train measures 2,038,684 B for MCP Apps, 4,481,917 B for
// MCP startup and 23,355 B Brotli for the button page with tag sheets.
// Leave 64 B above each overrun.
const MIN_WEB_TRAIN_SHARED_DELTAS = {
  mcpApps: { raw: 200 },
  mcpServer: { raw: 201 },
  pages: { button: 95 },
};

const DIALOG_LIFECYCLE_SHARED_DELTAS = {
  mcpApps: { raw: 675, gzip: 209 },
  mcpServer: { raw: 980, gzip: 214, brotli: 156 },
  pages: { tenComponents: 193 },
  fullSheetPages: { tenComponents: 193 },
};

const DIALOG_TOOL_CALL_MERGE_SHARED_DELTAS = {
  mcpApps: { brotli: 183 },
  mcpServer: { brotli: 240 },
  genuiHost: { raw: 94 },
};

const DIALOG_REVIEW_SHARED_DELTAS = {
  // The detached-close guard measures 357,418 B Brotli. Allow 64 B above it.
  mcpApps: { raw: 1618, gzip: 609, brotli: 419 },
  mcpServer: { raw: 1617, gzip: 637, brotli: 318 },
  pages: { tenComponents: 510 },
  fullSheetPages: { tenComponents: 510 },
};

const DIALOG_SECOND_REVIEW_SHARED_DELTAS = {
  mcpApps: { raw: 874, gzip: 411, brotli: 289 },
  mcpServer: { raw: 530, gzip: 372, brotli: 403 },
  pages: { tenComponents: 329 },
  fullSheetPages: { tenComponents: 329 },
};

const DIALOG_PRESENTATION_REVIEW_SHARED_DELTAS = {
  mcpApps: { raw: 594, gzip: 224, brotli: 277 },
  mcpServer: { raw: 595, gzip: 793, brotli: 276 },
  pages: { tenComponents: 267 },
  fullSheetPages: { tenComponents: 268 },
};

const DIALOG_CONFIRMED_PRESENTATION_SHARED_DELTAS = {
  mcpApps: { raw: 1452, gzip: 330, brotli: 204 },
  mcpServer: { raw: 1452, gzip: 319 },
  pages: { tenComponents: 297 },
  fullSheetPages: { tenComponents: 297 },
};

const DIALOG_PRESENTATION_QUEUE_SHARED_DELTAS = {
  mcpApps: { gzip: 85 },
  mcpServer: { gzip: 103, brotli: 211 },
  pages: { tenComponents: 107 },
  fullSheetPages: { tenComponents: 107 },
};

const DIALOG_DEFERRED_RENDER_SHARED_DELTAS = {
  mcpApps: { raw: 121 },
  mcpServer: { raw: 121 },
};

const DIALOG_DISMISSAL_MERGE_SHARED_DELTAS = {
  mcpApps: { raw: 585, gzip: 254 },
  mcpServer: { raw: 585, gzip: 141, brotli: 139 },
};

const DIALOG_ENTRY_FOCUS_SHARED_DELTAS = {
  mcpApps: { raw: 319, brotli: 238 },
  mcpServer: { raw: 357, brotli: 253 },
  pages: { tenComponents: 83 },
  fullSheetPages: { tenComponents: 83 },
};

const DIALOG_SEQUENTIAL_FOCUS_SHARED_DELTAS = {
  mcpApps: { raw: 647, gzip: 192, brotli: 181 },
  mcpServer: { raw: 647, gzip: 228, brotli: 80 },
  pages: { tenComponents: 174 },
  fullSheetPages: { tenComponents: 174 },
};

const DIALOG_TRAIN_COMBINED_SHARED_DELTAS = {
  // The merged catalog and dialog measure 2,046,574 B raw, 499,135 B gzip,
  // and 374,122 B Brotli in the full MCP Apps surface. Allow 64 B above each.
  mcpApps: { raw: 1548, gzip: 245, brotli: 182 },
  // The merged MCP server starts from 4,490,148 B raw.
  mcpServer: { raw: 1892 },
  // The ten-component route measures 59,014 B with tag sheets and 70,799 B
  // with the full sheet. Keep 64 B above each measurement.
  pages: { tenComponents: 286 },
  fullSheetPages: { tenComponents: 188 },
};

const SELECT_LIVE_VALUE_SHARED_DELTAS = {
  mcpApps: { gzip: 90 },
  mcpAppsForm: { raw: 201, gzip: 102 },
  mcpServer: { gzip: 87 },
};

// Select's form-value projection and atomic commit bring the raw MCP Apps
// document to 2,001,325 B, the form profile to 397,647 B, and startup to
// 4,443,973 B. Allow 64 B above each measurement.
const SELECT_ATOMIC_COMMIT_SHARED_DELTAS = {
  mcpApps: { raw: 169 },
  mcpAppsForm: { raw: 108 },
  mcpServer: { raw: 192 },
};

// Select settles the popup and focus before dispatch and preserves equal writes.
// With bundled zlib the MCP Apps document is 2,002,070 B raw, 480,587 B gzip
// and 359,803 B Brotli. The form profile is 398,392 / 92,045 / 77,280 B.
// MCP startup is 4,444,718 B raw and 1,053,159 B gzip. Allow 64 B above each.
const SELECT_SETTLED_COMMIT_SHARED_DELTAS = {
  mcpApps: { raw: 745, gzip: 242, brotli: 356 },
  mcpAppsForm: { raw: 745, gzip: 264, brotli: 198 },
  mcpServer: { raw: 745, gzip: 234 },
};

// Atomic Select requests and synchronous disclosure measure
// 2,002,453 / 480,668 B raw / gzip for MCP Apps, 398,775 / 92,115 B for the
// form profile and 4,445,101 / 1,053,247 B for startup. Allow 64 B above each.
const SELECT_REENTRANT_COMMIT_SHARED_DELTAS = {
  mcpApps: { raw: 383, gzip: 81 },
  mcpAppsForm: { raw: 383, gzip: 70 },
  mcpServer: { raw: 383, gzip: 88 },
};

// Select identity and shared control release measure 2,004,025 / 481,231 /
// 360,061 B for full MCP Apps, 399,847 / 92,500 / 77,662 B for the form
// profile and 4,446,673 / 1,053,832 B raw / gzip for startup. Set each
// exceeded cap to the measured bytes plus 64 with bundled zlib.
const SELECT_IDENTITY_AND_CONTROL_RELEASE_SHARED_DELTAS = {
  mcpApps: { raw: 1572, gzip: 563, brotli: 258 },
  mcpAppsForm: { raw: 1072, gzip: 385, brotli: 382 },
  mcpServer: { raw: 1572, gzip: 585 },
};

// Select release sequencing and partial highlight reveal measure
// 2,004,266 / 481,314 B raw / gzip for full MCP Apps, 400,085 / 92,585 B
// for the form profile and 4,446,914 / 1,053,916 / 761,262 B for startup.
// Set each exceeded cap to the measured bytes plus 64 with bundled zlib.
const SELECT_RELEASE_SEQUENCE_SHARED_DELTAS = {
  mcpApps: { raw: 241, gzip: 83 },
  mcpAppsForm: { raw: 238, gzip: 85 },
  mcpServer: { raw: 241, gzip: 84, brotli: 249 },
};

// Select's lifecycle sequence and highlight geometry retain the existing
// allowances. Each exceeded cap is the bundled-zlib measurement plus 64 B.
const SELECT_LIFECYCLE_SEQUENCE_SHARED_DELTAS = {
  mcpApps: { raw: 890, gzip: 311, brotli: 467 },
  mcpAppsData: { brotli: 99 },
  mcpAppsForm: { raw: 890, gzip: 302, brotli: 289 },
  mcpServer: { raw: 890, gzip: 303, brotli: 477 },
};

// Select reset sequencing affects the shared Elements runtime and MCP payloads.
// Keep earlier allowances and use measured bytes plus 64 for exceeded caps.
const SELECT_RESET_SEQUENCE_SHARED_DELTAS = {
  mcpApps: { raw: 350, gzip: 117 },
  mcpAppsForm: { raw: 350, gzip: 80, brotli: 68 },
  mcpServer: { raw: 508, gzip: 125 },
  pages: { tenComponents: 147 },
  fullSheetPages: { tenComponents: 147 },
};

// The combined Select and SSR builds use 2,042,656 B for the full document,
// 414,481 B for the form profile, and 4,486,067 B for MCP startup. Leave 64 B
// above each raw overrun after carrying forward both branches' deltas.
const SELECT_NATIVE_ORACLE_SHARED_DELTAS = {
  mcpApps: { raw: 165 },
  mcpAppsForm: { raw: 199 },
  mcpServer: { raw: 164 },
};

// Textarea validation and edit adoption, measured together on the train.
// Give the exceeded bundled-zlib metrics 64 B above the merged measurements.
const TEXTAREA_TRAIN_MERGE_SHARED_DELTAS = {
  mcpApps: { raw: 2817, gzip: 835, brotli: 699 },
  mcpAppsForm: { raw: 2784, gzip: 905, brotli: 548 },
  mcpServer: { raw: 2973, brotli: 118 },
};

// Spec 312 (round 1), measured with bundled zlib on its original base.
const CONSUMER_MCP_APPS_SHARED_DELTAS = {
  mcpApps: { gzip: 137 },
  mcpServer: { gzip: 99 },
};

// Spec 312 round 2 on the merged train. Bundled zlib measurements raised
// only exceeded caps, to the measured result plus 64 B.
// The Animation adapter opt-in gzip budget uses the same margin after scene allowances.
const CONSUMER_MCP_APPS_ROUND_TWO_SHARED_DELTAS = {
  mcpApps: { raw: 1129, gzip: 137, brotli: 367 },
  mcpAppsData: { brotli: 281 },
  mcpAppsForm: { raw: 1022, gzip: 393 },
  mcpServer: { raw: 1174 },
};

// Spec 312 round 3 keeps per-write policy checks alongside whole-node validation.
// Only exceeded caps are raised to the bundled-zlib measurement plus 64 B.
const CONSUMER_MCP_APPS_ROUND_THREE_SHARED_DELTAS = {
  genuiHost: { raw: 162 },
  mcpApps: { raw: 386, gzip: 136 },
  mcpAppsData: { raw: 406, brotli: 137 },
  mcpAppsForm: { raw: 377, gzip: 88, brotli: 119 },
  mcpServer: { raw: 703 },
};

// The combined Catalog validator, SSR controls and consumer live-update renderer
// exceed these derived caps with bundled zlib. Each raised cap leaves 64 B.
// The founder approved the final MCP Apps and MCP startup caps on 2026-12-06.
const TRAIN2_SHARED_DELTAS = {
  mcpApps: { gzip: 556, brotli: 224 },
  mcpAppsData: { raw: 651, gzip: 278 },
  mcpAppsForm: { gzip: 93, brotli: 705 },
  mcpServer: { gzip: 772, brotli: 691 },
  genuiHost: { raw: 103, gzip: 73, brotli: 84 },
};

// Measured against bb19d8ae with the same build. The button palette is shared
// by the embedded documents and the component sheets loaded by this page.
const BUTTON_SURFACE_CONTRAST_SHARED_DELTAS = {
  mcpApps: { raw: 493 },
  mcpAppsForm: { raw: 487 },
  mcpServer: { raw: 1_588 },
  tokenSheets: { tenComponentPage: 37 },
};

// Founder-approved increases for the exceeded measurements in the design train.
const DESIGN_TRAIN_SHARED_DELTAS = {
  tokenStylesheets: { onmars: 136, material3: 340 },
  tokenSheets: { tenComponentPage: 215 },
  pages: { tenComponents: 350 },
  fullSheetPages: { button: 146, tenComponents: 436 },
  mcpApps: { raw: 40_242, gzip: 6_554, brotli: 3_827 },
  mcpAppsData: { raw: 1_563, gzip: 181 },
  mcpAppsForm: { gzip: 400, brotli: 394 },
  mcpServer: { gzip: 7_328, brotli: 2_715 },
  genuiHost: { raw: 237 },
};

// The v0.10.0 release branch measures 382,110 B for the full MCP Apps surface
// and 782,783 B for the server startup, both Brotli. Keep 64 B of headroom.
const RELEASE_VERSION_SHARED_DELTAS = {
  mcpApps: { brotli: 90 },
  mcpServer: { brotli: 237 },
};

// Founder-approved increases for the engine fixes.
const ENGINE_FIX_SHARED_DELTAS = {
  mcpApps: { raw: 283, gzip: 103 },
  mcpServer: { gzip: 101 },
};

// Founder-approved on 2026-12-08 for the 0.10.0 review fixes (#820): the
// agent docs list JavaScript-only properties. Measured with CI's zlib, plus
// 64 B: MCP Apps document 2,101,705 B raw, kimen-mcp startup 1,085,885 B gzip
// and 783,093 B Brotli.
const REVIEW_FIX_SHARED_DELTAS = {
  mcpApps: { raw: 223 },
  mcpServer: { gzip: 356, brotli: 310 },
};

// 0.10.1 design review (#828): the code block's group name and its overflow
// Tab stop, the colour picker's input events, the combobox's selected check and
// the build-theme diagnostics reach the MCP server's embedded descriptions and
// theme checker; the table's inner focus ring reaches the ten-component page.
// Measured with the CI zlib together with the review fixes (#820), plus 16 B
// gzip for build variance, and approved by the founder.
const DESIGN_REVIEW_0101_SHARED_DELTAS = {
  // The combobox check, the table ring and the tool-call status rules reach
  // every MCP Apps document; the data profile carries the table. Measured
  // with the CI zlib plus 64 B.
  mcpApps: { raw: 4_302, gzip: 925, brotli: 726 },
  mcpAppsData: { raw: 1_038, gzip: 175, brotli: 164 },
  mcpServer: { gzip: 848, brotli: 434 },
  pages: { tenComponents: 97 },
  fullSheetPages: { tenComponents: 97 },
};

// 0.11 feedback (#851): the top-nav divider tokens and the sticky description
// reach the MCP Apps document and the MCP server's embedded descriptions. The
// Apps document measures 2,106,163 B raw and, with the CI zlib, startup
// measures 1,086,881 B gzip. Keep 64 B above each measurement.
const FEEDBACK_011_SHARED_DELTAS = {
  mcpApps: { raw: 156 },
  mcpServer: { gzip: 148 },
};

// 0.11 review follow-up: the code block's scroll part description, the public
// text without internal references and the shorter theme exception reasons
// reach the MCP server's embedded data. With the CI zlib, startup measures
// 783,893 B Brotli. Keep 64 B above that measurement.
const REVIEW_011_SHARED_DELTAS = {
  mcpServer: { brotli: 366 },
};

// 0.12 (#863, #867, #868, #869): built-in text in other languages (every
// component resolves its strings through the locale registry and the English
// base), label-hidden on six fields, ki-activate on menu items and the app
// shell's aside tokens. With the CI zlib the Apps document measures
// 2,141,338 B raw, 518,725 B gzip and 386,690 B Brotli; the data profile
// 260,410 B raw, 72,677 B gzip and 63,122 B Brotli; the form profile
// 100,582 B gzip and 84,504 B Brotli; the button and ten-component pages
// 23,858 B and 61,607 B (core and tag sheets) and 38,995 B and 73,383 B (full
// sheet); MCP server startup 1,092,760 B gzip and 788,298 B Brotli; and the
// GenUI host 273,895 B raw. Later CI measurements (Apps 2,141,439 B raw,
// data 260,511 B raw, form 84,667 B Brotli, startup 788,570 B Brotli) are
// folded in, and so is the merge with 0.11.1 (Apps 2,142,667 B raw, 518,978 B
// gzip, 386,920 B Brotli; form 422,975 B raw, 100,783 B gzip, 84,748 B Brotli;
// startup 1,092,988 B gzip). After the 0.11.1 release commit, startup
// measures 788,754 B Brotli. Keep 64 B above each measurement.
const RELEASE_012_SHARED_DELTAS = {
  mcpApps: { raw: 35_796, gzip: 6_750, brotli: 4_084 },
  mcpAppsData: { raw: 1_447, gzip: 461, brotli: 434 },
  mcpAppsForm: { raw: 151, gzip: 601, brotli: 480 },
  pages: { button: 503, tenComponents: 592 },
  fullSheetPages: { button: 450, tenComponents: 592 },
  mcpServer: { gzip: 6_107, brotli: 4_861 },
  genuiHost: { raw: 364 },
};

// 0.13 (#875-#880): select option groups, the prompt input's top slot and
// busy bar, tree reordering, kbd key labels, the message event alignment and
// flat meter and sparkline bars. With the CI zlib the Apps document measures
// 2,159,554 B raw, 523,336 B gzip and 389,977 B Brotli; the form profile
// 427,136 B raw, 102,108 B gzip and 85,548 B Brotli; the ten-component page
// 62,541 B (core and tag sheets) and 74,383 B (full sheet), the button page
// 39,160 B (full sheet); MCP server startup 1,099,572 B gzip and 793,100 B
// Brotli; the GenUI host 274,882 B raw, 64,520 B gzip and 55,446 B Brotli;
// the onmars sheet and the ten-component token page grow by 121 B and 6 B.
// Merged with 0.11.1, the form profile measures 428,111 B raw and startup
// 793,629 B Brotli; the Apps document 2,161,109 B raw and 523,713 B gzip and
// startup 1,099,899 B gzip after the CI fixes. With the select list-kind
// markers the Apps document measures 2,161,189 B raw and startup 1,099,969 B
// gzip and 793,852 B Brotli; merged with the 0.11.1 release commit, the Apps
// document measures 390,351 B Brotli and the form profile 85,741 B Brotli.
// Keep 64 B above each measurement.
const RELEASE_013_SHARED_DELTAS = {
  mcpApps: { raw: 18_522, gzip: 4_735, brotli: 3_431 },
  mcpAppsForm: { raw: 5_136, gzip: 1_526, brotli: 993 },
  pages: { tenComponents: 934 },
  fullSheetPages: { button: 165, tenComponents: 1_000 },
  mcpServer: { gzip: 6_981, brotli: 5_282 },
  genuiHost: { raw: 987, gzip: 205, brotli: 136 },
  tokenStylesheets: { onmars: 185 },
  tokenSheets: { tenComponentPage: 70 },
};

// 0.11.1 (#864, #865, #870): the page contract hides the content of closed
// overlays before registration, the loader carries the dependency graph to
// define each scan's tags together, and fields start-align their text. With
// the CI zlib the page contract measures 668 B Brotli, the button and
// ten-component pages 23,576 B and 61,297 B (core and tag sheets) and
// 38,740 B and 73,096 B (full sheet, CI), the Apps document 2,106,871 B raw and
// 512,228 B gzip, and the data profile 259,943 B raw, 72,384 B gzip and
// 62,841 B Brotli. Keep 64 B above each measurement.
const PATCH_0111_SHARED_DELTAS = {
  tokenStylesheets: { base: 148 },
  pages: { button: 221, tenComponents: 282 },
  fullSheetPages: { button: 195, tenComponents: 305 },
  mcpApps: { raw: 708, gzip: 65 },
  mcpAppsData: { raw: 879, gzip: 168, brotli: 153 },
};

// 0.13 (#866): the lazy loader imports the glyphs a scan names, and icons
// redraw when their glyph registers late. With the CI zlib the Apps document
// measures 2,162,212 B raw, 524,012 B gzip and 390,394 B Brotli; the data
// profile 261,990 B raw, 73,062 B gzip and 63,444 B Brotli; the form profile
// 428,245 B raw, 102,318 B gzip and 85,791 B Brotli; MCP server startup
// 1,100,328 B gzip, and 794,128 B Brotli once merged with the 0.12.0 release
// commit. Keep 64 B above each measurement.
const ICONS_ON_DEMAND_SHARED_DELTAS = {
  mcpApps: { raw: 1_023, gzip: 299, brotli: 43 },
  mcpAppsData: { raw: 600, gzip: 217, brotli: 169 },
  mcpAppsForm: { raw: 134, gzip: 9, brotli: 50 },
  mcpServer: { gzip: 359, brotli: 92 },
};

// Design review train (#899): the fixes of lots fx-1 to fx-7 across the
// component styles and the shared runtime. With the CI zlib the Apps document
// measures 2,167,749 B raw, 525,255 B gzip and 391,199 B Brotli; the data
// profile 262,289 B raw and 73,180 B gzip; the form profile 428,944 B raw and
// 102,557 B gzip; MCP server startup 1,101,792 B gzip and 794,913 B Brotli;
// the ten-component page 63,019 B Brotli with split sheets and 74,825 B with
// the full sheet. Keep 64 B above each exceeded measurement.
const DESIGN_REVIEW_SHARED_DELTAS = {
  mcpApps: { raw: 5_537, gzip: 1_243, brotli: 805 },
  mcpAppsData: { raw: 299, gzip: 118 },
  mcpAppsForm: { raw: 699, gzip: 239 },
  mcpServer: { gzip: 1_464, brotli: 785 },
  pages: { tenComponents: 196 },
  fullSheetPages: { tenComponents: 137 },
};

// Same-ID page updates retain drafts, focus and mounted live regions. The
// closed profiles omit block code and carry only the shared mount changes.
// The deltas come from rebuilding both revisions with the same Node and zlib.
const BLOCK_UPDATE_SHARED_DELTAS = {
  mcpApps: { raw: 5_525, gzip: 1_922, brotli: 1_479 },
  mcpAppsData: { raw: 631, gzip: 220, brotli: 174 },
  mcpAppsForm: { raw: 623, gzip: 226, brotli: 219 },
  mcpServer: { gzip: 2_393, brotli: 824 },
  genuiHost: { raw: 4_974, gzip: 1_837, brotli: 1_437 },
};

// Design review train 2 (#900), on top of the two entries above: the page
// block lots together with fw-1. The CI measures the Apps document at
// 2,174,705 B raw, the data profile at 63,702 B Brotli and MCP startup at
// 1,104,721 B gzip and 797,580 B Brotli; the Apps document gzip and Brotli
// (527,587 and 393,059 B) come from the CI zlib locally, with 128 B kept.
// The GenUI host weighs 280,999 B raw, 66,681 B gzip and 57,161 B Brotli.
// Keep 64 B above each other exceeded measurement.
const DESIGN_REVIEW_2_SHARED_DELTAS = {
  genuiHost: { raw: 1_143, gzip: 324, brotli: 278 },
  mcpApps: { raw: 1_431, gzip: 474, brotli: 445 },
  mcpAppsData: { brotli: 84 },
  mcpServer: { gzip: 536, brotli: 1_843 },
};

// Design windows train (#904): the ten page blocks follow v2 and gain their
// optional keys (plan tiers, typed records, citation segments, quick filters,
// overflow actions, schema sections, artifact state). With the CI zlib the
// Apps document measures 2,203,623 B raw, 533,119 B gzip and 397,107 B Brotli;
// the data profile 263,153 B raw and 73,474 B gzip; the form profile 429,800 B
// raw, 102,860 B gzip and 86,168 B Brotli; MCP startup 1,113,804 B gzip and
// 803,178 B Brotli; the GenUI host 306,442 B raw, 71,271 B gzip and 60,864 B
// Brotli (306,614 B, 71,400 B and 60,998 B after the last fix lot, and the
// Apps document 2,203,795 B raw and 533,200 B gzip; on main with the
// decisions train, 533,720 B gzip and 397,461 B Brotli); the button page
// 24,166 B Brotli split and 39,439 B with the full sheet. On main with the
// shared upgrade hook (#903) the Apps document measures 2,212,079 B raw and
// 397,828 B Brotli, the data profile 63,865 B Brotli and MCP startup
// 805,828 B Brotli. Keep 64 B above each exceeded measurement.
const DESIGN_WINDOWS_SHARED_DELTAS = {
  genuiHost: { raw: 25_615, gzip: 4_719, brotli: 3_837 },
  mcpApps: { raw: 29_174, gzip: 5_672, brotli: 4_230 },
  mcpAppsData: { raw: 233, gzip: 74, brotli: 163 },
  mcpAppsForm: { raw: 233, gzip: 77, brotli: 158 },
  mcpServer: { gzip: 9_174, brotli: 6_291 },
  pages: { button: 87 },
  fullSheetPages: { button: 84 },
};

// Properties assigned before definition (#903): every direct component module
// calls the shared upgrade hook. With the CI zlib the Apps document measures
// 2,180,364 B raw, 527,865 B gzip and 393,296 B Brotli; the data profile
// 263,416 B raw and 73,542 B gzip; the form profile 430,203 B raw and
// 102,916 B gzip; MCP startup 1,104,977 B gzip and 797,922 B Brotli; the
// button page 24,248 B and 39,531 B Brotli and the ten-component page
// 63,199 B and 75,005 B (split and full sheet).
// After the dependency updates MCP startup measures 1,107,802 B gzip; on main
// with the decisions train the Apps document 528,382 B gzip and 393,598 B
// Brotli and the form profile 86,149 B Brotli.
// Keep 64 B above each exceeded measurement.
const PRE_DEFINITION_PROPS_SHARED_DELTAS = {
  mcpApps: { raw: 5_659, gzip: 334, brotli: 257 },
  mcpAppsData: { raw: 496, gzip: 142 },
  mcpAppsForm: { raw: 636, gzip: 133, brotli: 139 },
  mcpServer: { gzip: 325, brotli: 342 },
  pages: { button: 169, tenComponents: 180 },
  fullSheetPages: { button: 176, tenComponents: 180 },
};

// Design decisions train (#902): the app bar height reservation, the small
// input token and the chart series. With the CI zlib the Apps document
// measures 2,177,246 B raw, 528,048 B gzip and 393,341 B Brotli, and MCP
// startup 1,105,307 B gzip and 797,831 B Brotli; the full-sheet ten-component page 74,892 B
// Brotli. Keep 64 B above each exceeded measurement.
const DESIGN_DECISIONS_SHARED_DELTAS = {
  mcpApps: { raw: 2_541, gzip: 397, brotli: 218 },
  mcpServer: { gzip: 586, brotli: 251 },
  fullSheetPages: { tenComponents: 67 },
};

// Dependency updates of 2026-12-18: @modelcontextprotocol/server 2.5.0 brings
// @opentelemetry/api 1.9.1 into the kimen-mcp bundle. The CI measures MCP
// startup at 4,403,945 B raw (within its limit), 1,107,477 B gzip and
// 798,944 B Brotli. Keep 64 B above each exceeded measurement.
const DEPENDENCIES_2026_12_18_SHARED_DELTAS = {
  mcpServer: { gzip: 2_756, brotli: 1_364 },
};

// 0.14.0 release commit: the version and release texts embedded in the Apps
// documents move their Brotli measure. On release/next (fcc6bfc0) the CI zlib
// measures the Apps document at 397,922 B and the data profile at 63,980 B
// Brotli. Keep 128 B above each, since the release PR regenerates after this
// change lands.
const RELEASE_014_SHARED_DELTAS = {
  mcpApps: { brotli: 158 },
  mcpAppsData: { brotli: 179 },
};

// Native design review, first train (#913): the native README and contracts
// embedded in kimen-mcp grow with the toaster host, the composite theme groups
// and the visible progress value. The CI measures MCP startup at 806,182 B
// Brotli and the Apps document at 2,212,839 B raw and 534,479 B gzip (the
// Material 3 empty-state tokens). Keep 64 B above each exceeded measurement.
const NATIVE_REVIEW_T1_SHARED_DELTAS = {
  mcpApps: { raw: 760, gzip: 425 },
  mcpServer: { brotli: 354 },
};

// Native design review, second train: the overlay, action and navigation fixes.
// With the CI zlib the Apps document measures 2,212,977 B raw and 398,063 B
// Brotli. Keep 64 B above each exceeded measurement.
const NATIVE_REVIEW_T2_SHARED_DELTAS = {
  mcpApps: { raw: 138, brotli: 77 },
};

// Native design review, third train: the data, layout, chart and AI fixes add
// contrast and composer tokens and widen the shared chart bars. With the CI
// zlib the Apps document measures 2,217,322 B raw, 535,123 B gzip and about
// 398,880 B Brotli; the data profile 264,067 B raw and the form profile
// 430,662 B raw. The CI measured MCP startup at 806,404 B Brotli and the full
// sheet pages at 39,786 B and 75,240 B before the CI round, then MCP startup at
// 1,118,068 B gzip and 806,769 B Brotli and the onmars token stylesheet 83 B over
// its cap after it. Keep 64 B above each
// exceeded measurement, with a little more where Brotli was measured locally.
const NATIVE_REVIEW_T3_SHARED_DELTAS = {
  mcpApps: { raw: 4_345, gzip: 644, brotli: 880 },
  mcpAppsData: { raw: 418 },
  mcpAppsForm: { raw: 226 },
  mcpServer: { gzip: 506, brotli: 587 },
  tokenStylesheets: { onmars: 147 },
  fullSheetPages: { button: 200, tenComponents: 200 },
};

// 0.15.0 release commit: the version and release texts embedded in kimen-mcp
// move its startup measure. On release/next (cbf11e90) the CI zlib measures
// MCP startup at 1,118,071 B gzip and 806,915 B Brotli. Keep 128 B above each,
// since the release PR regenerates after this change lands.
const RELEASE_015_SHARED_DELTAS = {
  mcpServer: { gzip: 67, brotli: 210 },
};

// 0.15 component review: the 76 reported defects fixed across the library. The
// Apps document measures 2,236,181 B raw, 539,402 B gzip and 401,819 B Brotli;
// the data profile 264,383 B raw and 73,709 B gzip; the form profile 430,823 B
// raw; the GenUI host 306,702 B raw; the ten-component page 63,681 B, and
// 75,675 B with the full sheet. MCP startup measures 1,123,704 B gzip and
// 810,737 B Brotli (CI). Keep 64 B above each exceeded measurement, 256 B above
// the Apps document's locally measured Brotli, and 128 B above
// MCP startup, whose release commit embeds the new version. The founder approved
// raising every exceeded cap to its measurement on 2026-12-23.
const COMPONENT_REVIEW_015_SHARED_DELTAS = {
  mcpApps: { raw: 18_859, gzip: 4_288, brotli: 3_068 },
  mcpAppsData: { raw: 316, gzip: 93 },
  mcpAppsForm: { raw: 161 },
  mcpServer: { gzip: 5_678, brotli: 4_147 },
  genuiHost: { raw: 88 },
  pages: { tenComponents: 482 },
  fullSheetPages: { tenComponents: 403 },
};

// The 0.16 component review: its measured growth plus 128 B. Approved by the
// founder on 2026-12-24.
const COMPONENT_REVIEW_016_SHARED_DELTAS = {
  mcpApps: { raw: 998, gzip: 209 },
  mcpServer: { gzip: 253 },
};

export function deriveBundleSizeBudgets(components, scenes = []) {
  const limits = {
    mcpApps: { ...BASE_BUDGETS.mcpApps },
    mcpAppsData: { ...BASE_BUDGETS.mcpAppsData },
    mcpAppsForm: { ...BASE_BUDGETS.mcpAppsForm },
    mcpServer: { ...BASE_BUDGETS.mcpServer },
    genuiHost: { ...BASE_BUDGETS.genuiHost },
    tokenStylesheets: { ...BASE_BUDGETS.tokenStylesheets },
    tokenSheets: { ...BASE_BUDGETS.tokenSheets },
    pages: { ...BASE_BUDGETS.pages },
    fullSheetPages: { ...BASE_BUDGETS.fullSheetPages },
  };
  for (const shared of [
    INTEGRATOR_060_SHARED_DELTAS,
    INTEGRATOR_LOTS_D_P_SHARED_DELTAS,
    INTEGRATOR_LOTS_W_SHARED_DELTAS,
    ONMARS_ESSENCE_SHARED_DELTAS,
    FORM_DISABLED_STATE_SHARED_DELTAS,
    ENGINE_FIXES_071_SHARED_DELTAS,
    INTEGRATOR_072_SHARED_DELTAS,
    PROFILE_TOKEN_SHARED_DELTAS,
    PAGE_PATTERN_SHARED_DELTAS,
    KIMEN_A2UI_LIVE_SHARED_DELTAS,
    AI_MEDIA_SHARED_DELTAS,
    RELEASE_080_T2_SHARED_DELTAS,
    REMAINING_PAGE_PATTERNS_SHARED_DELTAS,
    RELEASE_080_T4_SHARED_DELTAS,
    RELEASE_080_T5_SHARED_DELTAS,
    RELEASE_080_T6B_SHARED_DELTAS,
    RELEASE_080_T7_SHARED_DELTAS,
    ANIMATION_FULL_SHEET_DELTAS,
    ANIMATION_EXPLAINER_DELTAS,
    ANIMATION_STORYBOARD_SHARED_DELTAS,
    RELEASE_090_FOCUS_SHARED_DELTAS,
    RELEASE_090_F3_SHARED_DELTAS,
    NATIVE_DATA_LEAVES_SHARED_DELTAS,
    NATIVE_DISPLAY_CONTENT_SHARED_DELTAS,
    NATIVE_OVERLAY_COMPOSITES_SHARED_DELTAS,
    NATIVE_FORM_COMPOSITES_SHARED_DELTAS,
    CATALOG_HOST_OPTIONS_SHARED_DELTAS,
    ROOT_CATALOG_PROVENANCE_SHARED_DELTAS,
    NATIVE_NAVIGATION_B_SHARED_DELTAS,
    NATIVE_DATA_COMPOSITES_SHARED_DELTAS,
    NATIVE_AI_CONVERSATION_SHARED_DELTAS,
    INITIAL_HTML_GEOMETRY_SHARED_DELTAS,
    INITIAL_HTML_GEOMETRY_REVIEW_SHARED_DELTAS,
    FORMS_DIALOG_SELECT_SHARED_DELTAS,
    NATIVE_NAVIGATION_C_SHARED_DELTAS,
    NATIVE_AI_COMPOSITES_SHARED_DELTAS,
    SELECT_COMPATIBILITY_SHARED_DELTAS,
    SELECT_REVIEW_SHARED_DELTAS,
    SSR_CLIENT_SHARED_DELTAS,
    NATIVE_GENUI_ORIGIN_SHARED_DELTAS,
    TOOL_CALL_AND_CLIPBOARD_SHARED_DELTAS,
    TOOL_CALL_DISCLOSURE_SHARED_DELTAS,
    TOOL_CALL_CANCELLATION_AND_FOCUS_SHARED_DELTAS,
    TOOL_CALL_NATIVE_MERGE_SHARED_DELTAS,
    TOOL_CALL_FORMS_MERGE_SHARED_DELTAS,
    CONTROL_STATE_SHARED_DELTAS,
    CONTROL_STATE_REVIEW_SHARED_DELTAS,
    CONTROL_STATE_BROWSER_SHARED_DELTAS,
    CONTROL_STATE_OWNERSHIP_SHARED_DELTAS,
    CONTROL_STATE_MAIN_MERGE_SHARED_DELTAS,
    TEXTAREA_CONVERSATION_FILE_SHARED_DELTAS,
    CONVERSATION_DESTINATION_FOCUS_SHARED_DELTAS,
    WEB_COMPONENT_FIXES_SHARED_DELTAS,
    CLDR_VALIDITY_SHARED_DELTAS,
    NATIVE_LOCALE_SUBDIVISIONS_SHARED_DELTAS,
    IMPLICIT_ENTRY_AND_WEEK_DATA_SHARED_DELTAS,
    NATIVE_GENUI_TOOL_CALL_MERGE_SHARED_DELTAS,
    CONSUMER_MCP_APPS_SHARED_DELTAS,
    CONSUMER_MCP_APPS_ROUND_TWO_SHARED_DELTAS,
    CONSUMER_MCP_APPS_ROUND_THREE_SHARED_DELTAS,
    STENCIL_4456_RUNTIME_SHARED_DELTAS,
    STENCIL_4456_CONTROL_STATE_SHARED_DELTAS,
    CONTROL_STATE_GENUI_MERGE_SHARED_DELTAS,
    GATE_BLIND_SPOTS_MERGE_SHARED_DELTAS,
    SHARED_CATALOG_VALIDATION_DELTAS,
    INITIAL_HTML_GEOMETRY_MERGE_SHARED_DELTAS,
    INITIAL_HTML_GENUI_MERGE_SHARED_DELTAS,
    SELECT_GENUI_MERGE_SHARED_DELTAS,
    SELECT_REPLAY_AND_CLIPPING_SHARED_DELTAS,
    SELECT_LAZY_POSITION_SHARED_DELTAS,
    SSR_REVIEW_MERGE_SHARED_DELTAS,
    SSR_REVIEW_FOLLOWUP_SHARED_DELTAS,
    SELECT_CLIPPED_MOTION_SHARED_DELTAS,
    SELECT_SCRIPTED_MOTION_SHARED_DELTAS,
    TRAIN_SHARED_DELTAS,
    SELECT_CONTROL_STATE_MERGE_SHARED_DELTAS,
    SSR_DOCUMENTED_EXAMPLES_SHARED_DELTAS,
    OVERLAY_STYLE_TRACKING_SHARED_DELTAS,
    SSR_FORM_AND_OVERLAY_SHARED_DELTAS,
    SELECT_STENCIL_4456_MERGE_SHARED_DELTAS,
    SSR_SCOPED_EXAMPLES_MERGE_SHARED_DELTAS,
    SELECT_LOCALIZATION_AND_LAYOUT_SHARED_DELTAS,
    SSR_INVARIANTS_SHARED_DELTAS,
    SELECT_RECONCILIATION_SHARED_DELTAS,
    SSR_SCOPED_EQUIVALENCE_SHARED_DELTAS,
    STENCIL_FIELD_INITIALIZATION_SHARED_DELTAS,
    REGISTERED_CHART_MERGE_SHARED_DELTAS,
    SSR_FIRST_PAINT_STYLE_SHARED_DELTAS,
    SSR_NATIVE_CONTROL_SHARED_DELTAS,
    SHARED_FORM_AND_WEEK_MERGE_DELTAS,
    SUBDIVISION_MODULE_SHARED_DELTAS,
    WEB_CALENDAR_AND_COMBOBOX_SHARED_DELTAS,
    ENTER_AND_CALENDAR_ACTIVATION_SHARED_DELTAS,
    GRID_ACTIVATION_SHARED_DELTAS,
    MIN_WEB_TRAIN_SHARED_DELTAS,
    DIALOG_LIFECYCLE_SHARED_DELTAS,
    DIALOG_TOOL_CALL_MERGE_SHARED_DELTAS,
    DIALOG_REVIEW_SHARED_DELTAS,
    DIALOG_SECOND_REVIEW_SHARED_DELTAS,
    DIALOG_PRESENTATION_REVIEW_SHARED_DELTAS,
    DIALOG_CONFIRMED_PRESENTATION_SHARED_DELTAS,
    DIALOG_PRESENTATION_QUEUE_SHARED_DELTAS,
    DIALOG_DEFERRED_RENDER_SHARED_DELTAS,
    DIALOG_DISMISSAL_MERGE_SHARED_DELTAS,
    DIALOG_ENTRY_FOCUS_SHARED_DELTAS,
    DIALOG_SEQUENTIAL_FOCUS_SHARED_DELTAS,
    DIALOG_TRAIN_COMBINED_SHARED_DELTAS,
    SELECT_LIVE_VALUE_SHARED_DELTAS,
    SELECT_ATOMIC_COMMIT_SHARED_DELTAS,
    SELECT_SETTLED_COMMIT_SHARED_DELTAS,
    SELECT_REENTRANT_COMMIT_SHARED_DELTAS,
    SELECT_IDENTITY_AND_CONTROL_RELEASE_SHARED_DELTAS,
    SELECT_RELEASE_SEQUENCE_SHARED_DELTAS,
    SELECT_LIFECYCLE_SEQUENCE_SHARED_DELTAS,
    SELECT_RESET_SEQUENCE_SHARED_DELTAS,
    SELECT_NATIVE_ORACLE_SHARED_DELTAS,
    TEXTAREA_TRAIN_MERGE_SHARED_DELTAS,
    TRAIN2_SHARED_DELTAS,
    BUTTON_SURFACE_CONTRAST_SHARED_DELTAS,
    DESIGN_TRAIN_SHARED_DELTAS,
    ENGINE_FIX_SHARED_DELTAS,
    REVIEW_FIX_SHARED_DELTAS,
    RELEASE_VERSION_SHARED_DELTAS,
    DESIGN_REVIEW_0101_SHARED_DELTAS,
    FEEDBACK_011_SHARED_DELTAS,
    REVIEW_011_SHARED_DELTAS,
    RELEASE_012_SHARED_DELTAS,
    RELEASE_013_SHARED_DELTAS,
    PATCH_0111_SHARED_DELTAS,
    ICONS_ON_DEMAND_SHARED_DELTAS,
    DESIGN_REVIEW_SHARED_DELTAS,
    BLOCK_UPDATE_SHARED_DELTAS,
    DESIGN_REVIEW_2_SHARED_DELTAS,
    DESIGN_WINDOWS_SHARED_DELTAS,
    PRE_DEFINITION_PROPS_SHARED_DELTAS,
    DESIGN_DECISIONS_SHARED_DELTAS,
    DEPENDENCIES_2026_12_18_SHARED_DELTAS,
    RELEASE_014_SHARED_DELTAS,
    NATIVE_REVIEW_T1_SHARED_DELTAS,
    NATIVE_REVIEW_T2_SHARED_DELTAS,
    NATIVE_REVIEW_T3_SHARED_DELTAS,
    RELEASE_015_SHARED_DELTAS,
    COMPONENT_REVIEW_015_SHARED_DELTAS,
    COMPONENT_REVIEW_016_SHARED_DELTAS,
  ]) {
    for (const [target, deltas] of Object.entries(shared)) {
      for (const [metric, bytes] of Object.entries(deltas)) {
        limits[target][metric] += bytes;
      }
    }
  }
  for (const { tag, metadata } of components) {
    for (const [target, allowances] of Object.entries(metadata.sizeBudget ?? {})) {
      // run-size-limit.mjs and the token size gate apply these limits per component.
      if (target === 'marginal' || target === 'worstCase' || target === 'tokenTagSheet') continue;
      for (const [metric, bytes] of Object.entries(allowances)) {
        const limit = limits[target][metric] + bytes;
        if (!Number.isSafeInteger(limit)) {
          throw new Error(`Bundle size limit overflow for ${target}.${metric} after ${tag}`);
        }
        limits[target][metric] = limit;
      }
    }
  }
  for (const { tag, metadata } of scenes) {
    const allowance = metadata.sizeBudget?.inventory?.mcpServer;
    if (!metadata.catalog || allowance === undefined) continue;
    for (const metric of Object.keys(limits.mcpServer)) {
      const bytes = allowance[metric];
      if (!Number.isSafeInteger(bytes) || bytes < 0)
        throw new Error(`${tag} needs a nonnegative MCP server allowance for ${metric}`);
      limits.mcpServer[metric] += bytes;
      if (!Number.isSafeInteger(limits.mcpServer[metric]))
        throw new Error(`Bundle size limit overflow for mcpServer.${metric} after ${tag}`);
    }
  }
  validateBudgets(limits);
  return limits;
}

/** The shipped limits: the bases, shared deltas, and each component's allowances. */
export function readBundleSizeBudgets() {
  const componentsRoot = fileURLToPath(
    new URL('../../packages/elements/src/components/', import.meta.url),
  );
  const components = readComponentMetadataByTag(componentsRoot);
  return deriveBundleSizeBudgets(
    Array.from(components, ([tag, metadata]) => ({ tag, metadata })),
    readAnimationScenes(),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.stdout.write(`${JSON.stringify(readBundleSizeBudgets())}\n`);
}
