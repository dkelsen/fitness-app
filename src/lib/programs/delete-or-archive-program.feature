Feature: A Program with nothing logged against it is deleted, and one with logged data is archived

  @nominal @domain
  Scenario: Undo of a Program delete
    Given the Programs "Push Pull Legs" and "Upper Lower", neither with logged data
    And the Owner deleted "Upper Lower", which wrote 1 change
    When the Owner undoes the delete
    Then the Programs list shows, in this order: "Push Pull Legs", "Upper Lower"
    And the Undo wrote 1 change

  @limit @domain
  Scenario: A Program whose Cycle has started with nothing logged can still be deleted
    Given the Program "Push Pull Legs" with a Cycle running and nothing logged
    When the Owner deletes "Push Pull Legs"
    Then the delete is saved

  @violation @domain
  Scenario: A Program with logged data offers Archive, and can't be deleted
    Given the Program "Push Pull Legs" with logged data
    When the Owner deletes "Push Pull Legs"
    Then "Push Pull Legs" offers Archive
    And the delete is refused: "Push Pull Legs has logged Sets. Archive it instead."

  @nominal @domain
  Scenario: Archiving moves a Program to the Archived list
    Given the Programs "Push Pull Legs" and "Upper Lower", and "Push Pull Legs" has logged data
    When the Owner archives "Push Pull Legs"
    Then the Programs list shows "Upper Lower" and "Archived 1"
    And the Archived list shows "Push Pull Legs", which offers Restore
