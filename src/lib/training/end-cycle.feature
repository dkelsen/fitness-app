Feature: The Owner can end a running Cycle early, but not during a Lifting Session

  @nominal @domain
  Scenario: Ending a Cycle in Cycle Week 4
    Given a running Cycle of "Push Pull Legs" with 10 Cycle Weeks, in Cycle Week 4
    When the Owner ends the Cycle
    Then Home shows "No Cycle running"
    And the Cycle is recorded as ended early in Cycle Week 4
    And the shape of "Push Pull Legs" can change again
