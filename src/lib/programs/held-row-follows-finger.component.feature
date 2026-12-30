Feature: A held Prescription row stays under the Owner's finger, in front of the other rows

  @limit @component
  Scenario: A drag that drifts sideways does not swipe the row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Plank" by its handle 300 pixels left and 30 pixels up
    Then no row is swiped, no text is selected, and "Push" still holds 3 rows
