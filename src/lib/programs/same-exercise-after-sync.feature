Feature: When two Devices add the same Exercise to one Workout Day, both Prescriptions are kept and shown

  @nominal @sync
  Scenario: The phone and the laptop both add "Plank" to "Legs" offline
    Given the Workout Day "Legs" is on both Devices with no Prescriptions
    And the phone adds "Plank" to "Legs" offline at 10:00:00
    And the laptop adds "Plank" to "Legs" offline at 10:00:05
    When both Devices sync
    Then both Devices show "Legs" with two Prescriptions for "Plank", the phone's first
