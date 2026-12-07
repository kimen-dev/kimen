# ki-data-table

> An interactive record grid with search, filtering, sorting, page navigation and selection.

## When to use

Let people find and act on records with shared fields, such as deployments or invoices.
Supply a caption, named columns and rows with stable IDs. Allow selection with selectable, or enable row activation with activatable.

## When not to use

Show authored markup, key-value details or page layout. Use ki-table for a native table without grid controls.

## Examples

## A grid with row actions

```html
<ki-data-table
  caption="Deployments"
  search-label="Search deployments"
  selectable
  row-actions='["Inspect","Re-run"]'
  bulk-actions='["Re-run"]'
  columns='[{"key":"service","label":"Service","sortable":true},{"key":"status","label":"Status","type":"status"}]'
  rows='[{"id":"billing","service":"Billing API","status":"Passed"}]'
  tones='{"Passed":"success"}'
></ki-data-table>
```

Listen for `ki-row-action` to receive the action name and the record key.
Use `ki-selection-change` to track selected keys across visible pages.

## React to server queries

```js
const table = document.querySelector('ki-data-table');
table.server = true;
table.total = 250;
let latestRequest = 0;
table.addEventListener('ki-query-change', async ({ detail }) => {
  const request = ++latestRequest;
  table.loading = true;
  try {
    const page = await loadDeploymentPage(detail);
    if (request === latestRequest) {
      table.total = page.total;
      table.rows = [...page.rows];
    }
  } catch (error) {
    if (request === latestRequest) showDeploymentError(error);
  } finally {
    if (request === latestRequest) table.loading = false;
  }
});
```

Assign the response total and a fresh rows array together, even for an
empty page. The range, row indexes and sort indicator stay with the
displayed page until its replacement arrives. If a positive total makes
the requested page unavailable, the table requests the last available page.

## Bind guarded actions

Use JSON text for `columns` and `rows`. Column types and formats are closed
and records contain only scalar values or numeric trend arrays. Guarded
specs accept up to 20 columns, 500 inline rows, 100 records per page and
8 actions in each row menu.

```json
{
  "version": 1,
  "actions": ["inspect", "record-selection"],
  "root": {
    "component": "ki-data-table",
    "props": {
      "caption": "Deployments",
      "columns": "[{\"key\":\"service\",\"label\":\"Service\"}]",
      "rows": "[{\"id\":\"billing\",\"service\":\"Billing API\"}]",
      "selectable": true,
      "activatable": true
    },
    "action": {
      "ki-row-activate": "inspect",
      "ki-selection-change": "record-selection"
    }
  }
}
```


