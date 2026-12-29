Feature: A Swap for this Lifting Session only leaves the Program as it is

  @nominal @domain
  Scenario: Swapping for today
    Given the Lifting Session "Push" in progress, with "Barbell Bench Press" planned at 3 × 6–8
    When the Owner swaps "Barbell Bench Press" to "Dumbbell Bench Press" for this Lifting Session only
    Then the logging page shows "Dumbbell Bench Press" at "6–8 reps" with 3 Set boxes
    And "Push" in the Program still holds "Barbell Bench Press"

  @nominal @domain
  Scenario: The done Cycle Day shows the swapped-in Exercise
    Given today's "Barbell Bench Press" was swapped to "Dumbbell Bench Press" and logged at 30 × 8
    When the Owner finishes
    Then the Cycle Day shows "Dumbbell Bench Press" with "30 × 8" and no "Barbell Bench Press"

  @limit @domain
  Scenario Outline: A Swap between reps and seconds uses the starting range of the new kind
    Given today's plan holds <old> at <range>
    When the Owner swaps <old> to <new> for this Lifting Session only
    Then the logging page shows <new> at <new range>

    Examples:
      | old         | range  | new         | new range    |
      | "Cable Fly" | 6–8    | "Plank"     | "30–45 s"    |
      | "Plank"     | 45–60 s | "Cable Fly" | "8–12 reps"  |

  @limit @domain
  Scenario: A Swap before the first Set stays when the Owner leaves
    Given the Owner swapped "Barbell Bench Press" to "Dumbbell Bench Press" on Cycle Day 1 before the first Set
    When the Owner leaves and opens Cycle Day 1 again
    Then the logging page shows "Dumbbell Bench Press"
