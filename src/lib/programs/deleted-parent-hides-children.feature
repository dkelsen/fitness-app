Feature: Changes made on one Device inside a Workout Day that another Device deleted stay hidden, and come back with Undo

  @nominal @sync
  Scenario: The phone adds a Prescription to a Workout Day the laptop deleted
    Given the Workout Day "Legs" with "Squat" is on both Devices
    And the laptop deletes "Legs" offline at 10:00:00
    And the phone adds "Plank" to "Legs" offline at 10:00:05
    When both Devices sync
    Then neither Device shows "Legs", "Squat" or "Plank"

  @nominal @sync
  Scenario: Undo on the laptop brings back the phone's Prescription too
    Given the laptop deleted "Legs" and the phone added "Plank" to it, and both Devices synced
    When the laptop undoes the delete
    And both Devices sync
    Then both Devices show "Legs" holding "Squat" and "Plank"

  @nominal @sync
  Scenario: Undo on the laptop shows the phone's edit made while "Legs" was deleted
    Given the Workout Day "Legs" with "Squat" at 3 × 8–12 is on both Devices
    And the laptop deleted "Legs" offline at 10:00:00, the phone saved "Squat" as 5 Sets from 5 to 5 offline at 10:00:05, and both Devices synced
    When the laptop undoes the delete
    And both Devices sync
    Then both Devices show "Legs" holding "Squat" at 5 × 5

  @violation @sync
  Scenario: Adding Exercises to a Workout Day that a sync deleted is refused
    Given the phone is adding "Plank" and "Leg Curl" to "Legs", not yet saved
    And the laptop deletes "Legs" and both Devices sync
    When the phone saves those Exercises
    Then the save is refused: "Legs was deleted on another Device. Nothing was added."
    And the phone wrote 0 changes
