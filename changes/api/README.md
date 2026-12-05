# Public API compatibility records

This directory contains the inputs to Kimen's public API SemVer gate.
The normative schema is
[`public-api-snapshot-v1.md`](../../specs/018-project-integrity-hardening/contracts/public-api-snapshot-v1.md).

## Layout

- The production baseline comes from the newest `published/vX.Y.Z` marker on
  protected main. The release workflow writes the marker after completing npm
  publication for the entire candidate. Until the first marker exists, the gate
  uses the newest stable tag from before the marker protocol. The gate verifies
  the tag's index and component shards together. A local run needs the tag and
  its Git objects. `baselines/<version>.json` holds frozen snapshots for
  explicit historical comparisons.
- `<feature>.json` declares one public change. It records the protected
  baseline, affected packages, release class, rationale and per-member
  before and after signatures. The gate also reads existing fingerprint
  declarations at this directory level.
- `archive/` contains historical declarations. `pre-067.json` refers to the
  archived cumulative record for `4bc11b8` and its immutable snapshot in
  `accepted/`. The archive uses gzip to keep the frozen record separate from
  incoming changes to the old generated path. The gate reconstructs only
  the deltas the record approved.
- [`packages/elements/generated/public-api/`](../../packages/elements/generated/public-api)
  is the generated candidate. The gate reconstructs its canonical snapshot
  from the index and component files.

- `packages/<package>.json` is the committed API snapshot of a generative
  package: `@kimen/catalog`, `@kimen/emitter`, `@kimen/adapter-a2ui` and
  `@kimen/adapter-mcp-apps`. See
  [Snapshot a generative package](#snapshot-a-generative-package).

Snapshot and declaration files use canonical JSON: recursively sorted keys,
two-space indentation, and exactly one trailing line feed. The digest covers
only the canonical `surface` value.

## Snapshot a generative package

`pnpm check:api` also runs `scripts/gates/check-package-api.mjs`. It reads
each generative package's built `dist/index.d.ts` and records every exported
name with its kinds and printed signature. The gate fails when that differs
from the committed `packages/<package>.json`, and names each added, removed
or changed export. After a deliberate change, build, run `pnpm api:snapshot`,
review the diff and commit it with the change.

Two rules keep the snapshot complete and small. Every package-local type a
public signature reaches must be exported itself, because a signature names
its types but not their members. A data export (`catalogData`) is recorded
by name only, because its declared type is the generated data.
`SURFACE_DOCUMENT` is declared `string`, so its signature is recorded like any
other. The package list lives in
`scripts/lib/package-api-snapshot.mjs`. Unlike the elements gate, these
snapshots carry no baseline, declaration or release class.

## Declare a public change

Regenerate the candidate from the branch's source. On a branch with one public
change, run `pnpm api:declare <slug> <patch|minor|major> "<reason>"` to capture
the deltas the active ledger does not cover yet. Review and commit the new
file. For each member, the gate uses the latest declaration. Its before and
after signatures must equal the published and current signatures,
respectively. Its release class must meet that member's release floor.
Generated TypeScript interfaces use an individual path for each property,
including interfaces inside `Components` and `LocalJSX`. Publishing one
property leaves declarations for other properties eligible.
For older declarations that bind a whole interface or namespace, the gate
verifies the original baseline and exact candidate signatures against the
record before splitting them into member declarations. An unresolved aggregate
supersedes older declarations for its changed members until it is migrated
or a newer declaration covers those members.

When two branches change the same public member, resolve the source and
regenerate it. Declare the resulting value if its signature has changed.
`api:declare` binds directly to the published value and writes an ISO
`declaredAt` timestamp later than every existing declaration in the ledger.
Creation and validation use the same order across both declaration formats.
A record without `declaredAt` takes the date of the Git commit that added its
file. Files without an addition commit come first. File names break timestamp
ties. An earlier declaration for the same member cannot cover a stale latest
record. A member that already matches the published signature needs no
declaration.

## Migrate a cumulative or pre-split declaration

Merge the updated main, keep the branch's legacy declaration at the top of
this directory, and run `pnpm regen`. In
shared-file conflicts, keep the directory-based `check:api` command and the
inventory-based tests from main. Migrate the record in place:

```sh
pnpm api:migrate changes/api/<feature>.json <pre-merge-branch-tip>
pnpm api:migrate changes/api/<other-feature>.json <other-pre-merge-branch-tip>
pnpm check:api
```

The commit argument defaults to `ORIG_HEAD` after a merge. Use the explicit
pre-merge branch tip after rebasing or amending. The command checks the legacy
declaration against its original baseline and sealed candidate. That baseline
can be the frozen bootstrap snapshot or a verified release. For v2 and v3
records that seal an entire interface, the command verifies the old seal
before projecting both signatures onto individual members. Migration preserves the record's order. Each invocation
carries only that record's exact member transitions to the latest published
comparison. Run the full gate after migrating every pending record.
If an intervening release or source conflict changed a declared member's
transition, review it and author a fresh declaration with `pnpm api:declare`.

## Bootstrap baseline 0.0.0

[`baselines/0.0.0.json`](baselines/0.0.0.json) was derived exclusively from Git
object `bbe86e13efadb0b437444af78d059c33f492b662`, the pre-018 `HEAD`, rather
than from the changing feature worktree. It records both package export maps,
20 Custom Elements Manifest component contracts, the frozen root surface (20
runtime values and 12 named/type-star-derived types), all 22 declaration-derived
module surfaces, 939 published semantic or component token leaves, the
effective light/dark values of those leaves in both exported combined
stylesheets, and the Chromium/Firefox/WebKit baseline. Its surface digest is
`b5cf9427802783f74a2b3467a3f02bb3207a7064be984e086fa2dcbccbfb71c7`.

The normalization is part of the baseline contract: conditional package
exports use their runtime `import` target; component facets come from the
historical CEM, with property descriptions matched onto attributes and
requiredness read from Stencil `docs.json`; type-star root exports are expanded
to their named declarations; and token keys are public semantic/component CSS
names whose defaults are resolved in the onmars-light composition. Missing
historical descriptions remain `null` rather than being backfilled. Candidate
generation must apply the same rules before comparison.

The module and stylesheet facets are schema backfills derived from the same
historical object, not from the feature worktree: the historical source was
built with the repository's pinned Stencil version, and the two exported CSS
files were read byte-for-byte with `git show`. CSS aliases are resolved against
the full declaration map before retaining only the 939 public token names;
unit-zero, linear-easing and omitted-zero-shadow-spread equivalents are
canonicalized. The automatic and forced dark contexts must resolve identically.

The v1 grammar requires every frozen root symbol to carry deprecation and
direct-subpath replacement metadata, while the historical source predates
those annotations. The bootstrap snapshot therefore overlays
`deprecatedSince: "0.0.0"` and each symbol's observed direct component
subpath. This is fail-closed: baseline version `0.0.0` is not one minor newer
than the overlay, so it cannot authorize a removal. The source annotations and
the final candidate remain separate, later tasks; this baseline does not claim
that a public minor already shipped the deprecation.

## Explicit fixture invocation

The entrypoint has no repository defaults. Pass explicit fixture paths:

```sh
node scripts/gates/check-public-api.mjs \
  --baseline /path/to/baseline.json \
  --candidate /path/to/candidate.json \
  --declarations /path/to/declarations
```

The fixture interface also accepts a single explicit v1 declaration path
with `--declaration`. Use `--baseline none` only when testing or declaring an
explicit first release. Create future baselines from protected release
artifacts.
