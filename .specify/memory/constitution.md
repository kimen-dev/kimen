<!--
Sync Impact Report
- Version change: 2.1.0 → 2.2.0 (MINOR, principle extended, none removed)
- Modified principles: Article IV adds the script-free web guarantee and
  native light-DOM form ownership alongside the enhanced FACE path.
- Added sections: Technology Standards records four progressive-enhancement
  bets with tripwires for DSD delivery, SSR cost, preservation of first
  interaction, and Stencil maintainability.
- Removed sections: none. The web delivery bet supersedes the SSR deferral.
- Synchronized: digest and master at v2.2.0, AGENTS.md regenerated from
  .specify/templates/agents-template.md, CLAUDE.md, the Constitution Check in
  .specify/templates/overrides/plan-template.md.
- Pending sync: frontend-best-practices, frontend-qa and gherkin-use-cases.
  The phase 0 handoff provides the patch for the protected skills directory.
- Follow-up: spec 309 stages the server export, first-response CSS, browser
  evidence and component rollout. The pilot ceilings require founder approval.
-->

# Kimen Constitution

Kimen is an open-source, AI-First generative UI component library: StencilJS
web components, native React Native components on the same contract, a
neutral schema-constrained catalog, and disposable protocol adapters (A2UI and
MCP Apps; AG-UI streams reach the A2UI adapter). It is
built and run as a
one-person, AI-First operation: agents do most implementation; a single
founder is the only human reviewer. Automated gates substitute for a team and
form a small, risk-focused quality core. Controls stay only while their signal
justifies their runtime and maintenance; the founder's attention is spent only
where leverage is highest.

**Normative source**: the constitution master (v2.2.0), maintained by the
founder outside this repository. This digest is the operative in-repo text:
Spec Kit commands load it, gates check it, and contributions are reviewed
against it. Full rationales and the amendment log live in the master, which
prevails on any conflict.

## Core Principles

### I. AI-First: One Source of Truth
The component contract (TypeScript types + JSDoc) is the single source of
truth. Manifests (docs-json → Custom Elements Manifest), the Zod catalog,
docs, llms.txt, AGENTS.md and the native prop types (Art. XII) are GENERATED
from it, never hand-maintained.
An undocumented public API member is a build failure. Agent legibility is a
deliverable: every component ships machine-readable when-to-use/when-NOT-to-use
metadata; an API a capable agent cannot wire correctly from its description
alone is a defect. Generated artifacts are committed and diffable.

### II. Proportionate Behavior Contracts (NON-NEGOTIABLE)
New public component behavior, a public API change, a new interaction pattern,
or a guardrail/security-boundary change requires a concise Gherkin `.feature`
before implementation. UI components retain the five scenario families and
existing contracts retain traceability. A native implementation of an
existing component reuses its feature through a native applicability matrix
(each scenario applies, is adapted, or does not apply, with the reason); only
genuinely native behavior needs new scenarios. Bug fixes need a failing regression
test, not a new spec; refactors, dependency/tooling work, docs and low-risk
maintenance need no Spec Kit artifacts. The founder approves intent in the
working conversation or PR; repository hash markers never substitute for that
judgment. Plans, checklists and task documents are optional complexity tools.

### III. Test-First and Deterministic Gates (NON-NEGOTIABLE)
Bug fixes start with a failing test. Pure logic is built TDD (red → green →
refactor). An ordinary PR is ready when one fast quality workflow exits 0:
format, lint, strict typecheck, build, focused unit/component tests, Chromium
browser tests, native component tests when native code is affected (Art. XII),
accessibility and relevant API/token/budget checks. Release
verification adds packaging and the three-browser matrix. Coverage is
diagnostic. Mutation runs once daily over core logic changed in the preceding
24 hours, never in the ordinary PR or local completion path; a score below 70%
blocks release and creates focused test work. Tests remain deterministic and
assert behavior through public APIs. LLM live evals stay scheduled and
non-blocking.

