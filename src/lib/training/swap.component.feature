Feature: "Swap Exercise" picks one Exercise, then asks how long the Swap lasts

  @nominal @component
  Scenario: Swapping for today is the default
    Given the logging page with "Barbell Bench Press"
    When the Owner swaps it to "Dumbbell Bench Press"
    Then the dialog has "This Lifting Session only" selected, above "Update the Workout Day"
    And "Swap" opens a form with "Dumbbell Bench Press", "This Lifting Session only" and the Sets and range of "Barbell Bench Press"
    And "Save" shows "Dumbbell Bench Press" with the snackbar "Swapped to Dumbbell Bench Press" and Undo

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

  @nominal @component
  Scenario: Undo of a Swap for this Lifting Session only
    Given the logging page with "Barbell Bench Press"
    When the Owner swaps it to "Dumbbell Bench Press" for this Lifting Session only
    And the Owner taps "Undo"
    Then the logging page shows "Barbell Bench Press" and not "Dumbbell Bench Press"

  @limit @component
  Scenario: A double tap on Save updates the Workout Day once, and Undo changes both back
    Given the form "Update Push" is open, to swap "Barbell Bench Press" at 3 × 6–8 to "Dumbbell Bench Press"
    When the Owner enters 4 Sets and double-taps Save
    Then the logging page and "Push" in the Program both show "Dumbbell Bench Press" with 4 Sets
    And the snackbar shows "Swapped to Dumbbell Bench Press" with Undo, and no dialog is open
    When the Owner taps "Undo"
    Then the logging page and "Push" in the Program both show "Barbell Bench Press" with 3 Sets

  @violation @component
  Scenario: The Exercise leaves the Workout Day while its form is open
    Given a Lifting Session "Push" in progress, with the form "Update Push" open to swap "Barbell Bench Press" to "Dumbbell Bench Press"
    And another Device removed "Barbell Bench Press" from "Push" in the meantime
    When the Owner taps Save
    Then the dialog says "Couldn't swap" and "Barbell Bench Press is not in Push any more. You can still swap it for this Lifting Session only."
    When the Owner taps "OK"
    Then the dialog offers "This Lifting Session only" and not "Update the Workout Day"
    And "Swap", then "Save", shows "Dumbbell Bench Press" with the snackbar "Swapped to Dumbbell Bench Press" and Undo
