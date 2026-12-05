Feature: Native navigation composites
  Platform accessibility and window preferences keep navigation available on a phone.

  # S1
  Scenario: Dismissing overflow restores screen-reader focus
    Given the native breadcrumb overflow list is open
    When the screen reader invokes its escape action
    Then the list closes and screen-reader focus returns to the overflow button

  # S2
  Scenario: The bottom bar applies host safe-area changes
    Given a native mobile navigation bar with bottom and inline safe-area insets
    When the host changes the insets
    Then the bar updates its bottom and logical inline padding

  # S3
  Scenario: A screen reader suspends slide rotation
    Given a native carousel has started an automatic slide move
    When the screen reader becomes active
    Then the current slide stays in place and the navigation actions remain available

  # S4
  Scenario: A branch offers separate accessibility actions
    Given the native Files tree has a closed selectable src branch
    When the reader invokes its expand accessibility action
    Then its children become available and selection stays unchanged

  # S5
  Scenario: Copy a tree item label independently of activation
    Given a native tree item with a visible label and a separate Copy action
    When a person activates Copy
    Then the application receives the label without selecting the item