### IV. Web Standards and Lightness
Standard web components (Stencil) with generated framework wrappers; native
React Native components follow Art. XII. Semantic
HTML first; no ARIA is better than wrong ARIA; ARIA only per complete APG
pattern. Baseline: current + previous stable Chromium, Firefox, Safari,
verified (PR gate on Chromium; all three engines at pre-release; dropping an
engine is MAJOR). Direction- and language-agnostic by construction: CSS
logical properties only (lint-enforced), no hardcoded user-visible strings,
default accessible labels are overridable props, RTL showcase in CI.
Per-component budget: single-digit KB gzipped; no barrel files; no runtime
dependency without written KB justification.
Web form controls have two first-class modes. In native form-control mode,
a real named field in light DOM owns submission, defaults and native validity.
The component adopts that field in place on upgrade. The enhanced
form-associated custom element (FACE) path uses ElementInternals
(`formAssociated`). One submission path owns each value. Duplicate
submissions through the host and the native field are forbidden.
Reference Target is never load-bearing.
Performance work names its metric and measurement before changing code.

**SSR with Declarative Shadow DOM and progressive enhancement.** Every
supported web component must have an initial HTML representation that exposes
its meaningful content, intended styles and accessible semantics with client
JavaScript disabled. Use server rendering or prerendering and Declarative
Shadow DOM where shadow encapsulation serves the component. Use native HTML
and CSS for behavior they can provide while preserving the approved visual and
accessibility contract. Keep JavaScript for behavior that requires it. Each
affected public interaction contract defines the useful native path or
accessible fallback and verifies that enhancement preserves focus and
user-entered state. Supported browsers must pass the initial-render and
upgrade contracts.

### V. Accessibility: WCAG 2.2 AA and EN 301 549 (NON-NEGOTIABLE)
Normative target: WCAG 2.2 AA plus EN 301 549 (EAA harmonized standard).
WCAG 3.0 is tracked, not targeted. Full keyboard operability with visible
focus; contrast ≥4.5:1 text / 3:1 UI; pointer targets ≥24x24px; focus never
fully obscured; `prefers-reduced-motion` respected. axe-core in CI is the
floor, not the proof: new interaction patterns get a manual APG walkthrough
documented in the PR.

