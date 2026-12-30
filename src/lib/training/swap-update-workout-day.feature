Feature: A Swap that updates the Workout Day changes today and what comes next, never what is done or skipped

  @nominal @domain
  Scenario: Updating the Workout Day
    Given Cycle Day 1, "Push", is done with "Barbell Bench Press", and "Push" is in progress on Cycle Day 4
    When the Owner swaps "Barbell Bench Press" to "Dumbbell Bench Press" and updates the Workout Day with 4 Sets of 8–10
    Then today's Lifting Session has "Dumbbell Bench Press" at "8–10 reps" with 4 Sets
    And "Push" in the Program holds "Dumbbell Bench Press" at 4 × 8–10
    And Cycle Day 1 still shows "Barbell Bench Press"

  @limit @domain
  Scenario: Undo changes both back
    Given the Owner just swapped "Barbell Bench Press" to "Dumbbell Bench Press" and updated the Workout Day
    When the Owner undoes the Swap
    Then today and "Push" in the Program both hold "Barbell Bench Press" with its old Sets and range

  @violation @domain
  Scenario: The plan of the new Exercise needs valid values
    Given the Owner picked "Dumbbell Bench Press" for a Swap that updates the Workout Day
    When the Owner saves it with 4 Sets from 10 to 8
    Then the save is refused with "to": "To can't be lower than From (10)."
    And today and "Push" in the Program still hold "Barbell Bench Press"
