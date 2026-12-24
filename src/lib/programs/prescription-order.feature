Feature: Moving a Prescription writes only the moved one, and a move that ends where it started writes nothing

  @nominal @domain
  Scenario: Dropping "Plank" first writes one change
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank", none in a Superset
    When the Owner drops "Plank" before "Barbell Bench Press"
    Then "Push" holds, in this order: "Plank", "Barbell Bench Press", "Cable Fly"
    And the drop wrote 1 change, on "Plank"

  @nominal @domain
  Scenario: Move down
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner moves "Cable Fly" down
    Then "Push" holds, in this order: "Barbell Bench Press", "Plank", "Cable Fly"

  @limit @domain
  Scenario Outline: A drag that ends where it started writes nothing
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner <ends the drag>
    Then "Push" holds, in this order: "Barbell Bench Press", "Cable Fly", "Plank"
    And the drag wrote 0 changes

    Examples:
      | ends the drag                  |
      | drops "Cable Fly" where it was |
      | cancels a drag of "Cable Fly"  |
