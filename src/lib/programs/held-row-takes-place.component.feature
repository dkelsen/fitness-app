Feature: A held Prescription row takes the place where the finger is, by the places the rows move to

  @nominal @component
  Scenario: A row dragged down past the next row takes its place
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Barbell Bench Press" by its handle below "Cable Fly"
    Then the rows read "Cable Fly", "Barbell Bench Press", "Plank"

  @limit @component
  Scenario: A quick flick still moves the row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner flicks "Plank" above "Barbell Bench Press" in one quick move
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"

  @limit @component @motion
  Scenario: While a row slides away, a small move back does not swap it back
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner holds "Plank" by its handle just above the middle of "Cable Fly"
    When the Owner moves the finger down 20 pixels while "Cable Fly" slides
    Then the rows still read "Barbell Bench Press", "Plank", "Cable Fly"
