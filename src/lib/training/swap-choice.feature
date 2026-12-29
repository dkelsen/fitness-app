Feature: A Swap can pick any Exercise that is not Archived and not already in the plan

  @violation @domain
  Scenario: An Exercise already in today's plan
    Given today's plan holds "Barbell Bench Press" and "Cable Fly"
    When the Owner swaps "Barbell Bench Press" to "Cable Fly"
    Then the Swap is refused: "Cable Fly is already in Push."

  @limit @domain
  Scenario: Updating the Workout Day with an Exercise that is only in the Program
    Given "Cable Fly" was swapped out for this Lifting Session only, so it is in "Push" but not in today's plan
    When the Owner swaps "Barbell Bench Press" to "Cable Fly" and updates the Workout Day
    Then the Swap is refused: "Cable Fly is already in Push."

  @limit @domain
  Scenario: An Archived Exercise in the plan can be logged and swapped out
    Given today's plan holds the Archived "Pec Deck"
    When the Owner logs Set 1 of "Pec Deck" at 40 × 12
    Then the box of Set 1 shows "40 × 12"
    And "Pec Deck" offers Swap
