@shared-server
Feature: A delete on one Device deletes the record on every Device

  @nominal @sync
  Scenario: The phone no longer shows what the laptop deleted, and keeps the rest
    Given the phone has "Hip Thrust", not timed, synced to the laptop
    And the phone has "Squat", not timed, synced to the laptop
    And the laptop deletes "Hip Thrust" and no longer shows it
    When the Devices sync in this order: laptop, phone
    Then the phone does not show "Hip Thrust"
    And the phone shows "Squat" as:
      | name  | Squat |
      | timed | no    |

  @nominal @sync
  Scenario: A record brought back shows again on the other Device, and the log keeps the delete and the undo
    Given the phone adds "Hip Thrust"
    And the phone deletes "Hip Thrust" and no longer shows it
    And the Devices sync in this order: phone, laptop
    And the laptop does not show "Hip Thrust"
    When the phone brings back "Hip Thrust"
    And the Devices sync in this order: phone, laptop
    Then both Devices show "Hip Thrust" as:
      | name    | Hip Thrust |
      | deleted | no         |
    And the laptop pulled these changes to "Hip Thrust", in this order:
      | field   | value        |
      | name    | "Hip Thrust" |
      | deleted | true         |
      | deleted | false        |

  @limit @sync
  Scenario: A record deleted on one Device stays deleted when the other Device edited it later, offline
    Given the clocks read:
      | phone  | 10:00:00 |
      | laptop | 10:01:00 |
    And the phone has "Bench", not timed, synced to the laptop
    When the phone deletes "Bench" and no longer shows it
    And the laptop names "Bench" "Bench Press"
    And the Devices sync in this order: laptop, phone, laptop
    Then the phone does not show "Bench"
    And the laptop does not show "Bench"
