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

  @limit @domain
  Scenario: Clearing the only Set
    Given the Lifting Session "Push" in progress with only Set 1 of "Cable Fly" logged
    When the Owner clears Set 1 of "Cable Fly"
    Then no Lifting Session is in progress
    And after Undo the Lifting Session "Push" is in progress with "20 × 12"

  @limit @domain
  Scenario: Logging again days after the only Set was cleared
    Given the Owner logged and cleared the only Set of Cycle Day 1, "Push", on Monday, and finished Cycle Day 2, "Pull", on Tuesday
    When the Owner logs Set 1 of "Cable Fly" on Cycle Day 1 on Wednesday
    Then the Lifting Session "Push" is in progress
