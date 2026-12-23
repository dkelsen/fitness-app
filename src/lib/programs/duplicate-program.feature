Feature: Duplicate copies a Program and everything in it as "<name> (copy)", right under the original

  @nominal @domain
  Scenario: Duplicating "Push Pull Legs"
    Given the Programs "Push Pull Legs" and "Upper Lower"
    And "Push Pull Legs" has the Workout Days "Push", "Pull", "Legs", with 6 Prescriptions each and one Superset in "Push"
    When the Owner duplicates "Push Pull Legs"
    Then the Programs list shows, in this order: "Push Pull Legs", "Push Pull Legs (copy)", "Upper Lower"
    And "Push Pull Legs (copy)" has the same Workout Days, Prescriptions, Prescription Notes and labels

  @limit @domain
  Scenario: The copy of an Archived Program with logged data is neither Archived nor used
    Given the Program "Old Split" has logged data and is Archived
    When the Owner duplicates "Old Split"
    Then "Old Split (copy)" is not Archived
    And "Old Split (copy)" offers Delete

  @limit @domain
  Scenario: A second copy is "(copy 2)", right under the original
    Given the Programs "Push Pull Legs" and "Push Pull Legs (copy)"
    When the Owner duplicates "Push Pull Legs"
    Then the Programs list shows, in this order: "Push Pull Legs", "Push Pull Legs (copy 2)", "Push Pull Legs (copy)"

  @limit @domain
  Scenario: Editing the copy leaves the original as it was
    Given "Push Pull Legs" and its copy "Push Pull Legs (copy)"
    When the Owner renames "Push" in the copy to "Push A"
    Then "Push Pull Legs" still has the Workout Day "Push"
