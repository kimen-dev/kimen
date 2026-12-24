# Feature Specification: Pagination

**2026-11-30 founder decision (Y8).** Static navigation uses an authored native anchor. Component registration adds the themed layout and keyboard integration.

**Branch** `feat/380-ki-pagination` · **Issue** #380 · **Date** 2026-11-20

## User scenarios

- Move among pages in a long search result, table or list, with direct access to nearby pages and the ends.
- Use a simpler previous/next stepper in a narrow column or append another results batch in place.
- Follow real links when the server renders one page per URL.

## Gherkin scenarios

```gherkin
Feature: ki-pagination navigates paged results
  People can move among result pages or append more results in place.

  # S1
  Scenario: Numbered pagination keeps nearby pages and the ends visible
    Given 12 result pages with one sibling and one boundary at each end
    When page 5 is displayed
    Then pages 1, 4, 5, 6 and 12 appear in order with two omitted ranges

  # S2
  Scenario: Selecting a page requests a change
    Given 12 result pages with page 5 displayed
    When the person activates Page 6
    Then a page change requests page 6
    And page 5 stays current until the results update

  # S3
  Scenario: A narrow layout uses the compact stepper
    Given default pagination for page 5 of 12 at 480 pixels wide
    When the available width drops below 480 pixels
    Then only Previous page, Page 5 of 12 and Next page are shown

  # S4
  Scenario Outline: Controls at page boundaries stay visible and unavailable
    Given <variant> pagination at page <page> of 12
    When the person inspects the <control> control
    Then it is visible and unavailable

    Examples:
      | variant | page | control       |
      | pages   | 1    | Previous page |
      | pages   | 12   | Next page     |
      | compact | 1    | Previous page |
      | compact | 12   | Next page     |

  # S5
  Scenario: Server-rendered pages expose navigable links
    Given page 5 of 12 with the URL template "?page={page}"
    When the person inspects the controls for Page 6 and Next page
    Then both expose links to "?page=6"

  # S6
  Scenario: A keyboard page change returns focus to the updated results
    Given page 5 is loaded and the person has tabbed to Page 6
    When the person presses Enter
    Then page 6 is loaded
    And focus is on the updated results heading

  # S7
  Scenario: The navigation exposes its name and current page
    Given numbered pagination named "Search results pages" at page 5 of 12
    When assistive technology reads the navigation
    Then it identifies the named navigation and Page 5 as current
    And the omitted ranges are skipped

  # S8
  Scenario: Loading the final batch keeps focus and updates the polite count
    Given 20 of 40 results are shown and Load more is focused
    When the person presses Space to load the final batch
    Then the polite status reads "Showing 40 of 40 results"
    And Load more goes away and the count takes its focus

  # S9
  Scenario: A consumer can restyle the current page
    Given numbered pagination for page 5 of 12
    When the consumer overrides the current page background token
    Then the current page shows the new background

  # S10
  Scenario: A coarse pointer receives touch-sized numbered page targets
    Given numbered pagination on a coarse pointer device with default density
    When the visitor views the numbered pages
    Then each page button is at least 44 by 44 pixels

  # S11
  Scenario Outline: The guarded surface dispatches the requested page
    Given <variant> pagination for page 5 of 12 with a guarded action
    When the person requests page 6
    Then the host receives the declared action with the requested page 6

    Examples:
      | variant |
      | pages   |
      | compact |

  # S12
  Scenario: The guarded surface rejects page links with a disallowed origin
    Given a guarded surface that allows only "https://shop.example"
    When pagination is requested with "https://outside.example/items?page={page}"
    Then the surface rejects the pagination

  # S13
  Scenario: Page directions follow the reading direction
    Given compact pagination at page 5 of 12
    When the reading direction changes to right to left
    Then Previous page points right and Next page points left
    And Previous page still requests page 4

  # S14
  Scenario: Numbered pagination uses neutral arrow ink
    Given onmars pagination at page 5 of 12
    When the full numbered layout appears
    Then the direction arrows use the same resting ink as the numbered controls
    And the arrows use the same hover ink and background as the numbered controls

  # S15
  Scenario: Page direction glyphs align across pagination layouts
    Given onmars pagination with an available next page
    When the application displays the numbered or compact layout
    Then the chevron is the medium icon-button size and is centered in its control

  # S16
  Scenario: The authored link owns navigation
    Given pagination with authored previous, numbered and next links
    When the reader follows the next-page link
    Then the authored next link opens its destination without generating extra controls

  # S17
  Scenario: The authored link follows the keyboard path
    Given pagination with authored previous, numbered and next links
    When the reader navigates with the keyboard
    Then Tab reaches the authored links once each in reading order

  # S18
  Scenario: The authored link exposes its name and state
    Given pagination with authored previous, numbered and next links
    When assistive technology reads the navigation
    Then the page links keep their names and the current page is exposed

  # S19
  Scenario: The authored link matches the themed link treatment
    Given pagination with authored previous, numbered and next links
    When the link is displayed in onmars or Material 3
    Then authored page links use the same states and colors as generated page links

  # S20
  Scenario: The authored destination is available before registration
    Given pagination with authored previous, numbered and next links
    When the page loads without JavaScript
    Then the link is readable and available to follow

  # S21
  Scenario: Generated controls return when authored controls disappear
    Given a pagination showing an authored Next results link
    When the app removes the authored link
    Then the generated Previous page and Next page controls are available

  # S22
  Scenario: Arrows and page numbers use the same neutral feedback
    Given an onmars pagination on page five with twelve pages
    When the user hovers a page arrow or a nearby page number
    Then the controls use the same neutral hover fill and ink

  # S23
  Scenario: A single result is counted in the singular
    Given a load-more pagination in English and in Spanish showing the only result there is
    When the counts appear
    Then they read "Showing 1 of 1 result" and "Mostrando 1 de 1 resultado"
```

