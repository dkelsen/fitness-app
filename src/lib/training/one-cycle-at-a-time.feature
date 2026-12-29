Feature: Only one Cycle runs at a time, and the old one ends when the new one starts

  @nominal @domain
  Scenario: Starting another Program's Cycle ends the running one
    Given a running Cycle of "Push Pull Legs" in Cycle Week 4
    When the Owner starts a Cycle of "Upper Lower" with 8 Cycle Weeks
    Then Home shows "Upper Lower" with 8 Cycle Weeks
    And the Cycle of "Push Pull Legs" is recorded as ended early in Cycle Week 4
