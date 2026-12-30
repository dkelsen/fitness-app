Feature: A Lifting Session Note belongs to one Exercise in one Lifting Session, and shows once more the next time

  @nominal @domain
  Scenario: The note shows the next time, with last time's numbers
    Given "Cable Fly" was logged at 20 × 12 with the Lifting Session Note "Go heavier"
    When the Owner opens the next Workout Day that plans "Cable Fly"
    Then "Cable Fly" shows "20 × 12" as last time and "Go heavier" as last session's note
    And "Cable Fly" has no Lifting Session Note for today

  @limit @domain
  Scenario: It goes away after the next Lifting Session
    Given "Cable Fly" was logged with the Lifting Session Note "Go heavier", and then again at the same range without a note
    When the Owner opens the next Workout Day that plans "Cable Fly" at that range
    Then "Cable Fly" shows no last session's note

  @limit @domain
  Scenario: It doesn't come back for another range
    Given "Cable Fly" was logged at 8–10 reps with the Lifting Session Note "Go heavier" on Monday, and at 12–15 reps without a note on Tuesday
    When the Owner opens a Workout Day that plans "Cable Fly" at 8–10 reps
    Then "Cable Fly" shows Monday's numbers as last time and no last session's note

  @limit @domain
  Scenario: A note before the first Set is kept
    Given the Owner wrote the Lifting Session Note "Left shoulder tight" for "Cable Fly" on Cycle Day 1, and left before the first Set
    When the Owner opens Cycle Day 1 again
    Then "Cable Fly" has the Lifting Session Note "Left shoulder tight"

  @limit @domain
  Scenario: That note doesn't move to another Cycle Day
    Given the Owner wrote the Lifting Session Note "Left shoulder tight" for "Cable Fly" on Cycle Day 1, "Push", with no Set, and skipped Cycle Day 1
    When the Owner opens Cycle Day 4, "Push"
    Then "Cable Fly" has no Lifting Session Note

  @limit @domain
  Scenario: A Swap keeps each Exercise's own note
    Given "Cable Fly" has the Lifting Session Note "Left shoulder tight" and was swapped to "Dumbbell Fly"
    When the Owner swaps "Dumbbell Fly" back to "Cable Fly"
    Then "Cable Fly" has the Lifting Session Note "Left shoulder tight"
    And "Dumbbell Fly" never had it
