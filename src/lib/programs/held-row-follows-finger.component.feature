Feature: A held Prescription row stays under the Owner's finger, in front of the other rows

  @nominal @component
  Scenario: The held row moves with the finger
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner holds "Plank" by its handle 30 pixels higher
    Then "Plank" shows 30 pixels higher, in front of "Cable Fly"

  @nominal @component @motion
  Scenario: A row held a second time moves with the finger at once
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner has dragged "Plank" above "Barbell Bench Press"
    When the Owner holds "Plank" by its handle 30 pixels lower
    Then "Plank" shows 30 pixels lower at once

  @limit @component
  Scenario: A row dropped earlier does not cover the row held now
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner has dragged "Barbell Bench Press" below "Cable Fly"
    When the Owner holds "Cable Fly" by its handle 30 pixels lower
    Then "Cable Fly" shows in front of "Barbell Bench Press"

  @limit @component
  Scenario: A drag that drifts sideways does not swipe the row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Plank" by its handle 300 pixels left and 30 pixels up
    Then no row is swiped, no text is selected, and "Push" still holds 3 rows
