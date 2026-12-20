Feature: A new Device starts with the starter Exercises, which are not Added by you

  @nominal @domain
  Scenario: A new Device lists the starter Exercises
    Given a new Device with the starter Exercises
    When the Owner opens the All page
    Then the page holds 215 Exercises, among them:
      | name                | primary Muscle | secondary Muscles     | Logged as     | Archived |
      | Barbell Bench Press | chest          | front-delts, triceps  | weight × reps | no       |
      | Plank               | abs            |                       | seconds held  | no       |

  @nominal @domain
  Scenario: Added by you leaves out the starter Exercises and holds the Owner's own
    Given a new Device with the starter Exercises
    And the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    When the Owner opens the Added by you page
    Then the page lists "Belt Squat"

  @violation @domain
  Scenario: A starter Exercise's name is taken
    Given a new Device with the starter Exercises
    When the Owner adds an Exercise:
      | name              | plank        |
      | primary Muscle    | abs          |
      | secondary Muscles |              |
      | Logged as         | seconds held |
    Then the add is refused because the name is taken
