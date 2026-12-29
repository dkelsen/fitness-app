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
    When the Owner taps Undo
    Then the Cycle of "Push Pull Legs" runs again, with that Cycle Day next
