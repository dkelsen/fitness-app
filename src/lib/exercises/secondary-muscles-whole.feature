@shared-exercise-server
Feature: Two offline edits of the secondary Muscles keep the later list whole, never a mix

  @nominal @sync
  Scenario: The later list of secondary Muscles wins on both Devices
    Given the phone at 10:00:00 and the laptop at 10:00:05 both have:
      | name              | Hip Thrust    |
      | primary Muscle    | glutes        |
      | secondary Muscles | hamstrings    |
      | Logged as         | weight × reps |
    When the phone edits "Hip Thrust" offline to:
      | name              | Hip Thrust            |
      | primary Muscle    | glutes                |
      | secondary Muscles | hamstrings, adductors |
      | Logged as         | weight × reps         |
    And the laptop edits "Hip Thrust" offline to:
      | name              | Hip Thrust    |
      | primary Muscle    | glutes        |
      | secondary Muscles | quads         |
      | Logged as         | weight × reps |
    And both Devices sync
    Then both Devices show:
      | name              | Hip Thrust    |
      | primary Muscle    | glutes        |
      | secondary Muscles | quads         |
      | Logged as         | weight × reps |

  @limit @sync
  Scenario: The later list wins even when the earlier list reaches the server last
    Given the phone at 10:00:00 and the laptop at 10:00:05 both have:
      | name              | Hip Thrust    |
      | primary Muscle    | glutes        |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    When the laptop edits "Hip Thrust" offline to:
      | name              | Hip Thrust       |
      | primary Muscle    | glutes           |
      | secondary Muscles | quads, abductors |
      | Logged as         | weight × reps    |
    And the phone edits "Hip Thrust" offline to:
      | name              | Hip Thrust    |
      | primary Muscle    | glutes        |
      | secondary Muscles | hamstrings    |
      | Logged as         | weight × reps |
    And the laptop syncs
    And the phone syncs
    And the laptop syncs
    Then both Devices show:
      | name              | Hip Thrust       |
      | primary Muscle    | glutes           |
      | secondary Muscles | quads, abductors |
      | Logged as         | weight × reps    |

  @nominal @sync
  Scenario: Edits of different fields on two Devices are both kept
    Given the phone at 10:00:00 and the laptop at 10:00:05 both have:
      | name              | Hip Thrust    |
      | primary Muscle    | glutes        |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    When the phone edits "Hip Thrust" offline to:
      | name              | Barbell Hip Thrust |
      | primary Muscle    | glutes             |
      | secondary Muscles |                    |
      | Logged as         | seconds held       |
    And the laptop edits "Hip Thrust" offline to:
      | name              | Hip Thrust    |
      | primary Muscle    | glutes        |
      | secondary Muscles | hamstrings    |
      | Logged as         | weight × reps |
    And both Devices sync
    Then both Devices show:
      | name              | Barbell Hip Thrust |
      | primary Muscle    | glutes             |
      | secondary Muscles | hamstrings         |
      | Logged as         | seconds held       |
