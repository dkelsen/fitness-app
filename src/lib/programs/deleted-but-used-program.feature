Feature: A deleted Program that has logged data shows as Archived, with all it holds

  @nominal @sync
  Scenario: The laptop deletes a Program that the phone has logged against
    Given the Program "Push Pull Legs" is on both Devices
    And the phone has logged data against "Push Pull Legs", and the laptop doesn't know it yet
    And the laptop deletes "Push Pull Legs" offline
    When both Devices sync
    Then the phone shows "Push Pull Legs" as Archived, with Restore
    And no change marks "Push Pull Legs" as Archived

  @limit @domain
  Scenario: A deleted Program shown as Archived keeps its Workout Days, and its Exercises stay referred to
    Given the Program "Push Pull Legs" with logged data, and "Push" holds "Cable Fly", which nothing else uses
    When a delete of "Push Pull Legs" arrives from another Device
    Then "Push Pull Legs" shows as Archived, with "Push" holding "Cable Fly"
    And "Cable Fly" offers Archive
