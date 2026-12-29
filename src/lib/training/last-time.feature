Feature: Last time's numbers come from the latest finished Lifting Session with the same Exercise and range, or else from the latest one with that Exercise

  @nominal @domain
  Scenario: The same range wins over a newer Lifting Session
    Given "Cable Fly" was logged at 8–10 reps as 25 × 9 on Monday, and at 12–15 reps as 18 × 14 on Thursday
    When the Owner opens a Workout Day that plans "Cable Fly" at 8–10 reps
    Then the box of Set 1 shows "25 × 9" as last time

  @nominal @domain
  Scenario: No same range, so the latest numbers show without a label
    Given "Cable Fly" was logged at 8–10 reps as 25 × 9 on Monday, and at 12–15 reps as 18 × 14 on Thursday
    When the Owner opens a Workout Day that plans "Cable Fly" at 10–12 reps
    Then the box of Set 1 shows "18 × 14" as last time

  @limit @domain
  Scenario: Each box shows the Set with its own number
    Given last time "Cable Fly" had Set 1 at 20 × 12 and Set 3 at 20 × 9, and Set 2 was not logged
    When the Owner opens a Workout Day that plans 4 Sets of "Cable Fly"
    Then the boxes show, as last time: "20 × 12", "–", "20 × 9", "–"

  @limit @domain
  Scenario: A Lifting Session without a Set of the Exercise doesn't count
    Given "Cable Fly" was logged at 8–10 reps as 25 × 9 on Monday, and planned at 8–10 reps but not logged on Thursday
    When the Owner opens a Workout Day that plans "Cable Fly" at 8–10 reps
    Then the box of Set 1 shows "25 × 9" as last time

  @limit @domain
  Scenario: Last time survives an edited range
    Given "Cable Fly" was logged at 8–10 reps as 25 × 9 when "Push" planned 8–10 reps
    And the Owner then changed "Push" to 8–12 reps and logged "Cable Fly" as 22.5 × 12
    When the Owner opens another Workout Day that plans "Cable Fly" at 8–10 reps
    Then the box of Set 1 shows "25 × 9" as last time

  @limit @domain
  Scenario: Last time works across Cycles and Programs
    Given "Cable Fly" was logged at 8–10 reps as 25 × 9 in an ended Cycle of "Push Pull Legs"
    When the Owner opens "Upper" in a new Cycle of "Upper Lower", which plans "Cable Fly" at 8–10 reps
    Then the box of Set 1 shows "25 × 9" as last time
