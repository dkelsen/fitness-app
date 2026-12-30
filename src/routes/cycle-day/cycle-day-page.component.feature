Feature: The Cycle Day page shows the plan before the Cycle Day is done, and the logged Sets afterwards

  @nominal @component
  Scenario: Next
    Given Cycle Day 2 of Cycle Week 3, "Push", is next, with "Barbell Bench Press" at 3 × 6–8
    When the Owner opens it
    Then the page shows "Push", "Cycle Week 3 · Cycle Day 2", "Barbell Bench Press" with "3 × 6–8", and the Owner can start it
    And the Owner can skip it

  @nominal @component
  Scenario: Done
    Given Cycle Day 1 is done with "Barbell Bench Press" at 80 × 8 and 80 × 7, and Set 3 not logged
    When the Owner opens it
    Then the page shows "Done" and "80 × 8", "80 × 7", "–" for "Barbell Bench Press"
    And the Owner can redo it
    And no Set can be changed

  @nominal @component
  Scenario: A skip goes back to Home, where it can be undone
    Given the page of the next Cycle Day, "Push"
    When the Owner skips this Cycle Day
    Then the Owner is back on Home, told "Push skipped", and can undo it

  @nominal @component
  Scenario: Undo after a skip opens the Cycle Day again
    Given the page of the next Cycle Day, "Push"
    When the Owner skips this Cycle Day
    And the Owner undoes the skip
    Then the Cycle Days read "Cycle Day 1 · Next Push 1 Exercise", "Cycle Day 2 Pull 1 Exercise", "Cycle Day 3 Legs 1 Exercise" and "Cycle Day 4 Push 1 Exercise"

  @limit @component
  Scenario: A Cycle Day in a later Cycle Week can't be skipped or redone
    Given Home with a running Cycle of "Push Pull Legs"
    When the Owner chooses Cycle Week 2
    And the Owner opens Cycle Day 1
    Then the Owner can neither skip nor redo the Cycle Day "Pull"

  @nominal @component
  Scenario: Redo opens the logging page
    Given Cycle Day 1 is done with "Barbell Bench Press" at 80 × 8 and 80 × 7, and Set 3 not logged
    When the Owner opens it and redoes it
    Then the logging page of "Push" opens
    And no Set is logged there

  @violation @component
  Scenario: A double tap on Start opens the logging page and no Set
    Given the page of the next Cycle Day, "Push", with 6 Exercises
    When the Owner taps Start twice at the same place, 200 ms apart
    Then the logging page of "Push" opens
    And no question is in the way

  @nominal @component
  Scenario: A Superset's Exercises belong together
    Given the next Cycle Day, "Push", plans "Incline Dumbbell Press" and "Cable Lateral Raise" as a Superset
    When the Owner opens it
    Then the Owner sees both together, and a screen reader hears "Superset"