### VI. Closed Tokens, Layered Customization
Zero hardcoded visual values, enforced against the token allowlist: every
visual value resolves from a design token (primitive → semantic → component);
on React Native the same DTCG sources compile to a generated native theme
under the same rule. Customization surface, in order: tokens, then `::part()`,
then slots (native: tokens, then slot props); if a
consumer would need `!important`, fix the API. Mars is the default theme
(the founder's brand), never a requirement: reassigning the semantic token
layer alone restyles every component, proven in CI by a reference second
theme. Container queries over viewport queries inside components.

### VII. Simplicity and Anti-Abstraction
Duplication is cheaper than the wrong abstraction: extract on the third
occurrence. A web component must earn its registration with real behavior or
encapsulated complexity. The simplest design that satisfies the approved
scenarios wins; speculative props and "we might need it" code are rejected.

### VIII. Neutral Catalog, Disposable Adapters
The component contract and neutral catalog are the durable assets; GenUI
protocols are volatile and live behind isolated adapters. No protocol type
leaks into `@kimen/elements`. Each adapter declares the protocol versions it
supports in a compatibility matrix; a protocol's breaking release is absorbed
inside its adapter, never in core. The declarative pattern (schema-constrained
spec rendered from the catalog) is preferred over open HTML surfaces.
Guardrails are tested as a security boundary: only catalog components render,
only declared actions dispatch, unknown props are rejected, no code-execution
path exists from spec data. WebMCP is tracked; no core API is shaped around
it before it stabilizes.

### IX. Public API Stability
The public API carries its own SemVer, distinct from this constitution's
version; catalog and llms.txt are versioned alongside it. Breaking changes
land only on MAJOR (including removed/renamed props, events, parts, slots,
tokens, and browser-baseline reductions). Deprecations ship ≥1 MINOR before
removal, with migration docs and codemods where feasible. Support policy:
only the latest MAJOR receives fixes and security patches. Packaging
correctness is validated mechanically before publish.

### X. Deterministic 20/80 Automation (NON-NEGOTIABLE)
Automation is selected by risk, signal and maintenance cost. The PR-blocking
core stays small: format, lint/static accessibility, strict typecheck, module
boundaries, build, tests and public API/token integrity. One consolidated
quality result is required on `main`. Containment runs only for sandbox
changes, dependency review only for dependency changes, mutation daily, and
broad SAST/secret/CVE scans on the protected branch and weekly. Security stays
layered without duplicating tools for appearances. Required gates are
deterministic, reproducible and fast enough to run once; flaky, redundant or
chronically low-signal gates are simplified or removed. Releases use trusted
publishing with signed provenance and hardened, least-privilege CI. On React
Native, physical direction style keys and literal visual values fail native
lint, drift from the generated contract or theme fails the parity checks, and
shared logic that reaches for DOM types fails to compile (Art. XII).

### XI. Operational Security of Agents (NON-NEGOTIABLE)
Article X governs what agents produce; this article governs how agents are
contained. Unattended loops run in sandboxed, disposable environments with
least-privilege credentials: no production tokens, no publishing rights, no
long-lived secrets readable by the agent. Permission-bypass execution is
forbidden outside a credential-free sandbox. Publishing credentials exist
only as short-lived OIDC inside CI. Agent-environment egress is restricted to
declared registries and endpoints.

### XII. Native Platform: One Contract, Native Views
`@kimen/react-native` ships native components: real platform views built from
React Native primitives and `react-native-svg`. A WebView, embedded web
components, a DOM shim or `react-native-web` is never a rendering path, not
even a fallback. Native components reuse Kimen's durable assets instead of
re-implementing them: the generated contract (the React wrappers' names, enum
values, defaults and callbacks), the DTCG tokens compiled to a native theme,
each component's Gherkin through its native applicability matrix, DOM-free
logic, and the catalog's validation (native GenUI rendering keeps every Art.
VIII guardrail). DOM-free logic is shared in place, never copied: a module both
platforms use stays in its source package, is listed in a cross-platform
allowlist, compiles without DOM types and is bundled into the native build;
logic embedded in a web component is extracted into a sibling module,
behavior-preserving, only when a native component needs it. `@kimen/elements`
keeps zero runtime dependencies and unchanged output and budgets; a separate
shared package is reconsidered at the third consumer (Art. VII). Eligibility
is explicit: web- and desktop-only components and web-only contract members
(form association, parts, slotted styling) are excluded with a documented
reason. Baseline: pure JavaScript (Expo, Expo Go included, and bare React
Native), New Architecture only, current and previous stable React Native
minor (raising it is MAJOR); runtime dependencies are peers only (React, React
Native, `react-native-svg`), anything needing another native module is a host
callback. Accessibility: platform accessibility APIs expose role, name, state,
value and actions; touch targets ≥44x44 dp; text scales to 200% without loss;
system reduced motion honored; live content announced; contrast from the same
tokens; start/end style keys only; no hardcoded user-visible strings.
Verification: the native suite (Testing Library over React Native's official
test preset) in the quality workflow when native code is affected; contract
parity, token parity, DOM-free shared logic and native lint as mechanical
gates; a size budget per native entry; rendered iOS and Android evidence for
UI-affecting native changes.

## Technology Standards & Declared Bets

