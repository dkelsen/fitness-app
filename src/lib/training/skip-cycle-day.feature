Feature: Skipping marks one Cycle Day as skipped, and Undo opens it again

  @nominal @domain
  Scenario: Undo of a skip
    Given a running Cycle of "Push Pull Legs" where the Owner just skipped Cycle Day 1
    When the Owner taps Undo
    Then the next Cycle Day is Cycle Day 1, "Push"
