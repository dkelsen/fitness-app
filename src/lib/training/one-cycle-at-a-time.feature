Feature: Only one Cycle runs at a time, and the old one ends when the new one starts

  @nominal @domain
  Scenario: Starting another Program's Cycle ends the running one
    Given a running Cycle of "Push Pull Legs" in Cycle Week 4
    When the Owner starts a Cycle of "Upper Lower" with 8 Cycle Weeks
    Then Home shows "Upper Lower" with 8 Cycle Weeks
    And the Cycle of "Push Pull Legs" is recorded as ended early in Cycle Week 4

  @violation @domain
  Scenario: No new Cycle during a Lifting Session
    Given a running Cycle of "Push Pull Legs" with the Lifting Session "Push" in progress
    When the Owner starts a Cycle of "Upper Lower" with 8 Cycle Weeks
    Then the start is refused because "Push" is in progress
    And the Cycle of "Push Pull Legs" still runs