TypeScript strict on TS 6 (tsc authoritative; tsgo only as optional
accelerator) · StencilJS · React Native (New Architecture) with
`react-native-svg` for native components · Zod at the guardrail/GenUI boundary
only · Style Dictionary v5 with DTCG 2025.10, compiled to CSS variables and a
React Native theme (no reliance on features Style Dictionary does not
implement) · Vitest 4 browser mode via `@stencil/vitest` (Playwright provider)
· Jest 30 with React Native's official preset and
`@testing-library/react-native` for native components only · Playwright E2E ·
Stryker + fast-check · axe-core · size-limit · pnpm + Nx (zero dependency on
Nx Cloud). Packages: `@kimen/tokens`, `@kimen/elements`, `@kimen/catalog`,
`@kimen/adapter-*`, generated wrappers (`@kimen/react`, ...),
`@kimen/react-native`. Components are scaffolded from Nx
generators, never by hand. Replacing a pillar (compiler, token system, test
runner, monorepo tooling) is a constitutional amendment with a written bet;
declared bets and their tripwires (Stencil → Lit exit path; Nx Cloud trigger;
React Native for native components,
with Jest for native tests until React Native supports Vitest officially) live
in the master. License:
Apache-2.0. External contributions pass the same gates, with DCO sign-off.

### SSR with Declarative Shadow DOM and progressive enhancement

1. **DSD is the standard shadow delivery path.** DSD gives encapsulated
   components their first paint from the parsed response. A supported browser
   failure in first paint, semantics or a required native action holds the
   affected rollout until a native or scoped fallback passes the same tests.
2. **SSR has a bounded cost.** Measure the server bundle, integrated client
   delta and expanded and compressed HTML. Crossing an approved ceiling or
   the repeat-fixture tripwire triggers measured comparison of CSS sharing,
   scoped delivery or native HTML. Budget increases require founder approval.
3. **Hydration preserves the first interaction.** Any unexplained server
   diagnostic, framework recovery, replaced active control, lost edit or
   selection, or duplicate action in a required fixture blocks promotion.
   Add a regression test for the failure.
4. **Stencil remains maintainable.** If a supported upgrade breaks the render,
   registration or annotation contract, or the fixes still depend on private
   compiler or runtime patches after two upgrade attempts, compare the pinned
   path, the supported upgrade and the existing Lit exit path on the same
   fixtures, budgets and browser matrix. Bring the decision to the founder.

## Development Workflow, Human Gates & Emergency Procedure

Default path: clarify → add a concise contract only when Art. II requires it →
implement with appropriate tests → run the fast quality workflow → founder
merge. Spec Kit planning/checklist/task stages are optional and used only when
they materially reduce uncertainty. Clean-context review is one optional,
non-blocking pass for large diffs, public API/security boundaries or unfamiliar
interaction patterns. It reads the PR diff, relevant contract and test results
directly: no packet hashes, attestations, Check Run App or review rounds.
Confirmed Critical defects are fixed; suggestions go to the backlog. UI changes
include rendered evidence when visual behavior matters. Single writer per
feature; parallel work only across independent worktrees.

The founder may override a failing non-security check for an urgent fix with a
brief PR note; repeated overrides mean the check is fixed or removed. Broken
releases roll forward. Every escaped defect gets a focused regression test; a
new repository-wide gate is added only for a repeated or high-impact defect
class whose ongoing cost is lower than the failures it prevents. Vulnerability
reports follow coordinated disclosure per SECURITY.md.

## Governance

This constitution supersedes all other practices and agent instructions;
skills (`gherkin-use-cases`, `frontend-best-practices`, `frontend-qa`) are its
executable elaboration and never drift: an amendment that changes guidance a
skill elaborates updates that skill in the same change. Amendments: the
founder amends the constitution master and regenerates this digest in the
same change (plus any artifacts the amendment makes stale), with written
rationale and migration notes.
Versioning: MAJOR = principle removed/redefined, MINOR = principle added or extended,
PATCH = clarification. Two version lines must never be confused: this
constitution's version and the library's public API SemVer. The founder's merge
decision verifies compliance. Complexity must always justify itself.

**Version**: 2.2.0 | **Ratified**: 2026-06-12 | **Last Amended**: 2026-12-04
