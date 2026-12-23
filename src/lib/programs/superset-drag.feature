Feature: A row dropped inside a Superset joins it, and a row dropped outside its Superset leaves it, writing only the moved row

  @nominal @domain
  Scenario: Dropping a single row between two rows of a Superset
    Given the Workout Day "Push" holds "Cable Fly" and "Push-Up" as one Superset, then "Plank"
    When the Owner drops "Plank" between "Cable Fly" and "Push-Up"
    Then "Push" shows "A1 Cable Fly", "A2 Plank", "A3 Push-Up"
    And the drop wrote 2 changes, both on "Plank"

  @nominal @domain
  Scenario: Dropping a row of a Superset outside it
    Given the Workout Day "Push" holds "Cable Fly", "Push-Up" and "Dips" as one Superset, then "Plank"
    When the Owner drops "Dips" after "Plank"
    Then "Push" shows "A1 Cable Fly", "A2 Push-Up", "B Plank", "C Dips"
    And the drop wrote 2 changes, both on "Dips"

  @limit @domain
  Scenario: Dropping a row at the edge of a Superset leaves it outside
    Given the Workout Day "Push" holds "Cable Fly" and "Push-Up" as one Superset, then "Plank"
    When the Owner drops "Plank" before "Cable Fly"
    Then "Push" shows "A Plank", "B1 Cable Fly", "B2 Push-Up"
