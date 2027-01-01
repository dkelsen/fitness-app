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

  @nominal @domain
  Scenario: Names that start with a number are all under "#", after the last letter
    Given the library holds:
      | name           | primary Muscle |
      | 45° Calf Raise | calves         |
      | 90° Hip Hold   | glutes         |
      | Leg Press      | quads          |
      | Leg Raise      | abs            |
      | Zercher Squat  | quads          |
    When the list is split by first letter
    Then the letters are:
      | letter | Exercises                    |
      | L      | Leg Press, Leg Raise         |
      | Z      | Zercher Squat                |
      | #      | 45° Calf Raise, 90° Hip Hold |

  @limit @domain
  Scenario: Starting letters with different accents are under the plain letter
    Given the library holds:
      | name | primary Muscle |
      | Ac   | abs            |
      | Åb   | abs            |
      | Ab   | abs            |
    When the list is split by first letter
    Then the letters are:
      | letter | Exercises  |
      | A      | Ab, Åb, Ac |
