Feature: When two Devices have a Lifting Session in progress, the later one goes on and the earlier one counts as finished

  @nominal @sync
  Scenario: Two different Cycle Days
    Given the phone logs a Set on Cycle Day 1, "Push", offline at 10:00:00
    And the laptop logs a Set on Cycle Day 2, "Pull", offline at 10:00:05
    When both Devices sync
    Then both Devices show Cycle Day 1 as done and "Pull" in progress
    And the Set of "Push" counts for last time

  @nominal @sync
  Scenario: The same Cycle Day on both, so the later one is a redo
    Given the phone logs "Cable Fly" at 20 × 12 on Cycle Day 1 offline at 10:00:00
    And the laptop logs "Cable Fly" at 25 × 8 on Cycle Day 1 offline at 10:00:05
    When both Devices sync, the laptop finishes, and both Devices sync again
    Then both Devices show Cycle Day 1 as done with "25 × 8"
    And the Set 20 × 12 is still saved in its own Lifting Session

  @limit @sync
  Scenario: The later one is finished first
    Given the phone's "Push" from 10:00:00 counts as finished because the laptop's "Pull" from 10:00:05 is in progress
    When the laptop finishes "Pull" and both Devices sync
    Then no Lifting Session is in progress on either Device
