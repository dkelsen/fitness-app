Feature: The list is split under the upper-case first letter of each name

  @nominal @domain
  Scenario: Exercises are grouped under the upper-case first letter, in list order
    Given the library holds:
      | name         | primary Muscle |
      | Arnold Press | front-delts    |
      | ab Wheel     | abs            |
      | Bench Press  | chest          |
      | Calf Raise   | calves         |
    When the list is split by first letter
    Then the letters are:
      | letter | Exercises              |
      | A      | ab Wheel, Arnold Press |
      | B      | Bench Press            |
      | C      | Calf Raise             |

  @limit @domain
  Scenario: No Exercises give no letters
    Given an empty library
    When the list is split by first letter
    Then there are no letters
