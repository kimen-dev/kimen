# Data table

Branch `feat/080-data-table`. Use `ki-data-table` to search, compare and act
on records with shared fields. Use `ki-table` when the application supplies
its own table markup.

## Derived from

| Part | Source |
|---|---|
| Frame, caption, headers, sorting, compact density, sticky scroll and row surfaces | `ki-table` |
| Page and record selection controls | `ki-checkbox`, with the selected-row tokens from `ki-table` |
| Search | `ki-input` sm with its visually hidden label |
| Filter choices | `ki-chip-group` filter and `ki-chip` sm |
| Bulk bar | `ki-table` selected-row surface, `ki-button` sm quaternary actions |
| Row actions | `ki-icon-button` xs quaternary, `ki-menu` and `ki-menu-item` |
| Cell content | `ki-format-number`, `ki-format-date`, `ki-badge` sm and `ki-avatar` xs |
| Loading rows | `ki-table` skeleton shape and color |
| Range and navigation | `ki-pagination` |
| Empty state and clear action | `ki-empty-state` sm and `ki-button` sm secondary |

## API decisions

- `columns`, `rows`, `filter`, `bulkActions`, `tones` and `rowActions`
  accept structured properties or JSON attribute text. A row is a flat record
  with a unique, stable string `id`. Column types are text, number, date,
  status, person and trend. Trend shows localized numeric values as a
  sparkline with a text equivalent in the grid. A column's closed number
  formats are decimal, percent, currency and unit. Currency and unit formats
  require the corresponding valid Intl option. Minimum fraction digits
  cannot exceed the maximum. Date styles use full, long, medium or
  short. Numeric columns align to the inline end. The first data column is
  the row header.
- `rowActions` lists action names for the row menu. The menu emits
  `ki-row-action` with `{ action, key }`. With `activatable`, the row
  header is a button and Enter on a data cell emits `ki-row-activate` with
  `{ key }`. Bulk actions emit the card's
  `ki-bulk-action` with `{ action, keys }`. Toolbar tools use a named
  slot so the application owns its behavior.
- Selection is opt-in. The page checkbox affects the current page and
  reflects unchecked, mixed or checked. Selected keys survive sort, filter
  and page changes. Clearing selection announces zero and moves focus to
  the grid or, for an empty result, to search. Local data replacement
  drops keys no longer present.
  In server mode the application supplies one page and `total`, and
  selection survives page replacement until cleared. `ki-selection-change`
  carries the selected keys. No selection control submits a form value.
- Search, filter and sort reset to page one. Local mode derives the visible
  page from the supplied data. Server mode emits `ki-query-change` with
  `{ q, filters, sort, page }` for user changes. The application supplies
  the initial page and sets `rows`, `total` and `loading` as it fetches.
  Replace `rows` and assign its matching `total` in the same update.
  The range, pagination, row indexes and sort reflect the committed rows.
  A positive total below the requested page causes a request for the last
  available page. The application ignores superseded responses.
  `sort` is either null or `{ key, direction }`. `filters` lists
  selected options from the single filter declared by the card.
- The grid has one tab stop. Arrow keys move one cell visually, including in
  RTL. Home and End reach row boundaries. Ctrl+Home and Ctrl+End reach grid
  boundaries. Page Up and Page Down move by the visible rows in the scroll
  frame. Enter and Space activate the focused control. F2 opens a row menu
  and Escape closes it. Shift+Space selects a record and Ctrl+A selects
  the current page. Tab leaves the grid for other controls.
- `sticky-header` is opt-in and constrains the frame to its block-size token.
  The compact density matches `ki-table`. Loading retains the supplied
  rows and adds decorative placeholders. An empty result exposes a polite
  status and offers to clear an active search or filter. All built-in copy,
  including the search placeholder and pagination strings, uses label props.
- The guarded catalog keeps JSON values in the existing scalar prop grammar.
  Its validator checks closed column types and formats, row shapes, and
  action lists before rendering. Guarded specs allow up to 20 columns,
  500 inline rows, 100 records per page and 8 row menu actions. The
  component clamps page size to 1–100 in both modes. Row activation is the
  default catalog action. Explicit bindings can report selection or named
  row and bulk actions. The catalog projects only `key`, `keys` and
  `action` for the relevant events. It withholds reports outside the
  declared field or payload bounds.
  The A2UI adapter accepts the data table through its guarded extension
  mapping. Native tables from spec 158 retain their read-only contract.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S8, S15, S16, S17, S18, S19, S20 | |
| Keyboard path | S9, S10, S11, S12 | |
| Assistive-tech outcome | S1, S3, S8, S13, S21 | |
| Form participation | | The unnamed search and selection controls contribute no form values. |
| Theming | S14 | |

S16–S20 exercise the requested catalog boundary and are flagged for
founder review.

## Behavior contract

