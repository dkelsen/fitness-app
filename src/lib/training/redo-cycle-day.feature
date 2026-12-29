Feature: A done or skipped Cycle Day of the running Cycle can be redone, and the latest finished Lifting Session is its result

  @nominal @domain
  Scenario: Redoing a done Cycle Day replaces its result and keeps the old Sets
    Given Cycle Day 1, "Push", was done with "Cable Fly" at 20 × 12
    When the Owner redoes Cycle Day 1 with "Cable Fly" at 22.5 × 10 and finishes
    Then Cycle Day 1 shows "Cable Fly" with "22.5 × 10"
    And the Set 20 × 12 is still saved in its own Lifting Session

  @nominal @domain
  Scenario: Redoing a skipped Cycle Day of an earlier Cycle Week
    Given a running Cycle in Cycle Week 3, where Cycle Day 4 of Cycle Week 2 is skipped
    When the Owner redoes Cycle Day 4 of Cycle Week 2 and finishes
    Then Cycle Day 4 of Cycle Week 2 is done
    And Home opens on Cycle Week 3

  @limit @domain
  Scenario: A redo starts from the Workout Day as it is now
    Given Cycle Day 1, "Push", was done with 3 Sets of "Cable Fly", and "Push" now holds 4 Sets of "Cable Fly"
    When the Owner redoes Cycle Day 1
    Then the logging page shows 4 Set boxes for "Cable Fly"

  @limit @domain
  Scenario: A redo left before its first Set changes nothing
    Given Cycle Day 1, "Push", was done with "Cable Fly" at 20 × 12
    When the Owner opens a redo of Cycle Day 1 and leaves without a Set
    Then Cycle Day 1 is done and shows "Cable Fly" with "20 × 12"
