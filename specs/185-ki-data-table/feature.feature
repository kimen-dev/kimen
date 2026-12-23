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
