Feature: Closing a snackbar by keyboard gives focus back to the page

  @nominal @component
  Scenario: Undo by keyboard on the snackbar gives the focus back to the page
    Given a page with a FAB
    And a snackbar says "Row One deleted" with Undo
    When the Owner focuses Undo and presses "Enter"
    Then Undo ran
    And no snackbar shows
    And the page has the focus
