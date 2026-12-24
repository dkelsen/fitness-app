Feature: Labels are worked out when shown: each single row or Superset gets the next letter, and rows in a Superset are numbered

  @nominal @domain
  Scenario: Mixed single rows and Supersets
    Given the Workout Day "Upper" holds, in this order: "Barbell Bench Press"; "Cable Fly" and "Lat Pulldown" as one Superset; "Plank"
    When the Owner opens "Upper"
    Then the labels are "A", "B1", "B2", "C"
    And no change holds a label

  @limit @domain
  Scenario: Rows with the same Superset id that are not next to each other show as separate
    Given the Workout Day "Upper" holds, in this order: "Cable Fly" and "Lat Pulldown" of one Superset, "Plank", then "Face Pull" of the same Superset
    When the Owner opens "Upper"
    Then the labels are "A1", "A2", "B", "C"

  @limit @domain
  Scenario: A Superset with one row shows as a single row
    Given the Workout Day "Upper" holds "Cable Fly", the only row of its Superset
    When the Owner opens "Upper"
    Then the labels are "A"
