Feature: A Lifting Session keeps the plan of its Workout Day as it was at the first Set

  @nominal @domain
  Scenario: A Program edit during the Lifting Session counts from the next time
    Given the Lifting Session "Push" in progress, with "Cable Fly" planned at 3 Sets of 8–12
    When the Owner changes "Cable Fly" in "Push" to 4 Sets of 6–8
    Then the Lifting Session still shows 3 Set boxes and "8–12 reps" for "Cable Fly"
    And the next Cycle Day with "Push" shows 4 Set boxes and "6–8 reps"

  @limit @domain
  Scenario: A Program edit before the first Set counts today
    Given the Owner opened Cycle Day 1, "Push", with 3 Sets of "Cable Fly", and left without a Set
    When the Owner changes "Cable Fly" in "Push" to 4 Sets and opens Cycle Day 1 again
    Then the logging page shows 4 Set boxes for "Cable Fly"

  @nominal @domain
  Scenario Outline: A done or skipped Cycle Day never changes
    Given Cycle Day 1, "Push", is <state> with "Cable Fly" and "Push-Up"
    When the Owner deletes "Push-Up" from "Push" and renames "Push" to "Push A"
    Then Cycle Day 1 still shows "Push" with "Cable Fly" and "Push-Up"

    Examples:
      | state   |
      | done    |
      | skipped |

  @limit @domain
  Scenario: An Exercise of a skipped Cycle Day can't be deleted
    Given Cycle Day 1, "Push", is skipped with "Push-Up", which is now in no Workout Day and has no logged Sets
    When the Owner opens "Push-Up" in the Exercise library
    Then "Push-Up" offers Archive
