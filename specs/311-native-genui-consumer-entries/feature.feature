Feature: App-owned components on native generative surfaces
  An application offers its own catalog tags and native views per surface.

  Rule: A surface offers a consumer view through an explicit catalog registration

    # S1
    Scenario: A registered app view displays its allowed props and slots
      Given the application registers its delivery card and loads its theme group
      When the surface receives a delivery card with a destination and supplementary text
      Then the native card displays the heading and supplementary text
      And its control exposes the validated destination as an accessible hint

    # S2
    Scenario: A catalog entry alone cannot mount an app view
      Given the catalog offers the delivery card
      When a surface without its native registration receives a delivery card
      Then the surface mounts nothing
      And the diagnostic names the unregistered tag

    # S3
    Scenario: An incompatible registration blocks the entire subtree
      Given the delivery card registration disagrees with the surface catalog
      When the surface receives a subtree containing that card
      Then no view from that subtree mounts
      And the diagnostic identifies the incompatible registration

    # S4
    Scenario: A missing theme group blocks the card before it mounts
      Given the delivery card requires a badge theme group
      When the surface receives a delivery card without that group loaded
      Then the native card does not mount
      And the diagnostic names the missing group

  Rule: The native surface enforces the shared catalog policies

    # S5
    Scenario: The accessible action reports declared detail within the action budget
      Given a delivery card binds its confirmation action with a burst limit of one
      When the person activates its accessible control twice
      Then the application receives one confirmation with the declared quantity
      And the surface reports an action-rate hold

    # S6
    Scenario: URL, action and tree policies guard the delivery card
      Given the delivery card surface allows one destination origin and two nodes
      When the surface receives a card that violates an allowed URL, declared action or node budget
      Then the surface mounts nothing
      And the diagnostic names the violated rule

    # S7
    Scenario: Consumer registration leaves Kimen catalog constraints in force
      Given a surface offers a delivery card and a Kimen badge with a widened color vocabulary
      When a delivery card contains a Kimen badge with a noncanonical color
      Then the surface mounts nothing
      And the surface reports the invalid badge property

    # S8
    Scenario: An invalid streamed delivery card preserves earlier content
      Given a stream already displays a valid delivery card
      When a subsequent card violates the surface policy
      Then the stream halts with a diagnostic
      And the first card stays mounted

    # S9
    Scenario: Production bundling keeps only the registered view
      Given an application contains delivery and pickup native views
      When the application bundles a surface that registers only delivery
      Then the bundle contains the delivery view
      And the bundle excludes the pickup view and the full Kimen registry

    # S10
    Scenario: A view with no declared events reports a named action on activation
      Given the app maps the delivery card's implicit click activation
      When the person activates the confirmation control bound to a named action
      Then the surface reports that action

    # S11
    Scenario: A view exposes a shared accessible name and a scoped label reference
      Given the app maps the delivery card's accessible name and label reference
      When the surface receives a card with a label target in its subtree
      Then the native control receives its accessible name
      And the reference identifies only the label in that subtree
