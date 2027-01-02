Feature: Each day has one point, its heaviest Set

  @nominal @domain
  Scenario: Two Lifting Sessions on one day give one point and one card
    Given on 29 December the Owner finished "Push" with Bench Press 52.5 × 8
    And on 29 December the Owner finished "Full Body" with Bench Press 45 × 10
    When the Owner opens the Progress of Bench Press
    Then the chart shows one point for 29 December: 52.5 × 8
    And one card for 29 December shows "Push" and "Full Body" with their Sets

  @limit @domain
  Scenario: Older Sets without weight count as 0 kg
    Given the Owner did Pull-Up on 1 December with 12 reps and no weight
    And the Owner did Pull-Up on 29 December with 10 × 6
    When the Owner opens the Progress of Pull-Up
    Then the chart is named "Heaviest Set (kg)"
    And its points are 0 kg on 1 December and 10 kg on 29 December

  @limit @domain
  Scenario: A lift that never had weight counts reps
    Given the Owner did Pull-Up only without weight
    When the Owner opens the Progress of Pull-Up
    Then the chart is named "Most reps"

  @limit @domain
  Scenario: A Timed Exercise counts seconds
    Given the Owner did Plank for 60 and 75 seconds on 29 December
    When the Owner opens the Progress of Plank
    Then the chart is named "Longest Set (s)"
    And it shows one point for 29 December: 75
