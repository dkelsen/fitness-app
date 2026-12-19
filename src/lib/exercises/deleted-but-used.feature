@shared-exercise-server
Feature: A deleted Exercise that something still uses shows as Archived

  @nominal @domain
  Scenario: A deleted Exercise that is used shows as Archived, with only Restore
    Given the library holds:
      | name       | primary Muscle | secondary Muscles | Logged as     |
      | Belt Squat | quads          |                   | weight × reps |
    And the Owner deletes "Belt Squat"
    When "Belt Squat" is used
    Then the list shows, in this order:
      | name       | primary Muscle | secondary Muscles | Logged as     | Archived |
      | Belt Squat | quads          |                   | weight × reps | yes      |
    And "Belt Squat" offers Restore

  @violation @domain
  Scenario: A deleted Exercise that is used keeps its name taken
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And the Owner deletes "Belt Squat"
    And "Belt Squat" is used
    When the Owner adds an Exercise:
      | name              | Belt Squat    |
      | primary Muscle    | quads         |
      | secondary Muscles |               |
      | Logged as         | weight × reps |
    Then the add is refused because the name is taken

  @nominal @domain
  Scenario: Restore brings it back, and it stays when nothing uses it any more
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
    And the Owner deletes "Belt Squat"
    And "Belt Squat" is used
    When the Owner restores "Belt Squat"
    And nothing uses "Belt Squat" any more
    Then the list shows, in this order:
      | name       | Archived |
      | Belt Squat | no       |

  @limit @domain
  Scenario: It is hidden again when nothing uses it any more
    Given the library holds:
      | name       | primary Muscle |
      | Belt Squat | quads          |
      | Hack Squat | quads          |
    And the Owner deletes "Belt Squat"
    And "Belt Squat" is used
    When nothing uses "Belt Squat" any more
    Then the list shows, in this order:
      | name       |
      | Hack Squat |

  @nominal @sync
  Scenario: Deleted on the phone while the laptop uses it offline, it shows Archived on both
    Given the phone and the laptop both have "Belt Squat"
    And the laptop uses "Belt Squat" offline
    When the phone deletes "Belt Squat"
    And both Devices sync
    And the phone learns that "Belt Squat" is used
    Then both Devices show "Belt Squat" as Archived, with only Restore
    And the delete is saved

  @nominal @sync
  Scenario: Restore on the phone brings it back on both Devices
    Given the phone and the laptop both have "Belt Squat"
    And the laptop uses "Belt Squat" offline
    And the phone deletes "Belt Squat"
    And both Devices sync
    And the phone learns that "Belt Squat" is used
    When the phone restores "Belt Squat"
    And both Devices sync
    Then both Devices show "Belt Squat", not Archived

  @limit @sync
  Scenario: Deleted on the phone while nothing uses it, it is hidden on both Devices
    Given the phone and the laptop both have "Belt Squat"
    When the phone deletes "Belt Squat"
    And both Devices sync
    Then neither Device shows "Belt Squat"
