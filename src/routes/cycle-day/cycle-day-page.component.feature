Feature: The Cycle Day page shows the plan before the Cycle Day is done, and the logged Sets afterwards

  @nominal @component
  Scenario: Next
    Given Cycle Day 2 of Cycle Week 3, "Push", is next, with "Barbell Bench Press" at 3 × 6–8
    When the Owner opens it
    Then the page shows "Push", "Cycle Week 3 · Cycle Day 2", "Barbell Bench Press" with "3 × 6–8", and Start
    And its menu offers "Skip this Cycle Day"

  @nominal @component
  Scenario: Skip goes back to Home with Undo
    Given the page of the next Cycle Day, "Push"
    When the Owner taps "Skip this Cycle Day"
    Then Home shows with the snackbar "Push skipped" and Undo
