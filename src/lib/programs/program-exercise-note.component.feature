Feature: The Program page shows the Exercise Note in each row and changes it in the Sets and reps dialog

  @nominal @component
  Scenario: Add an Exercise Note with the Sets and reps
    Given "Barbell Curl" is on the Workout Day "Pull" and has no Exercise Note
    When the Owner prescribes 4 Sets of it and notes "Seat 5"
    Then "Pull" shows 4 Sets and "Seat 5" for it
    And the Exercise Note of "Barbell Curl" is "Seat 5" everywhere

  @limit @component
  Scenario: Discarding the changes keeps the old Exercise Note
    Given "Barbell Curl" is on the Workout Day "Pull" and has the Exercise Note "Seat 5"
    When the Owner changes its Exercise Note to "Seat 6" and discards the change
    Then the Exercise Note of "Barbell Curl" is still "Seat 5"

  @nominal @component
  Scenario: The Exercise Note goes with the Exercise onto every Workout Day
    Given "Barbell Curl" is on the Workout Days "Pull" and "Upper" and has the Exercise Note "Seat 5"
    When the Owner looks at each Workout Day
    Then both show "Barbell Curl" with "Seat 5" after its Sets and reps

  @violation @component
  Scenario: The Exercise Note of an Archived Exercise can't be changed
    Given "Barbell Curl" is on the Workout Day "Pull", is Archived and has the Exercise Note "Seat 5"
    When the Owner opens its Prescription
    Then the Owner sees "Seat 5" and can't change it
