Feature: The Cycle Days of the current Cycle Week can be done in any order, and the next Cycle Week opens when all of them are done or skipped

  @violation @domain
  Scenario: A Cycle Day of a later Cycle Week can't be started or skipped
    Given a running Cycle of "Push Pull Legs" in Cycle Week 1
    When the Owner opens Cycle Day 1 of Cycle Week 2
    Then it shows its plan and offers neither Start nor Skip

  @limit @domain
  Scenario: A Cycle Day without Exercises can be skipped but not started
    Given a running Cycle of "Push Pull Legs" in Cycle Week 1, where "Legs" holds nothing
    When the Owner opens Cycle Day 3, "Legs"
    Then it says "No Exercises yet" and offers Skip but not Start
