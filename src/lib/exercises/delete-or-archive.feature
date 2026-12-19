Feature: An Exercise that nothing uses is deleted, and one that something uses is archived

  @nominal @domain
  Scenario: An Exercise that nothing uses offers Delete, and Delete removes it
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
      | Hack Squat | quads          |
    When the Owner deletes "Belt Squat"
    Then "Belt Squat" offered Delete before the delete
    And the delete is saved
    And the list shows, in this order:
      | name       |
      | Hack Squat |

  @limit @domain
  Scenario: Deleting an Exercise that is not on this Device yet just works
    Given an empty library
    When the Owner deletes an Exercise that is not on this Device yet
    Then the delete is saved
    And the list is empty

  @violation @domain
  Scenario: An Exercise that something uses offers Archive, and can't be deleted
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And "Belt Squat" is used
    When the Owner deletes "Belt Squat"
    Then "Belt Squat" offers Archive
    And the delete is refused: "Something refers to this Exercise, so it can be archived but not deleted."
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @nominal @domain
  Scenario: An archived Exercise is still shown, Archived, and offers only Restore
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And "Belt Squat" is used
    When the Owner archives "Belt Squat"
    Then the archive is saved
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |
    And "Belt Squat" offers Restore

  @violation @domain
  Scenario: An archived Exercise can't be deleted
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    When the Owner deletes "Belt Squat"
    Then the delete is refused: "This Exercise is archived. Restore it first."
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |

  @violation @domain
  Scenario: An Exercise that nothing uses can't be archived
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner archives "Belt Squat"
    Then the archive is refused: "Nothing refers to this Exercise, so delete it instead."
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @limit @domain
  Scenario: An archived Exercise stays archived when nothing uses it any more
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    When nothing uses "Belt Squat" any more
    Then the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |
    And "Belt Squat" offers Restore

  @limit @domain
  Scenario: An archived Exercise that nothing uses any more still can't be deleted
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    And nothing uses "Belt Squat" any more
    When the Owner deletes "Belt Squat"
    Then the delete is refused: "This Exercise is archived. Restore it first."
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |

  @nominal @domain
  Scenario: Restore brings an archived Exercise back
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    When the Owner restores "Belt Squat"
    Then the restore is saved
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |
    And "Belt Squat" offers Archive

  @limit @domain
  Scenario: Restore also undoes a delete
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And the Owner deletes "Belt Squat"
    When the Owner restores "Belt Squat"
    Then the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @violation @domain
  Scenario: An Exercise that is not archived can't be restored, and nothing is written
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner restores "Belt Squat"
    Then the restore is refused: "This Exercise is not archived."
    And nothing is written

  @violation @domain
  Scenario: An archived Exercise can't be edited
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    When the Owner edits "Belt Squat" to:
      | name              | Hack Squat    |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the edit is refused: "This Exercise is archived. Restore it first."
    And the list shows, in this order:
      | name       | Archived |
      | Belt Squat | yes      |

  @limit @domain
  Scenario: Until Workouts exist, nothing uses an Exercise, so each offers Delete
    Given the app's library, where nothing uses an Exercise yet
    When the Owner adds an Exercise:
      | name              | Belt Squat    |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the add is saved
    And "Belt Squat" offers Delete
    And nothing uses "Belt Squat"
