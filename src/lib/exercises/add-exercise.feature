Feature: An added Exercise is stored with its fields, a clean name and each secondary Muscle once

  @nominal @domain
  Scenario: An added Exercise shows in the list with all its fields
    Given an empty library
    When the Owner adds an Exercise:
      | name              | Cable Lateral Raise |
      | primary Muscle    | side-delts          |
      | secondary Muscles | traps               |
      | Logged as         | weight × reps       |
    Then the add is saved
    And the list shows, in this order:
      | name                | primary Muscle | secondary Muscles | Logged as     | Archived |
      | Cable Lateral Raise | side-delts     | traps             | weight × reps | no       |

  @limit @domain
  Scenario: The name is trimmed and runs of spaces become one
    Given an empty library
    When the Owner adds an Exercise:
      | name              | "  Belt \t  Squat  " |
      | primary Muscle    | quads                |
      | secondary Muscles |                      |
      | Logged as         | weight × reps        |
    Then the list shows, in this order:
      | name       |
      | Belt Squat |

  @limit @domain
  Scenario: Each secondary Muscle is stored once
    Given an empty library
    When the Owner adds an Exercise:
      | name              | Belt Squat                |
      | primary Muscle    | quads                     |
      | secondary Muscles | glutes, adductors, glutes |
      | Logged as         | weight × reps             |
    Then the list shows, in this order:
      | name       | secondary Muscles |
      | Belt Squat | glutes, adductors |

  @nominal @domain
  Scenario: A Timed Exercise is stored as seconds held
    Given an empty library
    When the Owner adds an Exercise:
      | name              | Plank        |
      | primary Muscle    | abs          |
      | secondary Muscles |              |
      | Logged as         | seconds held |
    Then the list shows, in this order:
      | name  | Logged as    |
      | Plank | seconds held |
