# ki-search

> A query field with a responsive view for suggestions, recent searches and results.

## When to use

accept free-text searches and let the user run a typed or suggested
query. Listen for ki-input to update suggestions, and ki-search to render results.

## When not to use

selecting one value from a fixed set belongs in ki-select.
Use ki-input when a plain search field is enough.

## Examples

# Search examples

```html
<ki-search label="Search Kimen" placeholder="Search Kimen" name="q">
  <ki-search-suggestion value="ki-dialog" description="Component">
    Dialog
  </ki-search-suggestion>
  <ki-search-suggestion recent>button tokens</ki-search-suggestion>
  <section slot="results" aria-label="Results"></section>
</ki-search>
```

```js
const search = document.querySelector('ki-search');

search.addEventListener('ki-input', ({ detail }) => {
  // Load suggestions for detail.value and update the direct children.
});

search.addEventListener('ki-search', ({ detail }) => {
  search.querySelector('[slot="results"]').textContent = `Query: ${detail.value}`;
});
```

Use `ki-clear` to clear host-rendered content and `ki-remove-recent` to
update saved history. Set `loading` during a request. The results slot stays
visible while suggestions load. To offer voice search, supply a button
with an accessible name in the trailing slot and handle its activation.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-search`: the default, only the tokens ki-search needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `back-label` (string, default 'Back'): Accessible name of the full-screen Back button.
- `clear-label` (string, default 'Clear search'): Accessible name of the query clear button.
- `highlight` (boolean, default true): Emphasize literal, case-insensitive matches in suggestion titles.
- `label` (string, default 'Search'): Accessible name of the search landmark, input and full-screen dialog.
- `loading` (boolean, default false): Show a loading indicator while the host fetches suggestions.
- `loading-label` (string, default 'Loading suggestions'): Accessible name of the loading indicator.
- `mode` ("auto" | "docked" | "fullscreen", default 'auto'): View presentation. Auto uses a full-screen dialog below 600 CSS pixels.
- `name` (string | undefined): Name under which the current query is included in form data.
- `open` (boolean, default false): Whether the search view is open. The field opens it on focus, click or input.
- `placeholder` (string, default ''): Optional hint displayed inside the empty search field.
- `recent-label` (string, default 'Recent searches'): Visible and accessible name of the recent-search group.
- `remove-recent-label` (string, default 'Remove {value}'): Accessible name template for recent-query removal. Use {value} for the query title.
- `suggestion-count-plural` (string, default '{count} suggestions'): Polite announcement for zero or multiple suggestions. Use {count} for the number.
- `suggestion-count-singular` (string, default '1 suggestion'): Polite announcement when the list contains one suggestion.
- `suggestions-label` (string, default 'Suggestions'): Accessible name of the suggestion listbox.
- `value` (string, default ''): Current query. Edits and selected suggestions update this property.

## Slots

- (default): Direct ki-search-suggestion children supply suggestion and recent-query data.
- `leading`: A control or decorative icon at the start of the collapsed or docked bar.
- `results`: Host-rendered results beneath suggestions and recent searches.
- `trailing`: A control or avatar at the end of the collapsed or docked bar. Supply a labelled button here to surface voice search.

## Parts

- `bar`: Collapsed and docked search bar.
- `dialog-bar`: Search bar inside the full-screen view.
- `input`: Native query input in each presentation.
- `option`: A selectable suggestion in the listbox.
- `recent`: Labelled group of recent searches.
- `results`: Container around host-rendered results.
- `view`: Docked popover or full-screen dialog surface.

## Events

- `ki-clear` (CustomEvent<void>): The user cleared the query with the clear control or with Escape.
- `ki-input` (CustomEvent<KiSearchValueDetail>): The current query after 200 ms of inactivity following an edit.
- `ki-remove-recent` (CustomEvent<KiSearchValueDetail>): The removed recent query. Hosts can use this to persist the updated history.
- `ki-search` (CustomEvent<KiSearchValueDetail>): The query to run, emitted on Enter or activation of a suggestion or recent search.

## Methods

None.

## CSS custom properties

- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-glyph-size-md`: Medium glyph for body content (20px at the default root size). Default: `var(--ki-space-5xl)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-sm`: The sm spacing step for a stack or grid gap. Default: `var(--ki-space-sm)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-motion-action-press-scale`: Pressed action scale for controls using the shared motion treatment. Default: onmars `var(--ki-press-scale-action)`, material3 `var(--ki-press-scale-none)`.
- `--ki-motion-row-press-scale`: Pressed row scale for controls using the shared motion treatment. Default: onmars `var(--ki-press-scale-row)`, material3 `var(--ki-press-scale-none)`.
- `--ki-search-bar-backdrop-filter`: Complete backdrop filter for the bar. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-search-bar-bg`: Fill of the collapsed and docked bar. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s2)`.
- `--ki-search-bar-bg-image`: Optional image painted over the bar fill. Default: `var(--ki-surface-image-none)`.
- `--ki-search-bar-border`: Resting edge of the search bar. Default: onmars `var(--ki-outline-control)`, material3 `var(--ki-surface-transparent)`.
- `--ki-search-bar-border-width`: Edge width of the search bar. Default: onmars `var(--ki-control-border-width)`, material3 `var(--ki-space-zero)`.
- `--ki-search-bar-fg`: Query ink over the search bar. Default: `var(--ki-text-high-em)`.
- `--ki-search-bar-focus-bg`: Focused search bar fill. Default: onmars `var(--ki-surface-s0)`, material3 `initial`.
- `--ki-search-bar-focus-ring-inset`: Distance the focus ring of the search bar moves inside its edge. Default: onmars `var(--ki-space-zero)`, material3 `var(--ki-focus-ring-width)`.
- `--ki-search-bar-focus-ring-offset`: Gap from the edge of the search bar to its focus ring. Default: onmars `var(--ki-focus-ring-offset)`, material3 `var(--ki-space-zero)`.
- `--ki-search-bar-focus-shadow`: Halo around the focused search bar. Default: onmars `var(--ki-focus-primary)`, material3 `var(--ki-elevation-none)`.
- `--ki-search-bar-height`: Minimum height of the search bar. Default: onmars `var(--ki-space-12xl)`, material3 `var(--ki-layout-spacing-16xl)`.
- `--ki-search-bar-hover-bg`: Hovered search bar fill. Default: onmars `var(--ki-surface-s3)`, material3 `initial`.
- `--ki-search-bar-hover-border`: Hovered edge of the search bar. Default: onmars `var(--ki-outline-control-hover)`, material3 `var(--ki-surface-transparent)`.
- `--ki-search-bar-padding-inline-end`: Search bar end inset. Default: onmars `var(--ki-space-lg)`, material3 `var(--ki-layout-spacing-md)`.
- `--ki-search-bar-padding-inline-start`: Search bar start inset. Default: onmars `var(--ki-space-lg)`, material3 `var(--ki-layout-spacing-xs)`.
- `--ki-search-bar-placeholder`: Placeholder ink exposed by the Search API. Default: `var(--ki-text-supporting)`.
- `--ki-search-bar-placeholder-fg`: Default contrast pair for placeholder text over the search bar. Default: `var(--ki-text-supporting)`.
- `--ki-search-bar-radius`: Corner of the collapsed and docked bar. Default: onmars `var(--ki-radius-component-md)`, material3 `var(--ki-corner-search-bar)`.
- `--ki-search-control-radius`: Corner of a search bar action. Default: onmars `var(--ki-radius-component-sm)`, material3 `initial`.
- `--ki-search-control-size`: Base size of a search bar action. Default: onmars `var(--ki-space-10xl)`, material3 `var(--ki-layout-spacing-13xl)`.
- `--ki-search-density-scale`: Density offset multiplier for the bar and docked rows. Default: onmars `var(--ki-scale-unit)`, material3 `var(--ki-scale-zero)`.
- `--ki-search-group-heading-family`: Font family for the recent-query group heading. Default: `var(--ki-typography-family-heading)`.
- `--ki-search-input-line-height`: Line height of the search bar query. Default: onmars `var(--ki-typography-line-height-body-1)`, material3 `initial`.
- `--ki-search-input-padding-inline`: Inline inset of the search bar query. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-space-zero)`.
- `--ki-search-input-size`: Query font size in the search bar. Default: onmars `var(--ki-typography-size-body-1)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-search-input-touch-size`: Minimum input font size on coarse pointers to avoid focus zoom. Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-layout-spacing-3xl)`.
- `--ki-search-input-weight`: Weight of the search bar query. Default: onmars `var(--ki-typography-weight-body-normal)`, material3 `initial`.
- `--ki-search-modal-bar-height`: Minimum height of the fullscreen bar. Default: `var(--ki-layout-spacing-16xl)`.
- `--ki-search-modal-bg`: Fill of the fullscreen dialog. Default: `var(--ki-surface-s1)`.
- `--ki-search-modal-option-active-bg`: Fill of a hovered or active fullscreen option. Default: `var(--ki-surface-s2)`.
- `--ki-search-modal-row-height`: Minimum height of a fullscreen row. Default: onmars `var(--ki-menu-layout-touch-row-min)`, material3 `var(--ki-layout-spacing-13xl)`.
- `--ki-search-option-active-bg`: Fill of a hovered or active docked option. Default: onmars `var(--ki-surface-s3)`, material3 `var(--ki-surface-s2)`.
- `--ki-search-option-active-fg`: Ink of the focused or hovered suggestion. Default: `var(--ki-text-high-em)`.
- `--ki-search-option-active-supporting-fg`: Description ink on the focused or hovered suggestion. Default: `var(--ki-text-supporting)`.
- `--ki-search-option-gap`: Gap between a docked row label and its icon. Default: onmars `var(--ki-menu-layout-inline-space)`, material3 `var(--ki-layout-spacing-xl)`.
- `--ki-search-option-height`: Minimum height of a docked row. Default: onmars `var(--ki-menu-layout-row-min)`, material3 `initial`.
- `--ki-search-option-line-height`: Line height of docked row text. Default: onmars `var(--ki-typography-line-height-body-1)`, material3 `initial`.
- `--ki-search-option-padding-block`: Block inset of a docked row. Default: onmars `var(--ki-menu-layout-row-block-padding)`, material3 `var(--ki-layout-spacing-sm)`.
- `--ki-search-option-padding-inline`: Inline inset of a docked row. Default: onmars `var(--ki-menu-layout-inline-space)`, material3 `var(--ki-layout-spacing-3xl)`.
- `--ki-search-option-radius`: Corner of a docked option. Default: onmars `var(--ki-menu-layout-row-radius)`, material3 `var(--ki-space-zero)`.
- `--ki-search-option-size`: Title text size of a docked row. Default: onmars `var(--ki-typography-size-body-1)`, material3 `initial`.
- `--ki-search-option-touch-height`: Docked row and removal target on coarse pointers. Default: onmars `var(--ki-menu-layout-touch-row-min)`, material3 `initial`.
- `--ki-search-view-backdrop-filter`: Complete backdrop filter for the search view. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-search-view-bg`: Fill of the docked view. Default: onmars `var(--ki-surface-raised)`, material3 `var(--ki-surface-s1)`.
- `--ki-search-view-bg-image`: Optional image painted over the view fill. Default: `var(--ki-surface-image-none)`.
- `--ki-search-view-border`: Edge of the docked view. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-surface-transparent)`.
- `--ki-search-view-border-width`: Edge width of the docked view. Default: onmars `var(--ki-menu-layout-edge-width)`, material3 `var(--ki-space-zero)`.
- `--ki-search-view-control-icon-size`: Glyph size of a fullscreen view action. Default: onmars `var(--ki-space-7xl)`, material3 `var(--ki-glyph-size-md)`.
- `--ki-search-view-control-radius`: Corner of a fullscreen view action. Default: onmars `var(--ki-radius-component-lg)`, material3 `var(--ki-corner-search-bar)`.
- `--ki-search-view-control-size`: Base size of a fullscreen view action. Default: onmars `var(--ki-space-14xl)`, material3 `var(--ki-layout-spacing-13xl)`.
- `--ki-search-view-divider`: Divider separating the active field and full-screen results. Default: `var(--ki-outline-low-em)`.
- `--ki-search-view-fg`: Ink over the search view. Default: `var(--ki-text-high-em)`.
- `--ki-search-view-gap`: Gap from the bar to the docked view. Default: onmars `var(--ki-layout-spacing-xs)`, material3 `var(--ki-space-zero)`.
- `--ki-search-view-padding-inline`: Inline inset of the docked view. Default: onmars `var(--ki-menu-layout-surface-padding)`, material3 `var(--ki-space-zero)`.
- `--ki-search-view-radius`: Corner of the docked view. Default: onmars `var(--ki-menu-layout-surface-radius)`, material3 `var(--ki-corner-search-view)`.
- `--ki-search-view-shadow`: Resting elevation of the docked view. Default: `var(--ki-elevation-e3)`.
- `--ki-search-view-supporting-fg`: Ink for descriptions and the recent-search group label. Default: `var(--ki-text-supporting)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-body-2`: semantic dimension for typography size body 2. Default: `var(--ki-font-size-body-2)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-bold`: semantic font weight for typography weight body bold. Default: `var(--ki-font-weight-body-bold)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