```gherkin
Feature: Data table
  People find, compare, select and act on records in a grid.

  # S1
  Scenario: Sorting moves the sort indicator and orders numeric values
    Given the Deployments grid lists durations 418 and 63
    When the person activates the Duration header
    Then 63 precedes 418
    And Duration announces ascending order

  # S2
  Scenario: Search and filters narrow the records together
    Given the Deployments grid is searched for "api"
    When the person selects the Failed filter
    Then only failed records matching "api" are shown
    And the result count reflects the matches

  # S3
  Scenario: Paging preserves selection and scopes the mixed checkbox to this page
    Given one record is selected on each of two pages
    When the person returns to the first page
    Then its selected record remains checked
    And the page checkbox is mixed
    And two records are announced as selected

  # S4
  Scenario: The page checkbox selects the current page
    Given the first page lists Billing API and Search index
    When the person checks the page checkbox
    Then those two records are selected
    And the selection report contains their keys

  # S5
  Scenario: Bulk actions report every selected record
    Given Billing API and Search index are selected
    When the person chooses Re-run in the bulk actions region
    Then the action reports Re-run and both selected keys

  # S6
  Scenario: Clearing an unsuccessful search restores the records
    Given a search for "zzz" shows an empty state
    When the person clears the filters from the empty state
    Then the search field is empty
    And the first page of records is shown

  # S7
  Scenario: A request-driven search leaves supplied records visible
    Given the deployment service supplied Billing API as the first page
    When the person searches for "search"
    Then the service receives the search, filters, sort and page
    And Billing API keeps its committed range and sort until the service supplies results

  # S8
  Scenario: Loading draws decorative skeleton rows
    Given the application is waiting for deployment records
    When the grid appears
    Then the grid is busy
    And skeleton rows are hidden from assistive technology

  # S9
  Scenario: Arrow and boundary keys move the grid focus
    Given the keyboard user entered the named grid at its first header
    When the person navigates by arrows and boundary keys
    Then focus reaches the requested visible cell
    And the grid has one tab stop

  # S10
  Scenario: Keyboard activation sorts and retains header focus
    Given keyboard focus is on the Duration header
    When the person presses Enter
    Then duration is sorted ascending
    And keyboard focus remains on Duration

  # S11
  Scenario: Keyboard row selection reports the selected key
    Given keyboard focus is on the Billing API row header
    When the person presses Shift and Space
    Then Billing API is selected
    And the selection report contains its key

  # S12
  Scenario: A row action reports its action and record
    Given the Billing API action menu contains Inspect
    When the person chooses Inspect with the keyboard
    Then the action reports Inspect and the Billing API key
    And focus returns to the action trigger

  # S13
  Scenario: The grid exposes a name and its separate header roles
    Given the Deployments grid contains the Billing API record
    When assistive technology reads the grid
    Then it exposes the Deployments name, the Service column header and Billing API row header
    And the grid passes the accessibility scan

  # S14
  Scenario: A theme can restyle the grid frame and the header stays visible
    Given a compact scrollable grid with a sticky header and a reassigned frame color
    When the person scrolls past a record
    Then the column headers remain visible
    And the frame uses the reassigned color

  # S15
  Scenario: Cells present numbers, dates and statuses in their declared formats
    Given an English grid declares a percent number, ISO date and status
    When the record appears
    Then the number and date use English formatting
    And the status is shown with its label and configured tone

  # S16
  Scenario: A guarded specification renders a record grid and binds declared actions
    Given a spec declares a Deployments grid with valid columns and rows
    When the host renders the spec
    Then the grid receives those columns and rows
    And bound actions identify the affected records

  # S17
  Scenario: The guarded specification rejects an unknown column or format
    Given a spec declares a column with an unsupported type or number format
    When the host validates the spec
    Then it rejects the column value

  # S18
  Scenario: A guarded grid stays within its rendering limits
    Given a spec exceeds a limit for columns, rows, page size or row actions
    When the host validates the spec
    Then it rejects the oversized value

  # S19
  Scenario: An action carries only the event fields the catalog allows
    Given a component declares bounded event fields for its guarded action
    When the person activates the bound action
    Then the host receives only the declared fields from the event
    And a report exceeding its bounds is withheld

  # S20
  Scenario: Guarded reports keep their own bounded fields
    Given a bound action declares required and optional event fields
    When the component reports an interaction
    Then the host receives the approved values that are present
    And a malformed approved value suppresses the report
    And other events keep their own action data

  # S21
  Scenario: Table selection controls have accessible names
    Given a selectable Deployments table containing Billing API
    When the table renders
    Then the page checkbox is named "Select all rows on this page"
    And the Billing API checkbox is named "Select Billing API"
    And the table has no prohibited naming attributes

  # S22
  Scenario: A row with a numeric id is keyed by its text
    Given a selectable table whose rows have the numeric ids 1 and 2
    When the reader selects the first row
    Then the table reports the selected key "1"

  # S23
  Scenario: Search reads text as the reader does
    Given a Spanish table with the service "Ávila" and the ratio 2.5
    When the reader searches for "2,5"
    Then the "Ávila" row is listed

  # S24
  Scenario: Row controls sit on the row's centre line
    Given a selectable table with row actions
    When the rows appear
    Then each checkbox and action button is centred on its row text
```
