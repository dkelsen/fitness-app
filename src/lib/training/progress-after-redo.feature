Feature: When a Cycle Day is redone, Progress shows only the last finished try

  @nominal @domain
  Scenario: The redo replaces the whole first try
    Given the Owner finished Cycle Day 1 on 28 December with Bench Press 52.5 × 8 and Cable Fly 20 × 12
    And the Owner redid Cycle Day 1 on 29 December with only Bench Press 50 × 8
    When the Owner opens Progress
    Then Bench Press shows only 29 December, with 50 × 8 as Latest and Best
    And Cable Fly is not in the list

  @limit @domain
  Scenario: The first try counts until the redo is finished
    Given the Owner finished Cycle Day 1 on 28 December with Bench Press 52.5 × 8
    And the Owner is redoing Cycle Day 1 and logged Bench Press 50 × 8
    When the Owner opens the Progress of Bench Press
    Then it shows only 28 December, with 52.5 × 8
