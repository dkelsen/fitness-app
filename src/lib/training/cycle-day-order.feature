Feature: The Cycle Days of the current Cycle Week can be done in any order, and the next Cycle Week opens when all of them are done or skipped

  @nominal @domain
  Scenario: Doing a later Cycle Day first
    Given a running Cycle of "Push Pull Legs" in Cycle Week 1, with nothing done
    When the Owner finishes the Lifting Session of Cycle Day 3, "Legs"
    Then Cycle Day 3 is done
    And the next Cycle Day is Cycle Day 1, "Push"

  @nominal @domain
  Scenario: The last open Cycle Day opens the next Cycle Week
    Given a running Cycle of "Push Pull Legs", where Cycle Days 1 to 3 of Cycle Week 1 are done
    When the Owner skips Cycle Day 4
    Then Home opens on Cycle Week 2
    And the next Cycle Day is Cycle Day 1, "Pull"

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
