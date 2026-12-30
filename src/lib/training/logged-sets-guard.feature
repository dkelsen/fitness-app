Feature: Logged Sets protect the Exercise and the Program they belong to

  @nominal @domain
  Scenario: The first Set protects both
    Given the Program "Push Pull Legs" with nothing logged, and "Cable Fly" only in "Push"
    When the Owner logs Set 1 of "Cable Fly" in "Push"
    Then "Push Pull Legs" offers Archive
    And "Cable Fly" can't change its Logged as

  @limit @domain
  Scenario: Clearing the only Set takes the protection away
    Given the only logged Set of "Push Pull Legs" is Set 1 of "Cable Fly", in the Lifting Session in progress
    When the Owner clears it
    Then "Push Pull Legs" offers Delete
    And "Cable Fly" can change its Logged as

  @limit @domain
  Scenario: An Exercise that no Program uses any more, but with logged Sets
    Given "Cable Fly" has logged Sets and is in no Workout Day
    When the Owner opens "Cable Fly" in the Exercise library
    Then "Cable Fly" offers Archive

  @limit @domain
  Scenario: Skipping a Cycle Day is not logging
    Given a running Cycle of "Push Pull Legs" with one skipped Cycle Day and no Sets
    When the Owner opens Programs
    Then "Push Pull Legs" offers Delete
