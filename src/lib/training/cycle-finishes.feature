Feature: A Cycle finishes by itself when every Cycle Day is done or skipped and no Lifting Session is in progress

  @nominal @domain
  Scenario: Finishing the last Cycle Day
    Given a running Cycle of "Push Pull Legs" with 1 Cycle Week, where Cycle Days 1 to 3 are done
    When the Owner finishes the Lifting Session of Cycle Day 4
    Then Home shows "Cycle finished" with "Push Pull Legs"
    And the Cycle is recorded as finished, not as ended early

  @nominal @domain
  Scenario: Undo after skipping the last Cycle Day
    Given a Cycle of "Push Pull Legs" that finished because the Owner just skipped its last Cycle Day
    When the Owner undoes the skip
    Then the Cycle of "Push Pull Legs" runs again, with that Cycle Day next

  @limit @domain
  Scenario: A redo in progress keeps the Cycle running
    Given a running Cycle with only Cycle Day 4 open, and a redo of Cycle Day 1 in progress
    When the Owner skips Cycle Day 4
    Then the Cycle still runs
    And it finishes when the Owner finishes the redo

  @violation @domain
  Scenario: A finished Cycle has no redo
    Given a finished Cycle of "Push Pull Legs"
    When the Owner redoes Cycle Day 1 of Cycle Week 1
    Then the redo is refused because its Cycle is not running
