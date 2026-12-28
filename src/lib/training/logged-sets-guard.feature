Feature: Logged Sets protect the Exercise and the Program they belong to

  @limit @domain
  Scenario: Skipping a Cycle Day is not logging
    Given a running Cycle of "Push Pull Legs" with one skipped Cycle Day and no Sets
    When the Owner opens Programs
    Then "Push Pull Legs" offers Delete
