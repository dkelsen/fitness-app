Feature: Logged as can't change once the Exercise has logged Sets

  @violation @domain
  Scenario: Logged as can't change when the Exercise has logged Sets, and nothing changes
    Given the library holds:
      | name       | primary Muscle | Logged as     |
      | Belt Squat | quads          | weight × reps |
    And "Belt Squat" has logged Sets
    When the Owner edits "Belt Squat" to:
      | name              | Hack Squat   |
      | primary Muscle    | quads        |
      | secondary Muscles |              |
      | Logged as         | seconds held |
    Then the edit is refused: "Logged as can't change: this Exercise has logged Sets."
    And "Belt Squat" counts as having logged Sets
    And the list shows, in this order:
      | name       | Logged as     |
      | Belt Squat | weight × reps |

  @nominal @domain
  Scenario: The rest can change when Logged as stays the same
    Given the library holds:
      | name       | primary Muscle | Logged as     |
      | Belt Squat | quads          | weight × reps |
    And "Belt Squat" has logged Sets
    When the Owner edits "Belt Squat" to:
      | name              | Hack Squat    |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the edit is saved
    And the list shows, in this order:
      | name       | Logged as     |
      | Hack Squat | weight × reps |

  @limit @domain
  Scenario: Logged as can change when only another Exercise has logged Sets
    Given the library holds:
      | name       | primary Muscle | Logged as     |
      | Belt Squat | quads          | weight × reps |
      | Hack Squat | quads          | weight × reps |
    And "Hack Squat" has logged Sets
    When the Owner edits "Belt Squat" to:
      | name              | Belt Squat   |
      | primary Muscle    | quads        |
      | secondary Muscles |              |
      | Logged as         | seconds held |
    Then the edit is saved
    And the list shows, in this order:
      | name       | Logged as     |
      | Belt Squat | seconds held  |
      | Hack Squat | weight × reps |
    And "Belt Squat" counts as having no logged Sets

  @limit @domain
  Scenario: Until Workouts exist, no Exercise has logged Sets, so Logged as can always change
    Given the app's library, where nothing uses an Exercise yet
    And the library holds:
      | name       | primary Muscle | Logged as     |
      | Belt Squat | quads          | weight × reps |
    When the Owner edits "Belt Squat" to:
      | name              | Belt Squat   |
      | primary Muscle    | quads        |
      | secondary Muscles |              |
      | Logged as         | seconds held |
    Then the edit is saved
    And "Belt Squat" counts as having no logged Sets
