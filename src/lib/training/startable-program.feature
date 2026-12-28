Feature: A Program can start a Cycle when it has at least one Exercise and is not Archived

  @nominal @domain
  Scenario: One empty Workout Day doesn't stop the Program
    Given the Program "Push Pull Legs", where "Push" and "Pull" hold "Cable Fly" and "Legs" holds nothing
    When the Owner opens the Programs that can start a Cycle
    Then "Push Pull Legs" is one of them

  @violation @domain
  Scenario Outline: A Program that can't start a Cycle
    Given the Program "Old Split" <state>
    When the Owner opens the Programs that can start a Cycle
    Then "Old Split" is not one of them

    Examples:
      | state                                      |
      | with 2 Workout Days that hold no Exercises |
      | with "Cable Fly" in "Day 1", Archived      |
