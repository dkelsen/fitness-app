Feature: A Cycle doesn't run while its Program is deleted or Archived, and comes back with the Program unless another Cycle started since

  @nominal @domain
  Scenario: Deleting the Program, then Undo
    Given a running Cycle of "Upper Lower" with nothing logged
    When the Owner deletes "Upper Lower"
    Then Home shows "No Cycle running"
    And after Undo the Cycle of "Upper Lower" runs again

  @nominal @domain
  Scenario: Archiving the Program, then Restore
    Given a running Cycle of "Push Pull Legs" with logged Sets, in Cycle Week 4
    When the Owner archives "Push Pull Legs"
    Then Home shows "No Cycle running"
    And after Restore the Cycle runs again in Cycle Week 4

  @limit @domain
  Scenario: Restore after another Cycle started
    Given the Owner archived "Push Pull Legs" during its Cycle, then started a Cycle of "Upper Lower"
    When the Owner restores "Push Pull Legs"
    Then the Cycle of "Upper Lower" still runs
    And the Cycle of "Push Pull Legs" is recorded as ended early

  @violation @domain
  Scenario: Archive is refused during a Lifting Session
    Given a running Cycle of "Push Pull Legs" with the Lifting Session "Push" in progress
    When the Owner archives "Push Pull Legs"
    Then the archive is refused because "Push" is in progress
