Feature: The Cycle Day page shows the plan before the Cycle Day is done, and the logged Sets afterwards

  @nominal @component
  Scenario: Skip goes back to Home with Undo
    Given the page of the next Cycle Day, "Push"
    When the Owner taps "Skip this Cycle Day"
    Then Home shows with the snackbar "Push skipped" and Undo
