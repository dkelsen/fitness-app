Feature: Two Exercises never have the same name, ignoring case and extra spaces

  @violation @domain
  Scenario Outline: Adding a name that another Exercise has is refused, in any case and with extra spaces
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner adds an Exercise:
      | name              | <name>        |
      | primary Muscle    | glutes        |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the add is refused because the name is taken
    And the list shows, in this order:
      | name       | primary Muscle |
      | Belt Squat | quads          |

    Examples:
      | name               |
      | Belt Squat         |
      | belt squat         |
      | "  BELT   squat "  |

  @violation @domain
  Scenario: The name of an Archived Exercise is taken
    Given the library holds:
      | name       | primary Muscle | Archived |
      | Belt Squat | quads          | yes      |
    And nothing uses "Belt Squat" any more
    When the Owner adds an Exercise:
      | name              | Belt Squat    |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the add is refused because the name is taken

  @limit @domain
  Scenario: The name of a deleted Exercise is free again
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And the Owner deletes "Belt Squat"
    When the Owner adds an Exercise:
      | name              | Belt Squat    |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the add is saved

  @limit @domain
  Scenario: A name that only contains another name is free
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner adds an Exercise:
      | name              | Belt Squat Hold |
      | primary Muscle    | quads           |
      | secondary Muscles |                 |
      | Logged as         | weight × reps   |
    Then the add is saved

  @violation @domain
  Scenario Outline: Renaming to a name that another Exercise has is refused, in any case and with extra spaces
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
      | Pec Deck   | chest          |
    When the Owner edits "Belt Squat" to:
      | name              | <name>        |
      | primary Muscle    | glutes        |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the edit is refused because the name is taken
    And the list shows, in this order:
      | name       | primary Muscle |
      | Belt Squat | quads          |
      | Pec Deck   | chest          |

    Examples:
      | name             |
      | Pec Deck         |
      | pec deck         |
      | "  PEC   deck "  |

  @limit @domain
  Scenario Outline: An Exercise can keep its own name in another case
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner edits "Belt Squat" to:
      | name              | <name>        |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the edit is saved
    And the list shows, in this order:
      | name     |
      | <stored> |

    Examples:
      | name             | stored     |
      | Belt Squat       | Belt Squat |
      | BELT squat       | BELT squat |
      | " belt  Squat "  | belt Squat |
