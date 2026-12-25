Feature: A save that changes several records saves all of them or none

  @limit @domain
  Scenario: A failed create leaves no Program and no "Day 1"
    Given no Programs
    And the Device's storage fails after the 1st record of the next step
    When the Owner creates the Program "Push Pull Legs" with per week 4
    Then the create is refused because it could not be saved
    And no Program or Workout Day exists

  @limit @domain
  Scenario: A failed add from the picker adds nothing
    Given the Workout Day "Push" holds "Barbell Bench Press"
    And the Device's storage fails after the 1st record of the next step
    When the Owner adds "Cable Fly", "Dumbbell Fly" and "Push-Up" to "Push"
    Then the add is refused because it could not be saved
    And "Push" holds only "Barbell Bench Press"

  @limit @domain
  Scenario: A failed join leaves both rows as they were
    Given the Workout Day "Push" holds "Cable Fly" and "Push-Up", none in a Superset
    And the Device's storage fails after the 1st record of the next step
    When the Owner joins "Cable Fly" with "Push-Up"
    Then the join is refused because it could not be saved
    And "Push" shows the labels "A", "B"

  @limit @domain
  Scenario: A failed split leaves the Superset as it was
    Given the Workout Day "Push" holds "Cable Fly", "Push-Up" and "Plank" as one Superset
    And the Device's storage fails after the 1st record of the next step
    When the Owner splits between "Cable Fly" and "Push-Up"
    Then the split is refused because it could not be saved
    And "Push" shows the labels "A1", "A2", "A3"

  @nominal @domain
  Scenario: A failed duplicate leaves no part of the copy
    Given the Program "Push Pull Legs" with 18 Prescriptions
    And the Device's storage fails after the 10th record of the next step
    When the Owner duplicates "Push Pull Legs"
    Then the duplicate is refused because it could not be saved
    And the Programs list shows only "Push Pull Legs"
    And no Workout Day or Prescription of a copy exists
