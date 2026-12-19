Feature: An edit changes only what the Owner changed

  @nominal @domain
  Scenario: An edit changes the name, the Muscles and Logged as
    Given the library holds:
      | name       | primary Muscle | secondary Muscles | Logged as     |
      | Belt Squat | quads          | glutes            | weight × reps |
    When the Owner edits "Belt Squat" to:
      | name              | "  Hack   Squat " |
      | primary Muscle    | glutes            |
      | secondary Muscles | quads, adductors  |
      | Logged as         | seconds held      |
    Then the edit is saved
    And the list shows, in this order:
      | name       | primary Muscle | secondary Muscles | Logged as    | Archived |
      | Hack Squat | glutes         | quads, adductors  | seconds held | no       |

  @violation @domain
  Scenario: An Exercise that was deleted while it was open can't be saved
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
      | Hack Squat | quads          |
      | Leg Press  | quads          |
    And the Owner opens "Belt Squat" to edit it
    And "Belt Squat" is deleted on this Device
    When the Owner saves the open Exercise with the name "Hack Squat"
    Then the edit is refused: "This Exercise is not on this Device."
    And the list shows, in this order:
      | name       |
      | Hack Squat |
      | Leg Press  |

  @limit @domain
  Scenario Outline: An edit sends only the changed fields to sync
    Given the library holds:
      | name       | primary Muscle | secondary Muscles | Logged as     |
      | Belt Squat | quads          | glutes, adductors | weight × reps |
    When the Owner edits "Belt Squat" to:
      | name              | <name>      |
      | primary Muscle    | <primary>   |
      | secondary Muscles | <secondary> |
      | Logged as         | <logged as> |
    Then the edit is saved
    And the edit adds <sent> changes to sync

    Examples:
      | name            | primary    | secondary         | logged as     | sent |
      | Belt Squat      | quads      | glutes, adductors | weight × reps | 0    |
      | " Belt  Squat " | quads      | glutes, adductors | weight × reps | 0    |
      | Belt Squat      | quads      | adductors, glutes | weight × reps | 0    |
      | Hack Squat      | quads      | glutes, adductors | weight × reps | 1    |
      | Belt Squat      | hamstrings | glutes, adductors | weight × reps | 1    |
      | Belt Squat      | quads      | glutes            | weight × reps | 1    |
      | Belt Squat      | quads      | glutes, abductors | weight × reps | 1    |
      | Belt Squat      | quads      | glutes, adductors | seconds held  | 1    |
      | Hack Squat      | quads      | glutes, adductors | seconds held  | 2    |
