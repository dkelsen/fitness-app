Feature: Logged Sets stay with the Exercise they were logged for

  @nominal @domain
  Scenario: A Swap after two Sets
    Given today's plan holds "Barbell Bench Press" at 3 × 6–8, with Sets 1 and 2 logged at 80 × 8
    When the Owner swaps it to "Dumbbell Bench Press"
    Then "Dumbbell Bench Press" shows 3 Set boxes, none logged
    And after the Lifting Session is finished, last time for "Barbell Bench Press" is "80 × 8", "80 × 8"

  @nominal @domain
  Scenario: Swapping back brings the Sets back
    Given today "Barbell Bench Press" had 80 × 8 logged and was swapped to "Dumbbell Bench Press"
    When the Owner swaps "Dumbbell Bench Press" to "Barbell Bench Press"
    Then the box of Set 1 of "Barbell Bench Press" shows "80 × 8"

  @limit @domain
  Scenario: Only the Sets of a swapped-out Exercise are logged
    Given today only "Barbell Bench Press" had a Set logged, and it was swapped to "Dumbbell Bench Press"
    When the Owner looks for Finish
    Then the logging page offers Finish

  @limit @domain
  Scenario: A Swap after all Sets are logged
    Given today all 3 Sets of "Barbell Bench Press" are logged
    When the Owner swaps it to "Dumbbell Bench Press"
    Then "Dumbbell Bench Press" shows 3 Set boxes, none logged
