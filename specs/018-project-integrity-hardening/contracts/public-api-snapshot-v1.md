# Public API snapshot and declaration v1

Canonical snapshot shape:

```json
{
  "schemaVersion": 1,
  "surface": {
    "packages": {
      "@kimen/elements": {
        "version": "0.1.0",
        "exports": {},
        "modules": {},
        "components": {},
        "rootSymbols": {
          "KiButton": {
            "deprecatedSince": "0.1.0",
            "replacement": "@kimen/elements/ki-button"
          }
        }
      },
      "@kimen/tokens": {
        "version": "0.1.0",
        "exports": {},
        "modules": {},
        "stylesheets": {
          "./css": {
            "target": "./dist/css/tokens.css",
            "contexts": { "light": {}, "dark": {} }
          }
        },
        "tokens": {}
      }
    },
    "browserBaseline": ["chromium", "firefox", "webkit"]
  },
  "surfaceSha256": "<sha256 of canonical surface only>"
}
```

All keys and set-like arrays use deterministic lexical ordering; serialization
ends in one LF. Component facets include properties, attributes, events,
methods, slots, parts and CSS custom properties with type/default/required,
`deprecatedSince` and replacement metadata. Export entries and legacy root
symbols also carry target, deprecation version and direct-subpath replacement;
every root symbol must be covered and no new one may appear. The envelope digest
covers only canonical `surface`, avoiding self-reference.

Spec 067 records founder approval on 2026-11-19 for the candidate's split
storage. `packages/elements/generated/public-api/index.json` holds shared
facets and the whole-surface digest. `components/<tag>.json` holds one
component's facets and its direct package export and module declaration.
The gate reconstructs the canonical v1 envelope from the index and shards
and checks its digest. Each shard is required and drift-checked. Release
baselines retain the standalone canonical envelope and the same digest.

`modules` inventories the symbols and declaration signatures of every public
export. `stylesheets` inventories only exported combined CSS entrypoints and
records the normalized effective value of every public semantic/component
token in light and dark contexts. Resolution follows `var()` aliases across
the full stylesheet and takes the scheme's branch of every `light-dark()`
value; a theme stylesheet carries overrides only and is resolved over the
default stylesheet it is loaded with. An sRGB `color-mix()` of a resolved
colour with `transparent` is recorded as the `rgba()` it computes to (the
colour's channels at the scaled alpha), so a translucent ramp variant
derived from its step publishes the same value as the literal it replaced. The emitted grammar is closed (the
colour-scheme rules, one token rule per stylesheet, no conditional rules):
anything else fails the gate. Internal DTCG type/default representation
changes — and changes in how the stylesheets carry the same effective values —
do not override this published CSS contract.

The production gate reads the newest `published/vX.Y.Z` marker on protected
main and verifies the snapshot digest across its index and component shards.
The release workflow records that marker after all candidate packages reach npm.
Until the first marker exists, the gate uses the newest stable release tag
from before the marker protocol. The local Git repository must contain that
release. Explicit historical baselines can use
`changes/api/baselines/<version>.json`. A missing baseline is allowed only for
an explicit first-release declaration.

## Active change declarations

The founder approved additive declarations under Art. X on 2026-11-19 in
[spec 067](../../067-merge-friendly-checks/spec.md). Snapshot schema v1 and the
protected-release comparison still apply. Each public change has a declaration
at `changes/api/<slug>.json`. The gate reads every JSON declaration at that
directory level.

```json
{
  "schemaVersion": 3,
  "packages": ["@kimen/elements"],
  "baselineVersions": { "@kimen/elements": "0.9.0" },
  "baselineSha256": "<64-hex>",
  "declaredAt": "2026-12-05T05:30:00.000Z",
  "deltas": {
    "/packages/@kimen~1elements/components/ki-button/properties/legacy": {
      "before": "<64-hex>",
      "after": "<64-hex>"
    }
  },
  "release": "major",
  "reason": "Remove the deprecated legacy property after one minor cycle."
}
```

Each JSON Pointer names a member. Its before and after signatures are SHA-256
digests of canonical arrays containing the bound member value. An empty array
represents absence. A newly added collection or set member can bind its
presence separately from its contents. Each declaration's package list
matches its deltas and its package versions match the verified baseline it
names. Existing schema v2 files continue to bind exact before-to-after deltas
through their original fingerprints.
TypeScript interfaces use a member path below the module symbol, such as
`/symbols/JSX/interfaces/LocalJSX/KiTextarea/properties/maxlengthMode`.
Interface headers and the remaining symbol signature have separate paths.
For schema v2 and v3 declarations that bind a pre-split module symbol, the
gate verifies both full signatures against the declaration, using its own
baseline and the candidate. It then uses the same member projection for
those signatures and the published comparison. A different candidate
member signature requires its own declaration. When a merge changes an
unrelated member in the sealed symbol, `api:migrate` verifies the original
seal from the pre-merge snapshot and carries the matching individual
transitions into the latest published comparison.

For each changed member, the latest declaration must bind the exact jump
from the published signature to the current signature. The record with the
latest `declaredAt` wins. The declaration CLI writes an ISO timestamp later
than those already in the ledger. For older records, use the Git addition
commit date. Records without an addition commit sort first. File names
resolve ties. Pre-split declarations use this same order. An unresolved
aggregate supersedes older member bindings within its changed interface.
The latest record contributes its release
class if both signatures match and the class meets the member's release
floor. Earlier entries for that member are ignored. Declarations for other
members keep their own precedence. A member whose signature already matches
the published snapshot needs no declaration. Unknown unowned deltas and new
frozen-root symbols always fail.

The one-time `pre-067.json` record rehydrates the already accepted deltas
from a frozen snapshot and its archived cumulative declaration. The accepted
snapshot is immutable and has the candidate digest recorded at `4bc11b8`.
Its coverage applies only to exact deltas still present. Normal declarations
use the inline delta map. An explicit first release still requires one exact,
digest-bound v1 first-release declaration for all candidate packages.

Classification:

- MAJOR: removed/renamed facet, export, module symbol, stylesheet context or
  token; narrowed type; optional→required; changed published default/effective
  CSS value; browser baseline reduction; unknown.
- MINOR: additive optional facet/export/module symbol/stylesheet context/token.
- PATCH: description or implementation-only delta.

Removal remains forbidden even with a MAJOR declaration unless the baseline
proves non-empty deprecation/replacement metadata shipped for at least one
intervening MINOR. Missing or stale baseline/candidate digests fail closed
unless the exact first-release contract applies.
