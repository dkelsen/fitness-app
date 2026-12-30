Feature: Esc or a sideways swipe closes a snackbar

  @nominal @component
  Scenario: Esc on a focused snackbar closes it
    Given a page with a FAB
    And a snackbar says "Row One deleted" with Undo
    When the Owner focuses Undo and presses "Escape"
    Then no snackbar shows
    And the page has the focus

  @nominal @component
  Scenario: A sideways swipe closes the snackbar
    Given a page with a FAB
    And a snackbar says "Row One deleted" with Undo
    When the Owner swipes the snackbar 300 px sideways
    Then no snackbar shows

  @nominal @component
  Scenario: The Owner can close a message
    Given a page with a FAB
    And a snackbar says "Row One deleted" with Undo
    When the Owner taps "Close message"
    Then no snackbar shows
