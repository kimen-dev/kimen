# ki-test-results

> Summarizes a test run with filterable suites and readable assertion details.

## When to use

explain which automated tests ran, what failed and where to investigate.

## When not to use

stream raw terminal output or show a single summary statistic.

## Examples

# ki-test-results

Review automated test totals, failures and grouped results.

```html
<ki-test-results runner="vitest"
  suites='[{"name":"Chart scales","tests":[{"name":"caps the axis","status":"failed","error":{"message":"Expected 8, received 10"}},{"name":"rounds ticks","status":"passed"}]}]'>
</ki-test-results>
```

```js
report.addEventListener('ki-rerun-failed', () => rerunFailedTests());
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-test-results`: the default, only the tokens ki-test-results needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `all-label` (string, default 'All'): Shows every test.
- `duration-label` (string, default '{ms} ms'): Duration label. The value in milliseconds replaces {ms}.
- `empty-label` (string, default 'No matching tests'): Empty suite filter result.
- `expected-label` (string, default 'Expected'): Label for the expected value of a failed assertion.
- `failed-filter-label` (string, default 'Failed'): Failed filter label.
- `failed-label` (string, default 'failed'): Failed status text.
- `filters-label` (string, default 'Filter test results'): Accessible filter group name.
- `heading` (string, default 'Test run'): Visible report title.
- `passed-filter-label` (string, default 'Passed'): Passed filter label.
- `passed-label` (string, default 'passed'): Passed status text.
- `received-label` (string, default 'Received'): Label for the received value of a failed assertion.
- `rerun-label` (string, default 'Re-run failed'): Request to rerun failed tests.
- `runner` (string | undefined): Runner name displayed after the report heading.
- `skipped-filter-label` (string, default 'Skipped'): Skipped filter label.
- `skipped-label` (string, default 'skipped'): Skipped status text.
- `suites` (string, required, default '[]'): Suites and tests. HTML accepts a JSON array.
- `summary` (string): Optional explicit totals. HTML accepts a JSON object.
- `summary-label` (string, default 'Summary'): Accessible name of the totals.

## Slots

None.

## Parts

- `bar`: Visual distribution of the counts.
- `failure`: A failed row and its details.
- `panel`: Outer test report.
- `test`: A test row.
- `totals`: Status counts.

## Events

- `ki-rerun-failed` (CustomEvent<void>): The reader requests that the application rerun the failed tests.

## Methods

None.

## CSS custom properties

- `--ki-alert-radius`: 16px corner radius of the card inside the separately styled shell. Default: `var(--ki-radius-component-lg)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-toggle-radius`: Rounded rectangle shape for an unselected text toggle button. Default: `var(--ki-radius-component-md)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-gap`: 12px gap between card regions. Material 3 uses zero. Default: onmars `var(--ki-space-xl)`, material3 `var(--ki-space-zero)`.
- `--ki-corner-field-surface`: Corner radius for an editable field and its floating choice surface. Default: `var(--ki-radius-component-md)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-rule-width`: The width of a hairline rule separating adjacent content. Default: `var(--ki-size-border-hairline)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-outline-low-em`: semantic color for outline low em. Default: onmars `light-dark(rgba(24,22,19,0.1),rgba(255,250,240,0.1))`, material3 `light-dark(#e7e0ec,#36343b)`.
- `--ki-progress-linear-radius`: dimension used by the progress component for linear radius. Default: `var(--ki-radius-round)`.
- `--ki-progress-track-color`: color used by the progress component for track color. Default: `var(--ki-surface-s3)`.
- `--ki-surface-s2`: semantic color for surface s2. Default: onmars `light-dark(var(--ki-color-gray-100),var(--ki-color-dark-800))`, material3 `light-dark(#f3edf7,#211f26)`.
- `--ki-test-results-danger-mark-color`: Danger mark color. Default: `var(--ki-surface-danger-high-em)`.
- `--ki-test-results-failure-danger-bg`: Failure danger bg. Default: `var(--ki-surface-danger-tint)`.
- `--ki-test-results-failure-danger-fg`: Failure danger fg. Default: `var(--ki-text-danger-high-em)`.
- `--ki-test-results-panel-bg`: Panel bg. Default: `var(--ki-card-bg)`.
- `--ki-test-results-panel-fg`: Panel fg. Default: `var(--ki-card-fg)`.
- `--ki-test-results-panel-radius`: Panel radius. Default: `var(--ki-card-radius)`.
- `--ki-test-results-skipped-color`: Skipped color. Default: `var(--ki-text-med-em)`.
- `--ki-test-results-success-mark-color`: Success mark color. Default: `var(--ki-surface-success-high-em)`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-text-success-high-em`: semantic color for text success high em. Default: `light-dark(var(--ki-color-success-700),var(--ki-color-success-300))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-mono`: semantic font family for typography family mono. Default: `var(--ki-font-family-mono)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
