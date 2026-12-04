---
name: frontend-qa
description: Complete QA discipline for Kimen frontend code — TDD, unit testing, component/browser testing, E2E, flaky-test policy, mutation and property-based testing, accessibility/visual/performance gates, S-ID traceability, and testing generative-UI (LLM-driven) output. Use this skill whenever writing tests, doing TDD, fixing flaky tests, setting up CI quality gates, reviewing test quality, or verifying AI-generated UI — even if the user just says "add tests" or "is this tested?". Pairs with gherkin-use-cases (specs) and frontend-best-practices (implementation).
---

<!--
Kimen constitutional skill, adapted from the founder's frontend-qa baseline
(Marcela Gotta / MarsUI), renamed and rewired for Kimen: ki- components,
scripts/gates/gates-suite.sh as the fast definition of done, daily mutation
quality feedback, S-ID traceability where a contract exists, Kimen catalog
naming.

Section 9 (Rationalizations and red flags) is adapted from "Superpowers"
(https://github.com/obra/superpowers), skills/test-driven-development/SKILL.md
@ release v5.1.0 (commit f2cbfbefebbfef77321e4c9abc9e949826bea9d7),
Copyright (c) 2025 Jesse Vincent (Prime Radiant) - MIT License, rewritten so
"done" points at gates exit 0, never at reviewer or self approval.
See /NOTICE for full third-party attribution.
-->

# Frontend QA

Operating rules for testing frontend code. Tags: **[Always]** non-negotiable · **[Default]** deviate only with stated reason · **[Judgment]** think, don't pattern-match.

Core stance: a test suite exists to let you change code without fear. Every rule below serves that goal; any practice that doesn't (coverage worship, snapshot dumps, gherkinized unit tests) is cut. Public behavior contracts come first when Article II requires them, and tests derive from those scenarios. Bug fixes need a failing regression test, not a new spec. In Kimen, the fast quality suite exiting 0 is the ordinary completion signal (Art. III/X).

## 1. Strategy: what to test where

- **[Always]** Layer 0 is static analysis: TypeScript `strict`, ESLint (with a11y plugins), Zod schemas at boundaries. A bug a type can catch must never need a test. (This layer runs first in the gates suite, Art. X.)
- **[Default]** Testing trophy: unit tests for pure logic → **component tests in a real browser as the bulk** → few E2E journeys. jsdom and Stencil's mock-doc lie about focus, layout, shadow DOM, forms and observers — a `ki-` component renders in a test in exactly one place: the real-browser suite (`packages/elements/browser-tests/`, Vitest browser mode, Playwright provider; Art. III).
- **[Always]** No simulated-DOM component layer. A `*.spec.tsx` beside a component (mock-doc, jsdom, happy-dom) is rejected: it repeats the browser suite scenario by scenario, it reaches private methods and mocks the platform to get anything done, and it forces "is this API missing?" guards into production code that no supported browser needs.
- **[Default]** Pure logic lives in a helper module beside the component (`ki-x.form.ts`, `ki-x.keyboard.ts`, `ki-x.math.ts`, `ki-x.position.ts`, `src/utils/*`) with a node `*.spec.ts` next to it (`pnpm --filter @kimen/elements run test`). A helper that needs a DOM is not pure logic: assert it through the component's public API in the browser suite.
- **[Default]** Each behavior is tested at exactly one level — the lowest level that can observe it. Re-testing the same rule in unit + component + E2E triples maintenance for zero extra safety.
- **[Judgment]** Ask "what breaks if this is wrong, and who notices?" — test value is proportional to blast radius, not to ease of writing.

## 2. TDD — where it pays, honestly

The evidence for TDD-always is mixed; its reliable value is **design pressure** (testable = decoupled) and **a regression net built while context is fresh**. Apply it where that value is real:

- **[Always]** Bug fixes are TDD, no exceptions (Art. III): write the failing test that reproduces the bug BEFORE fixing. A bug without a regression test will return. (The `systematic-debugging` skill makes this Phase 1 of any debug session.)
- **[Default]** TDD for pure logic: validators, parsers, formatters, state machines, data transforms, token resolution, catalog/schema logic. Red → green → refactor with the test list written first.
- **[Default]** Classicist (Detroit) style by default: assert on state/output, use real collaborators. Mock only at process boundaries (network, time, storage, LLM calls). Mockist tests that mirror internal call graphs break on every refactor — the exact failure they're supposed to prevent.
- **[Judgment]** Don't TDD exploratory UI (layout, styling, visual iteration) — write the behavior contract first (Gherkin), iterate visually, then lock behavior in with component tests. Pretending to TDD CSS produces theater, not safety.
- **[Always]** In the red phase, see the test fail FOR THE RIGHT REASON (verified failing, Art. III). A test you never saw fail proves nothing — this is also the #1 defense against AI-generated tests that assert nothing.

## 3. Unit testing rules

- **[Always]** Test behavior through the public API, never internals (Art. III). If a refactor (same behavior) breaks the test, the test was wrong.
- **[Always]** AAA structure (Arrange-Act-Assert), one behavior per test, name = the rule: `rejects expired tokens`, not `test #3 works`.
- **[Always]** No logic in tests (no if/for/try). A test complex enough to need logic needs its own tests — extract builders instead.
- **[Always]** Determinism (Art. III): fake timers for time, seeded values for randomness, no real network, no shared mutable state between tests. A test that passes "most of the time" is a failing test.
- **[Default]** Test data builders with named intent (`aValidCatalog()`, `anExpiredSession()`) over copy-pasted fixture blobs. The test shows only the data that matters to the rule.
- **[Default]** Parameterized tests (`test.each`) for the same rule over many inputs; property-based tests (fast-check) for parsers/validators/serializers — properties like "parse(serialize(x)) === x" find the cases you didn't think of.
- **[Judgment]** One logical assertion per test as a default, not a religion — asserting three fields of one result object is one behavior.

## 4. Test quality — coverage lies

- **[Always]** Two numbers, two roles (Art. III): line/branch coverage is a diagnostic (a floor-finder for what's untested), never a target and never a gate. 100% coverage with assertion-free tests is worse than 70% honest — it buys false confidence.
- **[Always]** Mutation remains the strongest test-quality signal for core logic: **at least 70% on core code changed in the preceding 24 hours**. It runs once daily, never repeatedly in PR or local completion loops. If mutating the code doesn't fail a test, focus the next test work there. Don't run it on glue/presentation code — wrong tool.
- **[Default]** Review tests with the same rigor as code, plus one extra question: "what bug would this catch?" If the answer is none, delete it.

## 5. Component, E2E, and the flakiness war

- **[Always]** S-ID traceability (Art. II): when a behavior contract exists, every scenario ID (S1..Sn) appears in at least one test at the right level. `scripts/gates/check-traceability.sh` checks this, and the test must assert the observable outcome — not merely name-drop the ID.
- **[Always]** Query like a user: by role/label/text first, `data-testid` as fallback, CSS/XPath only when nothing else fits. Role-based queries double as a continuous accessibility probe (Art. V: the accessibility tree is also how agents read our components).
- **[Always]** Assert what the browser painted, never the token that painted it. `expect(computed).toBe(readToken('--ki-x'))` reads one declaration twice: it breaks on every rename and passes on a wrong value. Assert the outcome a person perceives — a state distinguishable from its neighbour, a contrast ratio, a target size, a value that follows a consumer's token override, a part that repaints when the scheme flips (`repaintedUnderForcedDark` in `browser-tests/color-scheme.ts`).
- **[Default]** Cross-cutting guarantees are asserted once, for every component, by the transversal suites: `contracts.browser.spec.ts` (axe + target size, AA contrast of every text run, live theme/scheme switch, reflow, text spacing — per theme × scheme), `hidden-attribute` and `forced-colors`. A component spec does not repeat them, and there is no per-component `*.dark.` functional file: a behavior specific to a scheme is one test in the component's own spec. Pixel fidelity per theme and scheme belongs to the `*.visual[.dark]` galleries.
- **[Always]** Web-first/auto-retrying assertions; never `waitForTimeout`/sleep — fixed waits are the #1 flake source and slow the suite even when green.
- **[Always]** Full isolation: fresh state per test, no execution-order dependence, parallel-safe (own data per worker). Mock external/third-party network in component tests and most E2E.
- **[Default]** E2E budget: a thin set of money-path journeys (form submits, generation flow renders, theme switches). Every E2E must justify why a component test can't catch the same failure.
- **[Default]** Flaky policy: retries are *detection*, not cure. A test that needs a retry gets quarantined (tagged, excluded from merge-blocking) with an owner and a deadline: fix or delete within a sprint. A suite people re-run "until green" is already dead. (A flaky gate is a bug fixed before the gate is trusted, Art. X.)
- **[Default]** Component test minimum per `ki-` component = the five scenario families of Art. II: core behavior, keyboard path, assistive-tech outcome (axe scan + semantics), form participation where applicable (native ownership or FACE), theming/token override. All five are browser tests.

## 6. CI quality gates (the pipeline IS the QA process)

The ordinary PR pipeline exposes one required `quality` result. `scripts/gates/gates-suite.sh` runs the high-signal core once: constitution sync, format, lint (code + styles), strict typecheck, module boundaries, build, public API/token integrity, unit/component tests, Chromium, axe and budgets. S-ID traceability applies only where an Article II contract exists. CI runs the same two gates as parallel jobs — `core` (gates-core.sh) and the Chromium browser gate split into two shards of the elements files — and `quality` is green only when each of them is. Packaging and the three-browser matrix belong to release; mutation runs daily; containment and dependency review are path-scoped; broad security scans run on `main` and weekly. Add a gate only when its defect-detection value exceeds its runtime and maintenance cost.

### Web SSR and progressive enhancement (Art. IV)

Navigate to parser-delivered HTTP fixtures with scripts disabled, with scripts
held until after a user action, and with normal hydration. Verify the sentinel,
computed styles, accessible semantics and native actions before upgrade.
Check that late upgrade preserves the same field, focus, selection, dirty
value, checked state and form data. Confirm one submission path, browser
validity and reset. Fail on hydrate diagnostics or framework recovery.
Use Chromium for PR smoke and the supported three-engine release matrix.

### Native components (React Native, Art. XII)

Native components are tested with Jest 30, React Native's official preset and
`@testing-library/react-native`, scoped to `packages/react-native`; pure logic
and generators stay on Vitest. Query by role and accessible name, assert
callbacks and accessibility state, never internals or snapshots standing in for
behavior. Each test carries the S-ID it proves: the reused web S-IDs from the
component's native applicability matrix and the lot's own native S-IDs. Cover
every theme × scheme composition the component styles, reduced motion, RTL
and 200% font scale. What only a device can prove goes in the PR as iOS and
Android evidence.

## 7. Testing generative UI (LLM output) — different rules

LLM output is non-deterministic; exact-match assertions are the wrong tool. Read `references/genui-testing.md` before testing anything AI-generated. The contract:

- **[Always]** Schema-first: every generated spec validates against the Kimen catalog (Zod). Structural validity is deterministic and cheap — it's the unit test of GenUI.
- **[Always]** Test the guardrail, not the model (Art. VIII — the guardrail is a security boundary): "output contains only catalog components", "actions reference declared handlers", "no unknown props" — never "the AI generates exactly this UI".
- **[Default]** Golden specs with structural/fuzzy comparison for regression (does the dashboard still contain a Metric bound to revenue?), seeds/temperature-0 where the provider allows, tolerance documented per golden.
- **[Default]** Deterministic renderer tests use hand-written specs as fixtures (renderer is normal code — normal rules apply). LLM-in-the-loop tests run as a separate, non-blocking eval suite with pass-rate thresholds, never merge-blocking; a threshold breach auto-opens a prioritized issue for the founder (Art. III).

## 8. Anti-patterns to reject

| Cargo cult | Why it fails | Do instead |
|---|---|---|
| Coverage targets (100%, 90%…) | Breeds assertion-free tests | Daily mutation signal on core logic |
| Snapshot-test everything | Nobody reviews 400-line diffs; rubber-stamping | Targeted assertions; snapshots only for small, stable serialized output |
| Mock everything (London-everywhere) | Tests mirror implementation; refactors break green code | Mock process boundaries only |
| `waitForTimeout` / sleeps | #1 flake source; slow always | Web-first assertions, event-based waits |
| Retry-until-green CI | Hides real races; trust erodes to zero | Quarantine + fix-or-delete policy |
| Gherkinized unit tests | Glue-code tax, no conversation behind it | Gherkin for behavior contracts only |
| Testing AI output with exact match | Non-determinism = permanent red or useless tolerance | Schema + guardrail + golden with fuzzy match |
| E2E for every feature | Slow, flaky, duplicate coverage | Trophy: push down to component level |
| Asserting internal state/private methods | Couples tests to implementation | Public API + observable outcomes |
| A mock-doc/jsdom twin of a browser test | Same scenario asserted twice, the weaker copy needs platform mocks and production guards | One browser test; node `*.spec.ts` only for pure helpers |
| `expect(style).toBe(readToken('--ki-x'))` | The stylesheet compared with itself: red on a rename, green on a wrong value | Assert the perceivable outcome (distinguishable state, contrast, size, repaint) |
| Re-running axe/contrast per component × scheme | The transversal contracts already do it for all components | One scheme-specific behavior test, only where the behavior is the component's own |
| Writing tests after, "to bump coverage" | Tests inherit the code's assumptions and bugs | TDD for logic; tests-from-spec (Gherkin) otherwise |

## 9. Rationalizations and red flags — the excuse table

Adapted from Superpowers' TDD discipline. These are the excuses that show up mid-task, especially under pressure, especially from AI writers. Catching yourself (or a subagent) saying one of these IS the signal.

| Excuse | Reality |
|---|---|
| "Too simple to test" | Simple code breaks. The test takes 30 seconds; the regression takes an afternoon. |
| "I'll write tests after" | Tests written after pass immediately, and passing immediately proves nothing — you never saw them catch the bug. |
| "Tests-after achieve the same goals — it's spirit, not ritual" | Tests-after answer "what does this code do?"; tests-first answer "what should it do?". Tests-after inherit the implementation's blind spots. |
| "I already manually tested it" | Ad-hoc ≠ systematic: no record, can't re-run, and the gates can't see it. Manual verification closes nothing (Art. III). |
| "Deleting X hours of untested work is wasteful" | Sunk cost fallacy. Untested code you keep is debt; the time is already gone either way. |
| "I'll keep it as reference while writing tests first" | You'll adapt it — that's testing after with extra steps. Delete means delete. |
| "I need to explore first" | Fine. Exploration is legitimate — then throw the spike away and start red → green. |
| "This is hard to test, I'll mock more" | Hard to test = design problem. Listen to the test: decouple, inject the boundary, simplify the interface. |
| "TDD will slow me down" | Slower than what — debugging in CI? The red phase is where AI-written assertion-free tests get caught. |
| "The tests pass, so I'm done" | Run the consolidated fast quality suite: it also checks types, API/token integrity, Chromium, axe and budgets (Art. III/X). |
| "The reviewer approved it, so it's done" | Review is optional advice. Quality must be green and merge remains the founder's decision. |
| "This is different because…" | The exception you're crafting is the rationalization. If the case is genuinely exceptional, it goes in the founder's question batch — it is not self-granted. |

**Red flags — STOP and restart the cycle** (any of these means: delete the untested code, go back to red):

- Production code written before its test
- A test that passed the first time you ran it
- You can't explain what the failing run looked like, or why it failed
- Tests added "later, to bump coverage"
- Assertions weakened until the suite went green
- A quarantined test with no owner or deadline
- "Just this once", "it's about spirit not ritual", "I'm being pragmatic"
- Declaring done from your own assessment or a reviewer's without the fast quality suite exiting 0

## Definition of done (testing)

For an ordinary change, done means `scripts/gates/gates-suite.sh` exits 0 and the founder accepts the change. Verify:

1. When an Article II `feature.feature` exists, every S-ID has a test at the right level asserting the observable outcome.
2. Bug fixes carry their regression test, and you watched it fail first.
3. Suite is deterministic: no retries needed locally, parallel-safe.
4. New/changed core logic is inside the daily mutation scope; do not rerun mutation to finish the PR.
5. Component minimum covered per `ki-` component, in the real-browser suite: core behavior, keyboard, axe + semantics, theming/token override, form participation where applicable. No component test runs in a simulated DOM.
6. No new quarantined tests without owner + deadline.

Then run the gates. If they're red, the work isn't done — no matter who says otherwise.
