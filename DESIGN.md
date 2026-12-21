# DESIGN.md

The visual rules of Kimen's default theme, **onmars v2 "Calma"**, as
`@kimen/tokens` ships it. The tokens are the source of truth. This file
states the intent behind them, so reviews, agents and theme authors can tell
a correct screen from a wrong one. Values are onmars light / dark unless
noted. The per-token reference is
[`packages/elements/docs/tokens-reference.mdx`](packages/elements/docs/tokens-reference.mdx).

## Principles

- **Neutral first, on paper.** Warm paper and charcoal surfaces, warm ink
  actions, and one terracotta accent.
- **Flat and opaque.** Surfaces are opaque and edged with a hairline. Only
  things that float and explicitly elevated cards cast a shadow. There is no glass, blur or bevel.
- **Calm type.** Instrument Sans for the UI, Newsreader for titles and
  display text.
- **Readable by construction.** Every text pair and control boundary clears
  WCAG. A gate measures them in every theme, scheme and preference mode
  (`packages/tokens/scripts/check-contrast.mjs`).

## Layers

Primitive (`ki-color-*`, `ki-space-*`, `ki-radius-*`) → theme (onmars picks:
brand ramp, fonts) → semantic (`ki-surface-*`, `ki-text-*`, `ki-outline-*`,
`ki-elevation-*`) → component (`--ki-<component>-*`).

- Components read only semantic and component tokens.
- A rebrand reassigns the theme or semantic layer, never component CSS.
- Customize in this order: tokens, then `::part()`, then slots. A change that
  needs `!important` is an API bug.
- Every scheme-dependent token is one `light-dark()` value, so nothing is
  hard-coded per scheme.

## Colour

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `ki-surface-base` | `#f9f7f4` (= s1) | `#1b1916` (= s0) |
| Cards, fields, menus | `ki-surface-s0` … `s3` | `#ffffff` → `#ebe7e1` | `#1b1916` → `#312f2b` |
| Primary action fill | `ki-surface-primary-med-em` | `#1d1a16` ink | `#edebe7` |
| Accent ramp | `ki-color-brand-500` | `#bc4c26` terracotta | same ramp |
| Body and headings | `ki-text-high-em` | `#181613` | `#edebe7` |
| Supporting text | `ki-text-med-em` / `low-em` | `#5e5953` / `#6b665f` | `#bfbcb6` / `#9e9b96` |

- **Ink plus one accent.** Primary fills are warm ink:
  `ki-text-primary-on-primary` reads 17.3:1 on them in light and 14.7:1 in
  dark.
- **Accent roles.** Terracotta marks these roles:
  - **Selection and current place:** the chosen row or item and the
    current destination take the rust tint `ki-surface-primary-low-em` with
    `ki-text-primary-on-primary-light`, 6.2:1 or more.
  - **Links and ghost actions:** `ki-text-primary-high-em`, 4.8:1 or more on
    s0–s3.
  - **The focus ring:** `ki-focus-ring-color`.

  A checked checkbox or radio, an on switch, a selected toggle or filter chip,
  and the selected segment take the ink fill `ki-surface-primary-med-em`.
  An avatar, a FAB menu or a media control is not a selection. In onmars they
  take neutral fills (`ki-surface-s3`, the ink FAB, quaternary buttons).
- **Danger is crimson**, so an error never reads as the accent.
- **Status** comes in four tones: info (cyan), success (green), warning
  (amber) and danger (crimson). Each has `high-em`, `med-em`, `low-em` and
  `base-em` steps for surface, text and outline.
  - Status is never colour alone: alerts and badges carry words, and
    `ki-status` needs a label.
  - Tinted containers use `ki-surface-<tone>-tint`, which is opaque in v2.
    A non-neutral alert is the tone's tint, edged by `ki-outline-<tone>-low-em`
    and headed by the tone's glyph.
- **Text inks.**
  - The neutral inks reach 5.0:1 or more on s0–s2.
  - The tonal `high-em`, `med-em` and `low-em` inks reach 4.5:1 or more on
    s0–s2, in both schemes and in Material 3.
  - Two families are not for readable text: `ki-text-base-em` (disabled ink,
    which WCAG exempts) and the tonal `base-em` inks (decorative tints).
