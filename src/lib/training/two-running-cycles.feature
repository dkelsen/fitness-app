Feature: When two Devices start a Cycle offline, the later one runs and the earlier one counts as ended

  @nominal @sync
  Scenario: The phone and the laptop both start a Cycle offline
    Given the phone starts a Cycle of "Push Pull Legs" offline at 10:00:00
    And the laptop starts a Cycle of "Upper Lower" offline at 10:00:05
    When both Devices sync
    Then both Devices show the running Cycle of "Upper Lower"
    And both Devices show the Cycle of "Push Pull Legs" as ended early
    And the sync wrote no change

  @limit @sync
  Scenario: Sets logged in the earlier Cycle still count
    Given the phone starts a Cycle of "Push Pull Legs" offline at 10:00:00 and logs "Cable Fly" at 20 × 12 in it
    And the laptop starts a Cycle of "Upper Lower" offline at 10:00:05
    When both Devices sync
    Then no Lifting Session is in progress on either Device
    And last time for "Cable Fly" is "20 × 12" on both Devices
