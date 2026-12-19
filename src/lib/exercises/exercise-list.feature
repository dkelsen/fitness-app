Feature: The list shows the Exercises A–Z, ignoring case, and reads any synced values safely

  @nominal @domain
  Scenario: The list is A–Z by name, ignoring case
    Given an empty library
    When "dumbbell Curl", "Cable Fly", "Barbell Row" and "Dumbbell Bench Press" are added in this order
    Then the list shows, in this order:
      | name                 |
      | Barbell Row          |
      | Cable Fly            |
      | Dumbbell Bench Press |
      | dumbbell Curl        |

  @limit @domain
  Scenario: Missing or unknown synced values show safely
    Given an empty library
    When a synced record arrives for the first Exercise:
      """
      { "name": 42, "primaryMuscle": "neck", "secondaryMuscles": ["glutes", "neck"], "timed": "yes", "archived": true }
      """
    And a synced record arrives for the second Exercise:
      """
      { "timed": false }
      """
    Then the list shows, in this order:
      | Exercise | name | primary Muscle | secondary Muscles | Logged as     | Archived |
      | second   |      |                |                   | weight × reps | no       |
      | first    |      |                | glutes            | weight × reps | yes      |

  @limit @domain
  Scenario: Synced Exercises with no name yet keep a fixed order
    Given an empty library
    When a synced record arrives for the first Exercise:
      """
      { "timed": true }
      """
    And a synced record arrives for the second Exercise:
      """
      { "timed": true }
      """
    Then the list shows, in this order:
      | Exercise | name |
      | second   |      |
      | first    |      |

  @nominal @domain
  Scenario: One Exercise is found by its id, and an unknown id finds nothing
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner looks up "Belt Squat" and an unknown id
    Then the look-up finds "Belt Squat" and nothing

  @nominal @domain
  Scenario: The live list shows an added Exercise
    Given an empty library
    And the Owner watches the live list
    When the Owner adds an Exercise:
      | name              | Belt Squat    |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the live list showed no Exercises and then "Belt Squat"
