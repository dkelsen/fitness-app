Feature: A save that changes several records saves all of them or none

  @limit @domain
  Scenario: A failed create leaves no Program and no "Day 1"
    Given no Programs
    And the Device's storage fails after the 1st record of the next step
    When the Owner creates the Program "Push Pull Legs" with per week 4
    Then the create is refused because it could not be saved
    And no Program or Workout Day exists
