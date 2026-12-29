Feature: The Cycle Day page shows the plan before the Cycle Day is done, and the logged Sets afterwards

  @nominal @component
  Scenario: Next
    Given Cycle Day 2 of Cycle Week 3, "Push", is next, with "Barbell Bench Press" at 3 × 6–8
    When the Owner opens it
    Then the page shows "Push", "Cycle Week 3 · Cycle Day 2", "Barbell Bench Press" with "3 × 6–8", and Start
    And its menu offers "Skip this Cycle Day"

  @nominal @component
  Scenario: Done
    Given Cycle Day 1 is done with "Barbell Bench Press" at 80 × 8 and 80 × 7, and Set 3 not logged
    When the Owner opens it
    Then the page shows "Done" and "80 × 8", "80 × 7", "–" for "Barbell Bench Press"
    And its menu offers "Redo this Cycle Day"
    And no Set can be tapped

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

  @nominal @component
  Scenario: Redo opens the logging page
    Given Cycle Day 1 is done with "Barbell Bench Press" at 80 × 8 and 80 × 7, and Set 3 not logged
    When the Owner opens it and taps "Redo this Cycle Day"
    Then the logging page of "Push" opens
    And no Set is logged there

  @violation @component
  Scenario: A double tap on Start opens the logging page and no Set
    Given the page of the next Cycle Day, "Push", with 6 Exercises
    When the Owner taps Start twice at the same place, 200 ms apart
    Then the logging page of "Push" opens
    And no dialog is open

  @nominal @component
  Scenario: A Superset is one card
    Given the next Cycle Day, "Push", plans "Incline Dumbbell Press" and "Cable Lateral Raise" as a Superset
    When the Owner opens it
    Then one card holds both, with a link between them, and a screen reader hears "Superset"