## Scenario family coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1–S5, S11, S12, S16, S20, S21, S23 | |
| Keyboard path | S6, S8, S17 | |
| Assistive-tech outcome | S4, S7, S8, S13, S18 | |
| Form participation | N/A | Pagination navigates results and carries no form value. Its controls do not submit a form. |
| Theming | S9, S10, S14, S15, S19 | |

## Requirements

- Show siblings and boundaries around a 1-based current page. Represent any gap with a decorative ellipsis, and show the missing page when a gap covers just one page.
- Render a named navigation landmark in each variant. Use native controls, visible focus, decorative direction icons, logical layout, and persistent polite announcement of a load-more count when both values are known.
- Emit page requests and load-more requests. The host owns the results and commits new values. After replacing the results, the host focuses their heading or top. Appending results keeps the initiating control focused.
- Preserve ordinary browser navigation in link mode. Mark the URL template as URL data in the catalog so the existing scheme and origin policies apply.
- Publish through discovery, documented Stencil metadata, catalog, wrappers and the additive public API declaration. Use no new runtime dependencies and stay within the regular component budgets.

## Interpretations

- **Agent's choice, pending founder confirmation.** The 480px threshold measures the pagination container. A layout wider than the controls can still wrap when many siblings or boundaries are requested.
- **Agent's choice, pending founder confirmation.** The host owns `page` and `shown`. The current numbered button remains focusable and activation is silent. A completed Load more remains focusable and becomes unavailable. Localizable labels and templates are props.
- **Agent's choice, pending founder confirmation.** Missing or nonpositive page totals give no paged navigation. Other finite page values are truncated and bounded. A one-page gap shows its number. Siblings and boundaries are capped at ten each to bound the rendered window. Missing count values leave the polite status empty.
- **Agent's choice, pending founder confirmation.** Enabled navigation controls use native links in URL mode, including previous and next. Invalid templates fall back to buttons. A plain activation of a different link emits a page request that the host can cancel to handle navigation itself.
- **Confirmed by the founder on 2026-11-21 (`154-action-per-event`).** The catalog selects `ki-page-change` as the event a binding by name fires.
- **Agent's choice, pending founder confirmation.** Numbered and compact pagination report the requested page in button mode. Applications can listen directly for the Load more event. URL mode uses the existing guarded URL policy. Slots are empty.

## Amendment · 2026-11-29

Onmars numbered pagination takes its arrow ink and hover palette from the numbered controls. The compact stepper keeps its secondary controls.

## Design derivation

Numbered page controls use the Button feedback and share their neutral paint with the direction icon buttons. The current page keeps selected ink.
