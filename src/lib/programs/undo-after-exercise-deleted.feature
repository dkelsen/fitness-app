Feature: A Prescription whose Exercise was deleted while its Workout Day was deleted shows the Exercise as Archived

  @nominal @sync
  Scenario: The laptop deletes the Exercise while the phone still shows Undo for its Workout Day
    Given the Workout Day "Push" holds "Cable Fly" on both Devices, and no other Prescription uses "Cable Fly"
    And the phone deleted "Push", still shows its Undo, and both Devices synced
    And the laptop deleted "Cable Fly", which then offered Delete, and both Devices synced
    When the phone taps Undo for "Push"
    Then the phone shows "Push" holding "Cable Fly", marked Archived, and the Exercise library shows "Cable Fly" as Archived, with Restore
