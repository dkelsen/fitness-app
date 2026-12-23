Feature: A deleted Program that has logged data shows as Archived, with all it holds

  @nominal @sync
  Scenario: The laptop deletes a Program that the phone has logged against
    Given the Program "Push Pull Legs" is on both Devices
    And the phone has logged data against "Push Pull Legs", and the laptop doesn't know it yet
    And the laptop deletes "Push Pull Legs" offline
    When both Devices sync
    Then the phone shows "Push Pull Legs" as Archived, with Restore
    And no change marks "Push Pull Legs" as Archived