Actions receive `key` for row activation, `keys` for selection changes,
and the menu or bulk action's `action` label alongside the corresponding
key or keys. Each string is limited to 128 UTF-16 code units and the keys
array to 100 entries. Use short stable IDs and keep selection batches
within those limits when binding guarded actions.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-data-table`: the default, only the tokens ki-data-table needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `actions-label` (string, default 'Actions'): Name of the trailing action column.
- `activatable` (boolean, default false): Makes the row header an activation button and enables Enter on data cells.
- `bulk-actions` (string, default []): Action names offered when rows are selected. Pass an array of strings or its JSON text.
- `bulk-actions-label` (string, default 'Bulk actions'): Accessible label of the bulk actions region.
- `caption` (string, required, default ''): Accessible grid name and visible caption.
- `clear-filters-label` (string, default 'Clear filters'): Clears the active search and filter.
- `clear-selection-label` (string, default 'Clear selection'): Clears every selected record.
- `columns` (string, required, default []): Ordered columns as [{key,label,sortable?,numeric?,meta?,type?,unit?,format?}]. Guarded specs allow up to 20 columns. Type is text, number, date, status, person or trend. Format accepts style (decimal, percent, currency, unit), notation (standard, compact), currency, unit, fraction digits, dateStyle/timeStyle (full, long, medium, short) and timeZone.
- `compact-page-label` (string, default 'Page {page} of {pages}'): Compact pagination template containing {page} and {pages}.
- `density` ("compact" | "default", default 'default'): Uses the compact row height when set to compact.
- `empty-description-label` (string, default 'Check the spelling or remove a filter.'): Supporting guidance when search or filters return no rows.
- `empty-label` (string, default 'No matching rows'): Empty view heading and status when the query returns no rows.
- `filter` (string): One filter group, {key,label,options}, where options is an array of strings.
- `grid-label` (string, default 'Data table'): Grid name when no visible caption is supplied.
- `loading` (boolean, default false): Keeps the grid busy and shows decorative placeholder rows.
- `loading-label` (string, default 'Loading records'): Polite status while records are loading.
- `next-page-label` (string, default 'Next page'): Name of the next-page button.
- `page-label` (string, default 'Page {page}'): Page button template containing {page}.
- `page-size` (number, default 5, minimum 1, maximum 100): Number of records on each page, clamped to 1–100.
- `pagination-label` (string, default 'Table pages'): Name of the pagination navigation landmark.
- `previous-page-label` (string, default 'Previous page'): Name of the previous-page button.
- `result-count-label` (string, default 'Showing {from}–{to} of {total}'): Polite result range with {from}, {to} and {total} replaced by localized counts.
- `row-actions` (string, default []): Action names in the menu on each row. Pass an array of strings or its JSON text. Guarded specs allow up to 8 per row.
- `row-actions-label` (string, default 'Actions for {row}'): Row menu trigger name with {row} replaced by the row name.
- `row-selection-label` (string, default 'Select {row}'): Checkbox name with {row} replaced by the row name.
- `rows` (string, required, default []): Records with a unique, stable string id. Cell values are text, a number, a boolean, null or a numeric trend array. Guarded specs allow up to 500 inline rows.
- `search-label` (string, default 'Search records'): Accessible search field name.
- `search-placeholder-label` (string, default 'Search'): Placeholder displayed in the empty search field.
- `select-all-label` (string, default 'Select all rows on this page'): Name of the current-page selection checkbox.
- `selectable` (boolean, default false): Adds a checkbox column. The header checkbox manages the current page.
- `selection-count-label` (string, default '{count} selected'): Polite count with {count} replaced by the number of selected records.
- `server` (boolean, default false): Report queries instead of filtering, sorting and paginating the supplied rows.
- `sticky-header` (boolean, default false): Keeps column headers visible inside a vertically constrained frame.
- `tones` (string): Maps status text to neutral, info, success, warning or danger badge tones.
- `total` (number | undefined, minimum 0): Total matching records in server mode, across all pages.
- `trend-label` (string, default 'Trend: {values}'): Text alternative for a trend with {values} replaced by the localized values.

## Slots

- `toolbar`: Application actions alongside the search and filters.

## Parts

- `bulk`: The region containing the selected count and bulk actions.
- `footer`: The range announcement and pagination controls.
- `frame`: The scrolling table frame. Set a maximum block size here for sticky headers.
- `toolbar`: Search, filter chips and application actions.

## Events

- `ki-bulk-action` (CustomEvent<KiDataTableBulkAction>): A bulk action name and the selected record keys.
- `ki-query-change` (CustomEvent<KiDataTableQuery>): Server-mode request carrying the complete current search, filters, sort and page.
- `ki-row-action` (CustomEvent<KiDataTableRowAction>): A row menu action name and the record key.
- `ki-row-activate` (CustomEvent<KiDataTableRowActivation>): The key of the activated record. Enable with activatable.
- `ki-selection-change` (CustomEvent<KiTableSelectionDetail>): Selected record keys after a user changes the selection.

## Methods

None.

## CSS custom properties

- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-data-table-bulk-bg`: Bulk actions surface. Default: `var(--ki-table-row-selected-bg)`.
- `--ki-data-table-bulk-fg`: Bulk actions ink. Default: `var(--ki-table-row-selected-fg)`.
- `--ki-data-table-bulk-radius`: Bulk actions corner. Default: `var(--ki-radius-component-md)`.
- `--ki-data-table-control-gap`: Gap between grid controls. Default: `var(--ki-layout-spacing-md)`.
- `--ki-data-table-frame-max-block-size`: Scroll frame height with sticky headers. Default: `var(--ki-spacing-floating-surface-max-block)`.
- `--ki-data-table-pagination-inline-size`: Preferred pagination width. Default: `var(--ki-layout-grid-min)`.
- `--ki-data-table-section-gap`: Spacing between grid sections. Default: `var(--ki-table-cell-padding-inline)`.
- `--ki-data-table-trend-block-size`: Height of a trend cell's line. Default: `var(--ki-layout-spacing-6xl)`.
- `--ki-data-table-trend-inline-size`: Width of a trend cell's line. Default: `var(--ki-layout-spacing-19xl)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-surface-transparent`: Transparent surface backing for a background image that carries its own opacity. Default: `var(--ki-color-transparent-black)`.
- `--ki-table-backdrop-filter`: Complete filter applied behind the frame. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-table-bg`: Table frame and caption surface. Default: `var(--ki-surface-s0)`.
- `--ki-table-bg-image`: Optional image layered over the table frame. Default: `var(--ki-surface-image-none)`.
- `--ki-table-border`: Frame and row dividers. Default: `var(--ki-outline-low-em)`.
- `--ki-table-border-width`: Frame and row divider stroke. Default: `var(--ki-layout-rule-width)`.
- `--ki-table-caption-font-family`: Typeface of the native table caption. Default: `var(--ki-typography-family-heading)`.
- `--ki-table-cell-padding-inline`: Horizontal space inside cells. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-table-fg`: Primary record and caption ink. Default: `var(--ki-text-high-em)`.
- `--ki-table-focus-radius`: Corner radius of the sort button focus ring. Default: `var(--ki-corner-inline)`.
- `--ki-table-focus-ring-color`: Keyboard focus outline ink. Default: `var(--ki-focus-ring-color)`.
- `--ki-table-focus-ring-offset`: Space between a focus outline and its control. Default: `var(--ki-focus-ring-offset)`.
- `--ki-table-focus-ring-width`: Keyboard focus outline stroke. Default: `var(--ki-focus-ring-width)`.
- `--ki-table-header-bg`: Column header surface, including when sticky. Default: `var(--ki-surface-s1)`.
- `--ki-table-header-bg-image`: Optional image layered over the column header. Default: `var(--ki-surface-image-none)`.
- `--ki-table-header-fg`: Column header ink. Default: `var(--ki-text-supporting)`.
- `--ki-table-header-height`: Column header row height. Default: `var(--ki-layout-spacing-12xl)`.
- `--ki-table-meta-bg`: Surface behind secondary and numeric values at rest. Default: `var(--ki-surface-s0)`.
- `--ki-table-meta-fg`: Secondary and numeric value ink. Default: `var(--ki-text-supporting)`.
- `--ki-table-radius`: Outer frame corner radius. Default: `var(--ki-radius-component-lg)`.
- `--ki-table-row-height`: Default data row height. Default: `var(--ki-layout-spacing-14xl)`.
- `--ki-table-row-height-compact`: Compact data row height. Default: `var(--ki-layout-spacing-12xl)`.
- `--ki-table-row-hover-bg`: Surface under a record on hover. Default: `var(--ki-surface-s1)`.
- `--ki-table-row-hover-fg`: Record ink on hover. Default: `var(--ki-text-high-em)`.
- `--ki-table-row-selected-bg`: Surface under a selected record. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-table-row-selected-fg`: Record ink when selected. Default: `var(--ki-text-high-em)`.
- `--ki-table-skeleton`: Decorative loading bar fill. Default: `var(--ki-surface-s3)`.
- `--ki-table-skeleton-height`: Loading bar height. Default: `var(--ki-layout-spacing-lg)`.
- `--ki-table-skeleton-radius`: Loading bar corner radius. Default: `var(--ki-radius-round)`.
- `--ki-table-sort-gap`: Space between a column label and sort indicator. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-table-sort-glyph-size`: Decorative sort indicator edge. Default: `var(--ki-layout-spacing-2xl)`.
- `--ki-table-sort-radius`: Corner radius of the sort control. Default: onmars `var(--ki-button-xs-radius)`, material3 `initial`.
- `--ki-table-touch-target-min`: Minimum width and height of controls with a coarse pointer. Default: `var(--ki-layout-spacing-13xl)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
