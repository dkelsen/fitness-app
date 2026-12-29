Feature: The Cycle Day page shows the plan before the Cycle Day is done, and the logged Sets afterwards

  @nominal @component
  Scenario: Skip goes back to Home with Undo
    Given the page of the next Cycle Day, "Push"
    When the Owner taps "Skip this Cycle Day"
    Then Home shows with the snackbar "Push skipped" and Undo

  @nominal @component
  Scenario: Undo after a skip opens the Cycle Day again
    Given the page of the next Cycle Day, "Push"
    When the Owner taps "Skip this Cycle Day"
    And the Owner taps "Undo"
    Then the cards read "Cycle Day 1 · Next Push 1 Exercise", "Cycle Day 2 Pull 1 Exercise", "Cycle Day 3 Legs 1 Exercise" and "Cycle Day 4 Push 1 Exercise"

  @limit @component
  Scenario: A Cycle Day in a later Cycle Week has no ⋮ menu
    Given Home with a running Cycle of "Push Pull Legs"
    When the Owner chooses Cycle Week 2
    And the Owner opens Cycle Day 1
    Then the page of the Cycle Day "Pull" has no ⋮ menu
