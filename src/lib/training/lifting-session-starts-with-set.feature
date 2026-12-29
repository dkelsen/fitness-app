Feature: A Lifting Session exists only while it has at least one logged Set

  @nominal @domain
  Scenario: The first Set starts the Lifting Session
    Given the logging page of Cycle Day 1, "Push", with nothing logged
    When the Owner logs Set 1 of "Cable Fly" at 20 × 12
    Then the Lifting Session "Push" is in progress
    And Cycle Day 1 offers Resume

  @limit @domain
  Scenario: Leaving before the first Set
    Given the logging page of Cycle Day 1, "Push", with nothing logged
    When the Owner leaves
    Then no Lifting Session is in progress
    And Cycle Day 1 offers Start
