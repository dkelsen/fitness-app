Feature: "Swap Exercise" picks one Exercise, then asks how long the Swap lasts

  @nominal @component
  Scenario: Swapping for today is the default
    Given the logging page with "Barbell Bench Press"
    When the Owner swaps it to "Dumbbell Bench Press"
    Then the dialog has "This Lifting Session only" selected, above "Update the Workout Day"
    And "Swap" shows "Dumbbell Bench Press" with the snackbar "Swapped to Dumbbell Bench Press" and Undo

  @nominal @component
  Scenario: Updating the Workout Day asks for the plan
    Given the Owner swaps "Barbell Bench Press" at 3 × 6–8 to "Dumbbell Bench Press"
    When the Owner chooses "Update the Workout Day" and taps "Swap"
    Then a form opens with "Dumbbell Bench Press", "Update Push", 3 Sets and 6 to 8 reps

  @limit @component
  Scenario: Exercises already in today's plan can't be picked
    Given today's plan holds "Barbell Bench Press" and "Cable Fly"
    When the Owner opens the Swap picker for "Barbell Bench Press"
    Then "Cable Fly" is disabled
