Feature: A Lifting Session keeps the plan of its Workout Day as it was at the first Set

  @nominal @domain
  Scenario Outline: A done or skipped Cycle Day never changes
    Given Cycle Day 1, "Push", is <state> with "Cable Fly" and "Push-Up"
    When the Owner deletes "Push-Up" from "Push" and renames "Push" to "Push A"
    Then Cycle Day 1 still shows "Push" with "Cable Fly" and "Push-Up"

    Examples:
      | state   |
      | skipped |

  @limit @domain
  Scenario: An Exercise of a skipped Cycle Day can't be deleted
    Given Cycle Day 1, "Push", is skipped with "Push-Up", which is now in no Workout Day and has no logged Sets
    When the Owner opens "Push-Up" in the Exercise library
    Then "Push-Up" offers Archive
