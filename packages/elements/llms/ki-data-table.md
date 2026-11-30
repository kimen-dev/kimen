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
table.addEventListener('ki-query-change', async ({ detail }) => {
  table.loading = true;
  try {
    const page = await loadDeploymentPage(detail);
    table.rows = page.rows;
    table.total = page.total;
  } finally {
    table.loading = false;
  }
});
```

## Bind guarded actions

Use JSON text for `columns` and `rows`. Column types and formats are closed
and records contain only scalar values or numeric trend arrays.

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
- `columns` (string, required, default []): Ordered columns as [{key,label,sortable?,numeric?,meta?,type?,unit?,format?}]. Type is text, number, date, status, person or trend. Format accepts style (decimal, percent, currency, unit), notation (standard, compact), currency, unit, fraction digits, dateStyle/timeStyle (full, long, medium, short) and timeZone.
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
- `page-size` (number, default 5, minimum 1): Number of records on each page.
- `pagination-label` (string, default 'Table pages'): Name of the pagination navigation landmark.
- `previous-page-label` (string, default 'Previous page'): Name of the previous-page button.
- `result-count-label` (string, default 'Showing {from}–{to} of {total}'): Polite result range with {from}, {to} and {total} replaced by localized counts.
- `row-actions` (string, default []): Action names in the menu on each row. Pass an array of strings or its JSON text.
- `row-actions-label` (string, default 'Actions for {row}'): Row menu trigger name with {row} replaced by the row name.
- `row-selection-label` (string, default 'Select {row}'): Checkbox name with {row} replaced by the row name.
- `rows` (string, required, default []): Records with a unique, stable string id. Cell values are text, a number, a boolean, null or a numeric trend array.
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

- `--ki-data-table-bulk-bg`: Bulk actions surface. Default: `var(--ki-table-row-selected-bg)`.
- `--ki-data-table-bulk-fg`: Bulk actions ink. Default: `var(--ki-table-row-selected-fg)`.
- `--ki-data-table-bulk-radius`: Bulk actions corner. Default: `var(--ki-radius-component-md)`.
- `--ki-data-table-control-gap`: Gap between grid controls. Default: `var(--ki-layout-spacing-md)`.
- `--ki-data-table-frame-max-block-size`: Scroll frame height with sticky headers. Default: `var(--ki-spacing-floating-surface-max-block)`.
- `--ki-data-table-pagination-inline-size`: Preferred pagination width. Default: `var(--ki-layout-grid-min)`.
- `--ki-data-table-section-gap`: Spacing between grid sections. Default: `var(--ki-table-cell-padding-inline)`.
- `--ki-data-table-trend-block-size`: Height of a trend cell's line. Default: `var(--ki-layout-spacing-6xl)`.
- `--ki-data-table-trend-inline-size`: Width of a trend cell's line. Default: `var(--ki-layout-spacing-19xl)`.
- `--ki-table-fg`: Primary record and caption ink. Default: `var(--ki-text-high-em)`.
- `--ki-table-focus-ring-color`: Keyboard focus outline ink. Default: `var(--ki-focus-ring-color)`.
- `--ki-table-focus-ring-width`: Keyboard focus outline stroke. Default: `var(--ki-focus-ring-width)`.
- `--ki-table-meta-fg`: Secondary and numeric value ink. Default: `var(--ki-text-supporting)`.
- `--ki-table-row-height-compact`: Compact data row height. Default: `var(--ki-layout-spacing-12xl)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
