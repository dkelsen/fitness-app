Feature: The Program page shows the Exercise Note in each row and changes it in the Sets and reps dialog

  @nominal @component
  Scenario: Add an Exercise Note with the Sets and reps
    Given "Barbell Curl" is on the Workout Day "Pull" and has no Exercise Note
    When the Owner opens its row, sets 4 Sets and the Exercise Note "Seat 5", and saves
    Then the row shows 4 Sets and "Seat 5"
    And the Exercise Note of "Barbell Curl" is "Seat 5" everywhere

  @limit @component
  Scenario: Cancel keeps the old Exercise Note
    Given "Barbell Curl" is on the Workout Day "Pull" and has the Exercise Note "Seat 5"
    When the Owner opens its row, changes the Exercise Note to "Seat 6" and discards the changes
    Then the Exercise Note of "Barbell Curl" is still "Seat 5"

  @nominal @component
  Scenario: The Program page shows the Exercise Note on every Workout Day
    Given "Barbell Curl" is on the Workout Days "Pull" and "Upper" and has the Exercise Note "Seat 5"
    When the Owner opens each Workout Day
    Then the row of "Barbell Curl" shows "Seat 5" after its Sets and reps on both

  @violation @component
  Scenario: The Exercise Note of an Archived Exercise can't be changed
    Given "Barbell Curl" is on the Workout Day "Pull", is Archived and has the Exercise Note "Seat 5"
    When the Owner opens its row
    Then the dialog shows "Seat 5" without a field to change it
