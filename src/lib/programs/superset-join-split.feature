Feature: The button between two rows joins them into a new Superset or splits it there

  @nominal @domain
  Scenario: Joining two single rows
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly", "Push-Up" and "Plank", none in a Superset
    When the Owner joins "Cable Fly" with "Push-Up"
    Then "Push" shows the labels "A", "B1", "B2", "C"

  @nominal @domain
  Scenario: Joining a single row to a Superset
    Given the Workout Day "Push" holds "Barbell Bench Press", then "Cable Fly" and "Push-Up" as one Superset, then "Plank"
    When the Owner joins "Push-Up" with "Plank"
    Then "Push" shows the labels "A", "B1", "B2", "B3"

  @nominal @domain
  Scenario: Splitting a Superset of three in the middle
    Given the Workout Day "Push" holds "Cable Fly", "Push-Up" and "Plank" as one Superset
    When the Owner splits between "Cable Fly" and "Push-Up"
    Then "Push" shows the labels "A", "B1", "B2"

  @limit @domain
  Scenario: Splitting a Superset of two leaves two single rows
    Given the Workout Day "Push" holds "Cable Fly" and "Push-Up" as one Superset
    When the Owner splits between "Cable Fly" and "Push-Up"
    Then "Push" shows the labels "A", "B"

  @limit @domain
  Scenario: Joining two Supersets makes one
    Given the Workout Day "Legs" holds "Squat" and "Leg Curl" as one Superset, then "Calf Raise" and "Plank" as another
    When the Owner joins "Leg Curl" with "Calf Raise"
    Then "Legs" shows the labels "A1", "A2", "A3", "A4"

  @limit @domain
  Scenario: A join gives the new Superset its own id, so a separated row of an old Superset stays out
    Given the Workout Day "Upper" holds, in this order: "Cable Fly", "Lat Pulldown" and "Face Pull", where "Cable Fly" and "Face Pull" share a Superset id and "Lat Pulldown" has none
    When the Owner joins "Cable Fly" with "Lat Pulldown"
    Then "Upper" shows "A1 Cable Fly", "A2 Lat Pulldown", "B Face Pull"
