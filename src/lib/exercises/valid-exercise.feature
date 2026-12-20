Feature: An Exercise has a name and a primary Muscle, and its Muscles come from the list

  @violation @domain
  Scenario Outline: Adding an Exercise that breaks the rule is refused, and nothing is stored
    Given an empty library
    When the Owner adds an Exercise:
      | name              | <name>        |
      | primary Muscle    | <primary>     |
      | secondary Muscles | <secondary>   |
      | Logged as         | weight × reps |
    Then the add is refused: "<problem>"
    And the list is empty

    Examples:
      | name       | primary | secondary     | problem                                              |
      | "   "      | quads   |               | Name the Exercise.                                   |
      | Belt Squat |         |               | Pick a primary Muscle.                               |
      | Belt Squat | quads   | glutes, quads | The primary Muscle can't also be a secondary Muscle. |
      | Belt Squat | neck    |               | Pick a primary Muscle.                               |
      | Belt Squat | quads   | glutes, neck  | Pick secondary Muscles from the list.                |

  @violation @domain
  Scenario Outline: Editing an Exercise so that it breaks the rule is refused, and nothing changes
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner edits "Belt Squat" to:
      | name              | <name>        |
      | primary Muscle    | <primary>     |
      | secondary Muscles | <secondary>   |
      | Logged as         | weight × reps |
    Then the edit is refused: "<problem>"
    And the list shows, in this order:
      | name       | primary Muscle |
      | Belt Squat | quads          |

    Examples:
      | name       | primary | secondary | problem                                              |
      | "   "      | quads   |           | Name the Exercise.                                   |
      | Hack Squat |         |           | Pick a primary Muscle.                               |
      | Hack Squat | glutes  | glutes    | The primary Muscle can't also be a secondary Muscle. |
      | Hack Squat | quads   | neck      | Pick secondary Muscles from the list.                |
