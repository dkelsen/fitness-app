Feature: The snackbar sits above the FAB and the navigation bar, and never covers the FAB

  @nominal @component
  Scenario: A snackbar shown in search moves above the FAB that appears when search closes
    Given the Owner searches on a page with a FAB
    When a snackbar says "Row One deleted" with Undo
    Then the snackbar sits 8 px above the bottom of the screen
    When the Owner closes search
    Then the snackbar never covers the FAB in the first 300 ms
    And the snackbar ends above the FAB
    And the snackbar comes before the FAB in focus order

  @nominal @component
  Scenario: A snackbar stays in its place while the add dialog opens over it and closes
    Given a page with a FAB
    And a snackbar says "Row One deleted" with Undo
    When the add dialog opens and closes again
    Then the snackbar never moved

  @nominal @component
  Scenario: The snackbar takes its side margins from the shell's snackbar gap, not a fixed number
    Given a page with a FAB
    And the shell's snackbar gap is 12 px
    When a snackbar says "Row One deleted" with Undo
    Then the snackbar sits 12 px from each side of the screen
