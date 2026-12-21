Feature: Each Exercise has one item action, which acts at once and can be undone

  @nominal @domain
  Scenario: An Exercise that nothing uses is deleted at once by its item action
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner uses the item action of "Belt Squat"
    Then the item action Delete ran, marked as dangerous
    And the snackbar says "Belt Squat deleted"
    And the list is empty

  @nominal @domain
  Scenario: Undo brings a deleted Exercise back
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And the Owner uses the item action of "Belt Squat"
    When the Owner presses Undo in the snackbar
    Then the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @nominal @domain
  Scenario: An Exercise that something uses is archived at once by its item action
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And "Belt Squat" is used
    When the Owner uses the item action of "Belt Squat"
    Then the item action Archive ran, not marked as dangerous
    And the snackbar says "Belt Squat archived"
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |

  @nominal @domain
  Scenario: Undo restores an archived Exercise
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And "Belt Squat" is used
    And the Owner uses the item action of "Belt Squat"
    When the Owner presses Undo in the snackbar
    Then the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @nominal @domain
  Scenario: An Archived Exercise is restored at once by its item action
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    When the Owner uses the item action of "Belt Squat"
    Then the item action Restore ran, not marked as dangerous
    And the snackbar says "Belt Squat restored"
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @nominal @domain
  Scenario: Undo archives a restored Exercise again
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    And the Owner uses the item action of "Belt Squat"
    When the Owner presses Undo in the snackbar
    Then the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |

  @violation @domain
  Scenario: An item action that no longer fits says why, and the Exercise stays
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And the Owner opened the item action of "Belt Squat"
    And "Belt Squat" is used
    When the Owner runs that item action
    Then the item action did not run
    And a "Couldn't delete" dialog says "Something refers to this Exercise, so it can be archived but not deleted.", and no snackbar
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @limit @domain
  Scenario: Undo archives a restored Exercise again when nothing uses it any more
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    And nothing uses "Belt Squat" any more
    And the Owner uses the item action of "Belt Squat"
    When the Owner presses Undo in the snackbar
    Then the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |
    And the Undo reported no problem

  @violation @domain
  Scenario: An Undo that no longer fits says why
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And "Belt Squat" is used
    And the Owner uses the item action of "Belt Squat"
    And the Owner restores "Belt Squat"
    When the Owner presses Undo in the snackbar
    Then a "Couldn't undo" dialog says "This Exercise is not Archived.", and no snackbar
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |
