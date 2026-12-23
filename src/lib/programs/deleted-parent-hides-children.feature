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
    When the laptop taps Undo
    And both Devices sync
    Then both Devices show "Legs" holding "Squat" and "Plank"

  @violation @sync
  Scenario: A picker Save after a sync deleted its Workout Day is refused
    Given the phone has the picker open for "Legs", with "Plank" and "Leg Curl" ticked
    And the laptop deletes "Legs" and both Devices sync
    When the phone saves the picker
    Then the save is refused: "Legs was deleted on another Device. Nothing was added."
    And the phone wrote 0 changes
