Feature: Native display composites
  Native screens present grouped content, records, choices and visual data.

  # S1
  Scenario: A card accessibility tap activates its action once
    Given a native action card named "Open project" with a separate footer action
    When the reader activates the card using its accessibility action
    Then the project action runs once and the footer action remains independently available

  # S2
  Scenario: A description row can expose an interactive value
    Given a record contains a "Run" field with a "View logs" link
    When the reader reaches the field
    Then the term is readable and the link remains independently available

  # S3
  Scenario: An empty result is announced when its message mounts
    Given a reader has just filtered the project list
    When the native empty result "No projects" mounts with announcements enabled
    Then the reader hears the heading and description without the action label

  # S4
  Scenario: An informative image hands enlargement to the app
    Given a native image named "Campus map" has an app enlargement action
    When the reader activates the image using its accessibility action
    Then the app receives the safe image source and a way to return screen-reader focus to its invoker

  # S5
  Scenario: A mounted list accepts a silent host selection update
    Given a native choices list has chosen "North"
    When the app replaces the selection with "South"
    Then only "South" is selected and no selection event fires

  # S6
  Scenario: Each enabled option is available in native reading order
    Given a choices list contains "North", disabled "Central" and "South"
    When the reader moves through the options with platform focus
    Then enabled options keep their reading order and focus alone leaves the selection unchanged

  # S7
  Scenario: The operating system can enlarge a note
    Given a warning note explains "Changes take effect tomorrow"
    When the reader sets system text to 200 percent
    Then the message remains complete and the decorative icon stays silent

  # S8
  Scenario: A QR alternative remains independently available
    Given a native pairing code is next to a share action supplied by the app
    When the reader reaches the code
    Then the code has a purpose name and the share action is independently available

  # S9
  Scenario: A native stat speaks a trend as words
    Given a native latency stat reads "12 ms" and is down "3 ms" from last week
    When the reader reaches the metric
    Then one accessible summary includes "down 3 ms" and the comparison period

  # S10
  Scenario: A trailing button takes its name from its own plain caption
    Given a Remove button at the end of the North row contains a separate Preview control
    And another trailing action is hidden
    When assistive technology reads the trailing button
    Then the trailing button is named Remove

  # S11
  Scenario: Accessibility-hidden trailing action stays touchable
    Given a linked list row with a visible trailing Remove action hidden from assistive technology
    When the reader taps Remove
    Then Remove activates once and the row destination stays closed

  # S12
  Scenario: Linked rows route taps according to the touched region
    Given a linked row with a passive badge and enabled, disabled and composed disabled trailing actions
    When the reader taps one of those regions or the row body
    Then tapping the row body opens its destination
    And tapping the trailing region never opens the destination
    And only an enabled trailing action activates when tapped

  # S13
  Scenario: A wrapped trailing caption uses its supplied action name
    Given a trailing button with a wrapped caption and a label of "Remove region"
    When assistive technology reaches the button
    Then it is named "Remove region"

  # S14
  Scenario: A linked caption belongs to one accessibility element
    Given a linked North row with a caption in a passive native view and a separate Remove action
    When assistive technology traverses the row
    Then North is exposed once as a link and Remove is a separate action
    And secondary text beside an independent action is read only in its own position

  # S15
  Scenario: Disabling a linked-row action preserves its caption state
    Given a trailing Draft action with an edited caption
    When the app disables and re-enables the action
    Then the edited caption remains throughout
    And tapping the disabled action neither activates it nor opens the row

  # S16
  Scenario: A linked row keeps its focus target while its caption or accessories change
    Given a focused North link in a list row
    When the app changes the caption wrapper or adds or removes a leading, trailing or secondary action
    Then focus stays on the same North link
    And the edited primary caption and the independent actions remain available
