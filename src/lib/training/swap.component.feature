Feature: "Swap Exercise" picks one Exercise, then asks how long the Swap lasts

  @nominal @component
  Scenario: A Swap lasts for today unless the Owner says otherwise
    Given the logging page with "Barbell Bench Press"
    When the Owner swaps it to "Dumbbell Bench Press"
    Then the Swap is for this Lifting Session only, unless the Owner chooses to update the Workout Day
    And the Owner can go on with "Dumbbell Bench Press" for this Lifting Session only, at the Sets and range of "Barbell Bench Press"
    And saving it shows "Dumbbell Bench Press", with "Swapped to Dumbbell Bench Press" and Undo

  @nominal @component
  Scenario: Updating the Workout Day asks for the plan
    Given the Owner swaps "Barbell Bench Press" at 3 × 6–8 to "Dumbbell Bench Press"
    When the Owner chooses to update the Workout Day
    Then the app asks for the plan of "Dumbbell Bench Press" in "Push", starting at 3 Sets of 6 to 8 reps

  @limit @component
  Scenario: Exercises already in today's plan can't be picked
    Given today's plan holds "Barbell Bench Press" and "Cable Fly"
    When the Owner looks for an Exercise to swap "Barbell Bench Press" with
    Then "Cable Fly" can't be picked

  @nominal @component
  Scenario: Undo of a Swap for this Lifting Session only
    Given the logging page with "Barbell Bench Press"
    When the Owner swaps it to "Dumbbell Bench Press" for this Lifting Session only
    And the Owner undoes the Swap
    Then the logging page shows "Barbell Bench Press" and not "Dumbbell Bench Press"

  @limit @component
  Scenario: A double tap on Save updates the Workout Day once, and Undo changes both back
    Given the Owner is updating "Push", to swap "Barbell Bench Press" at 3 × 6–8 to "Dumbbell Bench Press"
    When the Owner enters 4 Sets and double-taps Save
    Then the logging page and "Push" in the Program both show "Dumbbell Bench Press" with 4 Sets
    And the Owner is told "Swapped to Dumbbell Bench Press", can undo it, and no question is left open
    When the Owner undoes the Swap
    Then the logging page and "Push" in the Program both show "Barbell Bench Press" with 3 Sets

  @violation @component
  Scenario: The Exercise leaves the Workout Day while the Owner is updating it
    Given a Lifting Session "Push" in progress, with the Owner updating "Push" to swap "Barbell Bench Press" to "Dumbbell Bench Press"
    And another Device removed "Barbell Bench Press" from "Push" in the meantime
    When the Owner saves the Swap
    Then the app tells the Owner "Couldn't swap": "Barbell Bench Press is not in Push any more. You can still swap it for this Lifting Session only."
    When the Owner dismisses the message
    Then the Swap can be for this Lifting Session only, and not update the Workout Day
    And the Owner can still make that Swap, which shows "Dumbbell Bench Press", with "Swapped to Dumbbell Bench Press" and Undo
