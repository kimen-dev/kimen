# ki-filter-bar

> Search and filter toolbar with removable applied choices and a result count.

## When to use

Narrow a list, table or board by several fields and show the applied choices.

## When not to use

Use a chip group for one quick filter, or a full query builder for expressions.

## Examples

# Filter runs by status and time

```html
<ki-filter-bar id="filters" label="Filter runs" search-label="Search runs"></ki-filter-bar>
<script type="module">
  const bar = document.querySelector('#filters');
  bar.filters = [
    {
      key: 'status',
      label: 'Status',
      multiple: true,
      options: [
        { value: 'passed', label: 'Passed' },
        { value: 'failed', label: 'Failed' },
      ],
    },
  ];
  bar.timeRanges = [
    { value: 'all', label: 'Any time' },
    { value: 'week', label: 'Last 7 days' },
  ];
  bar.value = { status: ['failed'] };
  bar.addEventListener('ki-filter-change', ({ detail }) => {
    bar.results = updateRuns(detail.value);
  });
</script>
```

`updateRuns` is the application's data filter and returns the number of matches. Clearing restores an empty search and the first time range.

In HTML and guarded specs, provide the same data in the `filters`, `time-ranges` and `value` attributes as JSON strings.

Five or fewer time ranges use a segmented track. Use the same options format for longer lists, which render as a select.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-filter-bar`: the default, only the tokens ki-filter-bar needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `applied-label` (string, default 'Applied filters'): Accessible name of the applied filter collection.
- `clear-label` (string, default 'Clear all'): Label of the clear action.
- `filters` (string | undefined): JSON array of menu definitions: key, label, options (value and label), and optional multiple.
- `label` (string, default 'Filters'): Accessible name of the search landmark.
- `quick` (boolean | undefined): Presents filter choices as `ki-chip` toggles.
- `remove-label` (string, default 'Remove {label}'): Remove action name. Use {label} for the choice's label.
- `results` (number | undefined, minimum 0): Current result count from the data view. Omit to keep the count empty.
- `results-label` (string, default '{count} results'): Status template. Use {count} for the current number of results.
- `search-label` (string, default 'Search'): Label and placeholder for the search field.
- `time-range-label` (string, default 'Time range'): Accessible name of the time-range control.
- `time-ranges` (string | undefined): JSON array of time-range choices with value and label.
- `value` (string | undefined): Initial or programmatic filter state as a JSON object.

## JavaScript properties

- `filters` (readonly KiFilterDefinition[]): Menu definitions supplied as a JavaScript property.
- `timeRanges` (readonly KiFilterOption[]): Time choices. Up to five use a segmented track. The first is the unfiltered range.
- `value` (KiFilterValue | undefined): Applied search, timeRange and menu values. Reads resolve against the latest choices.

## Slots

- `actions`: Optional toolbar action at the inline end of the controls.

## Parts

- `applied`: The applied choices, clear action and result count.
- `bar`: The search landmark and card surface.
- `controls`: The row of search, menu buttons and time ranges.
- `results`: Polite result status.

## Events

- `ki-filter-change` (CustomEvent<{ value: KiFilterState }>): Reports the full applied filter state after a user edit.

## Methods

None.

## CSS custom properties

- `--ki-button-md-height`: dimension used by the button component for md height. Default: `var(--ki-space-12xl)`.
- `--ki-chip-radius`: Corners of an unselected, input or assist chip. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-control-compact-pill-radius)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-filter-bar-bg`: Filter surface. Default: `var(--ki-card-bg)`.
- `--ki-filter-bar-divider-color`: Row divider. Default: `var(--ki-card-border-color)`.
- `--ki-filter-bar-fg`: Supporting text. Default: `var(--ki-text-med-em)`.
- `--ki-filter-bar-gap`: Control spacing. Default: `var(--ki-space-xl)`.
- `--ki-filter-bar-padding-block`: Block inset. Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-space-xl)`.
- `--ki-filter-bar-padding-inline`: Inline inset. Default: `var(--ki-space-3xl)`.
- `--ki-filter-bar-radius`: Surface corner. Default: `var(--ki-card-radius)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