- **Fixed inks.** `ki-text-white` and `ki-text-black` never change with the
  theme. Use them only on `ki-surface-white`, `ki-surface-black` or fixed
  imagery.

## Surfaces, edges and depth

- **Edges, not shadows.** Cards sit on the page with a 1px `ki-outline-low-em`
  hairline (10% ink) and no shadow. A surface declares its depth once, as a
  border or as a shadow, never both. An elevated card uses its token-backed resting shadow.
- **Control boundaries.** A control that can be empty (field, checkbox, radio,
  switch) is edged by `ki-outline-control`, at 3:1 or more on s0–s3.
- **Floating layers.** Shadows use the one elevation scale,
  `ki-elevation-e1` to `e4`: warm and low in light, black in dark.
  - Menus, popovers and tooltips use `e3`, dialogs `e4`.
  - Never add a shadow that is not a token.
- **No translucency.** `ki-effect-component-backdrop-blur` is 0, and fills
  are opaque. The translucent and bevel tokens remain only so another theme
  can turn them back on.
- **Inverse and scrim.** Tooltips are inverse. The dialog scrim dims in both
  schemes.
- **Corners** are soft, not round:
  - controls pair height and corner by size, in px: 24/6, 32/8, 40/10,
    48/12 and 56/14;
  - fields 10px, alerts 12px, cards 14px, dialogs 18px;
  - round shapes and selected pills follow [the shape rules](#2-shape).

## Buttons

| Variant | Look |
| --- | --- |
| `primary` | The ink fill |
| `secondary`, `tertiary` | The same opaque surface with a hairline |
| `quaternary` | Neutral text |
| `ghost` | Accent text |

Prefer `primary`, `secondary`, `quaternary` and `ghost`. `variant` is
hierarchy; `tone` is intent. Never use `variant` to signal danger.

## Type

- **Families.**
  - **Instrument Sans** for UI and body text (`ki-typography-family-body`),
    weight 500 for body text.
  - **Newsreader** for titles and display text
    (`ki-typography-family-display`), weight 500.
  - **JetBrains Mono** for code.
  - A product that wants an all-sans look sets the display family to the body
    family.
- **Roles.** Each is a size and line-height pair.

  | Role | Size / line height |
  | --- | --- |
  | `display-1` | 76 / 80px |
  | `display-2` | 88 / 96px |
  | `display-3` | 104 / 104px |
  | `heading-1` … `heading-6` | 22 → 62px |
  | `title-1` / `title-2` | 15 / 18px |
  | `body-1` / `body-2` | 13 / 15px |
  | `caption-1` / `caption-2` | 11 / 12px |
  | `overline` | 11 / 16px |

- **Use.** Components set UI text in `body-1`; reading text uses `body-2`.
  `caption-1` is for counters and dense meta, never sentences. Display line
  heights are at least 1.0× the size.
- **Tracking** tightens gently on headings and display (`xs` −0.005em to `lg`
  −0.02em).

## Space, motion and states

- **Space.** `ki-space-*` is a rem scale on a 16px root.
  - Compact density (`data-ki-density="compact"`) drops control heights by
    8px and scales padding by 0.75.
  - No pointer target goes below `ki-size-target-min` (24px).
- **Motion.** Durations are 150, 260 and 380ms, and the ease-out has no
  overshoot. Every transition sits behind
  `@media (prefers-reduced-motion: no-preference)`.
- **Focus.** Every focusable element shows a solid 2px ring at a 2px offset
  in `ki-focus-ring-color`, plus a soft glow. Restyle it, never remove it.
- **Preference modes.**
  - More contrast: neutral text 7:1, control boundaries 4.5:1, container
    edges 3:1, a 3px ring.
  - Reduced transparency: every content surface opaque, no blur.
- **Logical properties only.** `dir="rtl"` mirrors every component.

## Component rules

Every new component, and every component without a reference design, follows these rules in onmars. They are the onmars style guide for components: read them before you design, build or review one, and record in the spec which source component each part derives from.

The rules are measured from the 25 families with a reference design: Button, IconButton, Input, Textarea, Select, Checkbox, RadioGroup, Switch, Alert, Toast, Badge, Status, Progress, Indicator, Dialog, Tooltip, Tabs, Card, List, Divider, Scroller, Avatar, Icon, Video and Qr. The other 54 families were drawn without one, and in 15 of them the Material 3 theme changes no geometry at all, so they shipped with Material's shapes in onmars. A component that this section can explain reads as onmars. A value this section does not name, such as a 20px corner or a 64px bar, is usually inherited from Material 3.

These rules add to the sections above; where both speak, they agree. Material 3 keeps its own shapes: nothing here changes that theme.

### 1. Start from the nearest source component

Before you choose a single value, name the source component that each part behaves like, and take that part's tokens. A new component invents nothing a source component already decides.

| The part is… | It looks like | Tokens to alias |
| --- | --- | --- |
| An action, a trigger or a toggle | `ki-button`, `ki-icon-button` | `--ki-button-<size>-*`, the variant and `selected` tokens |
| A field, a search bar, a picker's input | `ki-input` | `--ki-input-*` |
| A choice that is on or off | `ki-checkbox`, `ki-switch`, the `ki-button` toggle | the `selected` and `checked` tokens |
| A floating list, panel or results view | `ki-menu`, `ki-popover` | `--ki-menu-*`, `ki-elevation-e3` |
| A container on the page | `ki-card` | `--ki-card-*` |
| A navigation destination or a list row | `ki-sidebar-item`, `ki-list-item` | the `current` and `selected` tokens |
| A track, a fill or a position mark | `ki-progress`, `ki-indicator`, the `ki-switch` thumb | `--ki-progress-*`, `--ki-switch-thumb-*` |
| A message about state | `ki-alert`, `ki-badge`, `ki-status` | the tone tokens |

Write the mapping into the spec. Each visual decision says "Derived from `ki-<source>`" instead of "Agent's choice".

### 2. Shape

Controls use one scale. Height and corner always travel together, and a control is `md` unless it has a reason not to be.

| Size | Height | Corner | Label | Icon |
| --- | --- | --- | --- | --- |
| `xs` | 24px | 6px | 12px | 14px |
| `sm` | 32px | 8px | 13px | 16px |
| `md` | 40px | 10px | 13px | 18px |
| `lg` | 48px | 12px | 15px | 20px |
| `xl` | 56px | 14px | 18px | 24px |

- Take the values from `--ki-button-<size>-height`, `-radius`, `-font-size` and `-icon-size`. `ki-icon-button` uses its own glyph scale (16, 18, 20, 24 and 28px). Never mix a height from one size with a corner from another: a 56px control has a 14px corner, never 16px or a pill.
- Nothing outside the scale: no 64, 80, 96 or 112px controls or bars. Stacked-icon tabs retain the 64px minimum defined by the tabs variants contract.
- Containers: tooltips 8px, menus, popovers and alerts 12px, cards 14px, toasts 16px, dialogs 18px, all from `ki-radius-component-*` through the source component's token.
- Nested corners step down: the inner corner is the outer one minus the gap between them (a segmented track at 10px holds 8px segments; a 12px menu holds 8px rows).
- Round (`ki-radius-round`) only for things that are round by nature: avatars, status dots, radios, indicator and position dots, progress and slider tracks, spinners. And for one state: a toggle or filter chip that is selected becomes a pill, as `ki-button` toggle does. The `ki-icon-button` toggle is circular when unselected and a rounded square when selected. Never a whole bar, field, card, menu row or unselected chip.
- Thumbs and handles are rounded rectangles, like the switch thumb (`--ki-switch-thumb-radius`, 6px).

### 3. Size and density

- Spacing sits on a 4px grid. Gaps are 4, 8 or 12px (`ki-space-xs`, `md`, `xl`). Controls pad 12 to 16px inline; containers pad 16 to 24px.
- No pointer target is under `ki-size-target-min` (24px); on coarse pointers, `--ki-density-target-min` raises it to the touch size. Built on the tokens, compact density works by itself.
- Text you type is 13px with a fine pointer and 16px on touch, as in `ki-input`.

### 4. Surfaces and depth

- The page is `ki-surface-base`. A component that sits on the page is flat: the card surface (`--ki-card-bg`: s0 in light, s1 in dark) with a 1px `ki-outline-low-em` hairline and no shadow. A field takes `--ki-input-rest-bg`. A control that can be empty is edged with `ki-outline-control`.
- Floating layers use shadows from the elevation scale: `ki-elevation-e2` for small floating controls (FAB, FAB menu actions), `e3` for menus, popovers, tooltips, search panels and floating bars, `e4` for dialogs and toasts. An explicitly elevated `ki-card` has a resting shadow from `ki-card-elevated-shadow`. A floating layer may keep the hairline `ki-menu` keeps, so it holds its edge on a white page.
- Never a shadow that is not a token. Never a surface the same colour as the page with only a border to show it (a player in s1 on an s1 page): use the card surface.
- Surfaces are opaque, with no blur and no bevel.

### 5. Colour roles

onmars has one ink and one rust accent. A screen reads as onmars when each appears only in its roles.

| Role | Where | Tokens |
| --- | --- | --- |
| Ink | The primary action, and a control that is on: a checked checkbox or radio, a switch, a selected toggle, a selected filter chip, the selected segment, the current page button, the filled stars of a rating by default | `ki-surface-primary-med-em`, the `ki-button` `primary` and `selected` tokens |
| Rust tint | The chosen row or item and the current place: a list row, an option, a menu item, a table row, a sidebar or mobile nav destination | `ki-surface-primary-low-em` with `ki-text-primary-on-primary-light` |
| Rust text | Links, ghost actions and opt-in emphasis variants named `primary` (`ki-link variant="primary"`, a rating's `tone="primary"`), never a default | `ki-text-primary-high-em`, `--ki-link-fg` |
| Rust ring | Focus | `ki-focus-ring-color` |
| Tones | State only (info, success, warning, danger), on their tint, always with words | `ki-surface-<tone>-tint`, `ki-text-<tone>-*` |

- A tone is never decoration: warning amber does not colour stars, and danger never marks a choice.
- Controls at the same level inside one component share one colour. Arrows and page numbers are both neutral; tool actions in a toolbar are `quaternary`, not `ghost`, because ghost is rust and reads as a link.
- Supporting text is `ki-text-med-em`; never set readable text in a `base-em` ink.

### 6. Type

- Instrument Sans for all UI text, one step heavier than usual: 500 for body, 600 for labels and controls, 700 for emphasis. UI text is `body-1` (13px); reading text is `body-2` (15px).
- Control labels follow the size scale above (13px/600 at `sm` and `md`).
- Newsreader 500 is for page, dialog and display titles only, never inside a control.
- Copy is sentence case, verb first.

### 7. States

Everything you can click has rest, hover, pressed, focus-visible and disabled, plus selected or on if it toggles. Use the tokens of the source component you derived from.

- Hover: a layer (`ki-surface-hover-overlay`) or the source component's hover token, one step darker. Never only a shadow change.
- Pressed: the hover layer plus `transform: scale(0.98)` on `:active` and `[data-ki-pressed]`, as `ki-button` does.
- Focus: a solid 2px `ki-focus-ring-color` ring at a 2px offset plus the `ki-focus-primary` glow. Restyle it, never remove it.
- Disabled: `ki-surface-disabled-*` and `ki-text-base-em`.
- Motion: background, colour, shadow and scale move with `ki-motion-duration-fast` and `ki-motion-easing-standard`, inside `@media (prefers-reduced-motion: no-preference)`.

### 8. No unstyled native parts

A browser control left raw inside a shadow root breaks the look: the ▶ marker of `details`/`summary`, a bare `select`, an `input type="range"`, a native checkbox. Give it the tokens of the Kimen component it stands for: a summary reads as a `ki-button` `sm` `secondary` with a chevron, a select as `ki-select` `sm`, a range as `ki-slider`.

### 9. Tokens

- Component tokens alias semantic tokens or the source component's tokens (`{ki.button.md.radius}`), never raw values.
- onmars values follow this section. Material 3 values live in the component's Material 3 token file, and a change for onmars never moves Material 3.
- Name new tokens by part, state and property: `--ki-<component>-<part>-<state>-<property>`.
- A new variant or prop added to meet these rules is public API: document it, test it and ship it in a minor version.

### 10. Navigation without JavaScript

Author destinations as native `<a href>` elements in the initial HTML so browsers, search engines, and agents can follow them before Kimen registers.

| Component | Native anchor pattern |
| --- | --- |
| `ki-button` | Use `<a href="…" data-ki-button>…</a>` in place of the component. Load `@kimen/tokens/css/anchor-button` alongside the button tokens. |
| `ki-audio` | Put the transcript link in the `transcript` slot. |
| `ki-card` | Put the link in the `header` slot. It can contain the card heading. |
| `ki-pagination` | Use default-slot anchors for page numbers and the `previous` and `next` slots for directional links. |
| `ki-link`, `ki-breadcrumb-item`, `ki-sidebar-item`, `ki-mobile-nav-item`, `ki-list-item`, `ki-tree-item`, `ki-source`, `ki-step`, `ki-fab`, `ki-fab-menu-item` | Use a direct default-slot anchor. For `ki-list-item`, use this pattern in a non-selection list. |

The 14 components above also provide URL attributes that create links after registration, including `transcript-href` on `ki-audio` and `href-template` on `ki-pagination`. In `ki-top-nav`, use native anchors in the default and `brand` slots.

### 11. Checklist

Before a component, or a visual change to one, is ready for review:

- [ ] Each part names its source component, and the spec says "Derived from" for every visual decision.
- [ ] Heights and corners come from the control scale; containers from 8 to 18px; round only where section 2 allows.
- [ ] On the page: the card surface and hairline, or the documented elevated/filled card treatment. Floating: one elevation token.
- [ ] Colours by role; tones only for state; controls of the same level share one colour.
- [ ] Hover, pressed, focus-visible and disabled, plus selected or on; transitions behind the reduced-motion gate.
- [ ] No native part left unstyled.
- [ ] Navigation works without JavaScript.
- [ ] Every value is a token alias; Material 3 is unchanged.
- [ ] Contrast: text 4.5:1, boundaries and marks 3:1, in light, dark and more contrast.
- [ ] onmars visual tests in light and dark, and a gallery that shows the real states.

### Exceptions

A component may break a rule only with a reason written in its spec and the founder's approval. Without both, the rule wins.

### Worked examples

The review of 29 November 2026 applied these rules to 15 families: FAB, FabMenu, Search, Toolbar, MobileNav, Chip, Suggestions, Carousel, SegmentedControl, Rating, Slider, Audio, EmptyState, Sources and Pagination. Their specs and token files are the first to carry a "Derived from" record.

## Contrast floors

| Pair | Minimum |
| --- | --- |
| Text | 4.5:1 |
| Non-text control boundaries and marks | 3:1 |
| More contrast: neutral text | 7:1 |
| More contrast: control boundaries | 4.5:1 |
| More contrast: separators | 3:1 |

- The component contrast sweep uses `ki-surface-s0` by default. Button,
  icon button and FAB resting palettes cover `ki-surface-s0` through
  `ki-surface-s2`. A pressed outline uses the resting edge and is covered
  by the same boundary check. Hover paint, pressed labels and focus rings
  cover through `ki-surface-s4`. The sweep composites translucent fills and
  state layers in paint order.
- Checkbox and radio indicators are measured at 3:1.
- Disabled controls are exempt and stay faint on purpose.

## Material 3

Material 3 is the reference second theme. It proves that reassigning the
theme and semantic layers alone restyles every component.

- Opt in with `@kimen/tokens/css/material3` alongside the default sheet, and
  `data-ki-theme="material3"`.
- It keeps the M3 baseline scheme, tonal fills, Roboto, the M3 shape and type
  scales and M3 elevation.
- Where an M3 baseline ink misses 4.5:1 for text, Kimen darkens it within its
  hue and says so in the token's description.

## Not in this file

- **Copy and voice.** Sentence case, verb-first labels and errors that say
  how to fix the answer. See the component guides.
- **Iconography.** Lucide glyphs through `ki-icon` and per-icon imports. See
  `packages/elements/src/components/ki-icon/docs/site.mdx`.
