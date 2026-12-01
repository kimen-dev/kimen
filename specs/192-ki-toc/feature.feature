Feature: Navigate the sections of a document with ki-toc

  # S1
  Scenario: Follow the section being read
    Given a scrollable article with Install, Setup and Reference sections
    When the reader scrolls Setup past the top reading line
    Then Setup becomes the current link

  # S2
  Scenario: Move focus to the selected heading
    Given the Setup link has keyboard focus
    When the reader presses Enter
    Then the article scrolls to Setup and the Setup heading receives focus

  # S3
  Scenario: Expose the landmark and the current location
    Given a table of contents labeled On this page
    When assistive technology inspects the navigation
    Then the navigation has that name and exactly one link is marked current for location

  # S4
  Scenario: Reassign the current entry ink
    Given a table of contents with its current ink overridden
    When the reader views the current entry
    Then the entry uses the reassigned ink

  # S5
  Scenario: Refresh after the document changes
    Given a table of contents indexing level-two headings
    When the author adds a level-two heading
    Then a link with a distinct destination appears for the new section
