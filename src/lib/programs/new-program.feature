Feature: A new Program is saved with its name and per week, and starts with one empty Workout Day "Day 1"

  @nominal @domain
  Scenario: Creating "Push Pull Legs" at 4 per week
    Given no Programs
    When the Owner creates the Program "Push Pull Legs" with 4 Workout Days per week
    Then the create is saved
    And the Programs list shows "Push Pull Legs" with "1 Workout Day · 4 per week"
    And "Push Pull Legs" has one Workout Day "Day 1" with no Prescriptions

  @nominal @domain
  Scenario: A new Program goes to the end of the list
    Given the Programs "Upper Lower" and "Full Body"
    When the Owner creates the Program "Push Pull Legs" with 4 Workout Days per week
    Then the Programs list shows, in this order: "Upper Lower", "Full Body", "Push Pull Legs"
