Feature: Skipping marks one Cycle Day as skipped, and Undo opens it again

  @nominal @domain
  Scenario: Only that Cycle Day is skipped
    Given a running Cycle of "Push Pull Legs", where Cycle Day 1 of Cycle Week 1, "Push", is done
    When the Owner skips Cycle Day 4 of Cycle Week 1, "Push"
    Then Cycle Day 4 is skipped
    And Cycle Day 1 is still done

  @nominal @domain
  Scenario: Undo of a skip
    Given a running Cycle of "Push Pull Legs" where the Owner just skipped Cycle Day 1
    When the Owner undoes the skip
    Then the next Cycle Day is Cycle Day 1, "Push"

  @violation @domain
  Scenario: The Cycle Day in progress can't be skipped
    Given a running Cycle of "Push Pull Legs" with the Lifting Session of Cycle Day 1, "Push", in progress
    When the Owner opens Cycle Day 1
    Then the Owner can resume it but not skip it
