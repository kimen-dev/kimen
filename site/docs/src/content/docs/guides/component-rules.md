---
title: Component rules
description: The onmars design rules for building and reviewing Kimen components.
---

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
- Nothing outside the scale: no 64, 80, 96 or 112px controls or bars. The composed segmented-control track has a 28px `xs` size, including its track padding. Stacked-icon tabs retain the 64px minimum defined by the tabs variants contract.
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
- Focusable scroll areas are the one exception. A container that clips its content, such as a scroller, a code block, a table or a terminal output, would cut the outer ring, so it draws one 2px `ki-focus-ring-color` ring inside its edge with no glow. The ring keeps 3:1 against the content under it and paints above sticky content such as a table's header.
- Disabled: `ki-surface-disabled-*` and `ki-text-base-em`. Checkbox, radio and switch labels retain high-emphasis ink so the disabled choice remains readable.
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
