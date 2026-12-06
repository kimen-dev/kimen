# Public contract: `<ki-dialog>`

Boolean attributes follow the [2026-11-27 founder decision](../spec.md).

The [scenarios](../feature.feature) and [lifecycle requirements](../spec.md)
define the observable behavior. The [generated component reference](../../../packages/elements/llms/ki-dialog.md)
lists the full API.

## Element

`<ki-dialog>` presents a native shadow-root `<dialog>` in the top layer.
Forms and footer actions can use the platform's native form behavior.
The [fullscreen variant](../../126-fullscreen-dialog/spec.md) adds a header
with Close and an optional confirmation action.

## Attributes / properties

TypeScript exposes them as typed properties with complete JSDoc (Art. I: an
undocumented member is a build failure). All reflect.

| Attribute | Type | Default | Contract |
|---|---|---|---|
| `open` | `boolean` | `false` | Reflected desired visibility (FR-001). Setting true requests a modal and clearing it requests dismissal. Acceptance clears the attribute immediately unless a newer instruction requests another opening. A DOM move preserves the latest request. |
| `heading` | `string` | — | The dialog title, rendered as an `<h2>` in the `heading` part and wired as the accessible name via same-root `aria-labelledby` (S9, FR-008). A heading is expected on every dialog; absent/empty renders no title and leaves the dialog UNNAMED — documented invalid usage (APG requires a name), never a crash. No `heading-level` attribute in v1 (recorded additive candidate). |
| `description` | `string` | — | A brief visible summary referenced by the native dialog's `aria-describedby` (S20). Blank values remove the description. |
| `fullscreen` | `'never' \| 'compact' \| 'always'` | `'never'` | Selects centered or fullscreen presentation. See [Spec 126](../../126-fullscreen-dialog/spec.md) for compact behavior and actions. |
| `close-on-backdrop` | `boolean` | `false` | Opt-in backdrop dismissal (FR-007). When true, a completed backdrop click closes with reason `backdrop` (S4). A false value keeps the dialog open (S17). |

## Methods

| Method | Contract |
|---|---|
| `show(): Promise<void>` | Opens the dialog modally; observably identical to adding `open`. No-op while already open — no state change, no event (FR-002). |
| `close(): Promise<void>` | Closes the dialog; observably identical to removing `open`; the resulting `ki-close` reports `reason: 'method'`. No-op while already closed (FR-002, S15). Footer actions never close the dialog by themselves — the application wires them to this method (FR-009). |

## Slots

| Slot | Contract |
|---|---|
| default | The dialog body: the message, brief critical input, or a composed hero icon (spec anatomy). When taller than the viewport, the body region scrolls INSIDE the dialog; the dialog itself never exceeds the viewport (FR-015). |
| `footer` | The actions row, aligned to the end of the writing direction (RTL mirrors by construction — S13). Slotted actions do NOT close the dialog by themselves: wire each one to `close()` (FR-009). An empty footer collapses completely (no phantom spacing). Named `footer` for batch consistency with ki-card (spec Assumptions). |

## Parts

| Part | Contract |
|---|---|
| `dialog` | The dialog surface: background/ink, border, elevation, radius, padding, width bounds. Carries the visible focus ring when the surface itself takes focus (no focusable content — FR-005). First restyling hook after tokens. |
| `header` | The fullscreen heading and its controls. |
| `heading` | The `<h2>` title (rendered only when `heading` is non-empty). Source of the accessible name. |
| `body` | Wrapper around the default slot; the scroll container (FR-015). |
| `footer` | Wrapper around the `footer` slot; the end-aligned actions row. |

The backdrop is NOT a part: it is a `::backdrop` pseudo-element, which
`::part()` cannot address; its single customization surface is the
`--ki-dialog-backdrop-bg` token (research D7).

## Events

