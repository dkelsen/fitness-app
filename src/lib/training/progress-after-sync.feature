Feature: A Lifting Session that counts as finished without a finish time uses the day of its last Set

  @limit @sync
  Scenario: The phone and the laptop both log offline
    Given the phone logs Bench Press 50 × 8 on Cycle Day 1 offline on 28 December and does not finish
    And the laptop logs Back Squat 70 × 5 on Cycle Day 2 offline on 29 December and does not finish
    When both Devices sync
    Then Progress on both Devices shows Bench Press with 28 December as its last day
    And Back Squat is not in the list on either Device
