Feature: An Archived Program can only be restored or duplicated

  @nominal @domain
  Scenario: Restore brings it back to its place in the Programs list
    Given the Programs "Push Pull Legs", "Old Split" and "Upper Lower", in this order, with "Old Split" Archived
    When the Owner restores "Old Split"
    Then the Programs list shows, in this order: "Push Pull Legs", "Old Split", "Upper Lower"
    And "Old Split" is not Archived, and its changes are no longer refused