| Event | Semantics |
|---|---|
| `ki-open` | The platform presented an opening and initial focus is ready. `detail.openingId` identifies that opening. The event bubbles, is composed, and has `cancelable: false`. |
| `ki-close` | Bubbles, is composed, and has `cancelable: true`. `detail.openingId` matches `ki-open`. `detail.reason` is `method`, `escape`, `backdrop`, or `command`. A fullscreen request carries `detail.phase === 'request'` and honors `preventDefault()`. Other paths carry `detail.phase === 'completion'` after dismissal. An accepted fullscreen request itself is the close notice. |
| `ki-confirm` | The built-in confirmation action was activated. The app validates, saves and dismisses as appropriate. |

## Keyboard

- **Escape** requests dismissal. A fullscreen consumer can veto the request.
- **Tab / Shift+Tab** follow the sequential order inside the dialog and wrap
  at its edges (S7, S21–S24). Slotted controls keep their native behavior.

## Focus contract (FR-005)

- Initial focus prefers the slotted `autofocus` element, then the first
  available control, then the dialog surface. The opening announcement
  follows focus. In destructive confirmations, place `autofocus` on the
  least destructive action.
- When the closing opening still owns focus, restore the invoker or use the
  documented body fallback (SC-003). An older close leaves the newer
  opening's focus intact.

## Assistive-technology exposure

- Role `dialog` and modal state come from the native element — the
  component writes no `role`/`aria-modal` (S9).
- The accessible name is the `heading` text via same-root
  `aria-labelledby` (S9); a heading-less dialog is unnamed (documented
  invalid usage).
- The native dialog describes itself with the text from `description` (S20).
- While open, everything outside the dialog leaves the accessibility tree —
  native modal inertness (S10, SC-002).

## CSS custom properties (component token layer)

The full vocabulary (18 tokens per theme) in
[data-model.md](../data-model.md#token-vocabulary-component-layer--18-per-theme).
Guarantees:

- Every visual property — surface, backdrop, border, elevation, radius,
  padding, gap, width bounds, heading typography, focus ring, motion —
  resolves from `--ki-dialog-*` (FR-010); both shipped themes (onmars,
  material3) resolve the full set. The M3 look (surface-container, shape,
  elevation-without-border, scrim, entrance motion) lives entirely in
  material3 token values.
- The backdrop is themed through `--ki-dialog-backdrop-bg`, resolving from
  the 001 semantic overlay family — the first themed overlay surface in the
  library.
- Any open/close motion resolves from `--ki-dialog-motion-{duration|easing}`
  and is suppressed under `prefers-reduced-motion` (FR-011, S14): the
  entrance transition simply does not exist under reduced motion. onmars
  ships no motion (`0ms` — design-source-honest); material3 ships an M3
  entrance fade.
- Layout uses logical properties only (FR-014); footer actions follow the
  writing direction (S13).
- Text contrast `--ki-dialog-fg`/`--ki-dialog-bg` ≥ 4.5:1 and focus-ring
  non-text contrast ≥ 3:1 hold in every theme × scheme — CI-gated by the
  extended component sweep (research D9).
- Missing theme values fall back through the cascade to onmars defaults
  (001 contract).

## Agent-facing metadata (Art. I, carried as JSDoc → generated docs/catalog)

- **When to use**: an interrupting decision or short focused task that must
  be resolved before returning to the page — destructive confirmations,
  blocking choices, brief critical input. Always give it a `heading`; wire
  every footer action to `close()`; in destructive confirmations put
  `autofocus` on the least destructive action.
- **When NOT to use**: non-blocking feedback (ki-alert, future ki-toast),
  supplementary hints (ki-tooltip), and workflows that need their own page.
  Use the fullscreen variant for a single longer modal task. Robustness notes: unrecognized attributes leave the dialog
  closed with defaults (S5).

## Compatibility

The lifecycle applies to centered and fullscreen dialogs. Consumers can
correlate delayed notifications with their own active decision by comparing
IDs. The generated reference is the source of truth for API declarations
and event types.
