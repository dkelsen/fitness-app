@own-server
Feature: A new Device starts with the starting records, and any real change beats a starting value

  Background:
    Given the app ships the starting Exercises "Barbell Bench Press", not timed, and "Plank", timed

  @nominal @sync
  Scenario: A new Device shows the starting records, and never sends them
    When a new phone syncs
    Then the phone had 0 changes waiting before the sync
    And the phone sent no change
    And the phone shows the Exercises, in this order:
      | record              | name                | timed |
      | Barbell Bench Press | Barbell Bench Press | no    |
      | Plank               | Plank               | yes   |

  @limit @sync
  Scenario: A real change beats a starting value, even one with the earliest clock
    Given the clocks read:
      | phone | 1970-01-01 |
    When the phone names "Plank" "Front Plank"
    Then the phone shows "Plank" as:
      | name  | Front Plank |
      | timed | yes         |

  @nominal @sync
  Scenario: A starting record can be deleted like any record
    When the phone deletes "Barbell Bench Press" and no longer shows it
    Then the phone shows the Exercises, in this order:
      | record | name  | timed |
      | Plank  | Plank | yes   |

  @nominal @sync
  Scenario: An edit of a starting record on one Device shows on the other
    When the phone names "Barbell Bench Press" "Paused Bench Press"
    And the Devices sync in this order: phone, laptop
    Then the laptop shows "Barbell Bench Press" as:
      | name  | Paused Bench Press |
      | timed | no                 |

  @limit @sync
  Scenario: After a rebuild the starting records come back with the real changes on top
    Given the phone runs app v1
    And the phone marks "Plank" as not timed
    When the phone updates to app v2
    Then the phone shows the Exercises, in this order:
      | record              | name                | timed |
      | Barbell Bench Press | Barbell Bench Press | no    |
      | Plank               | Plank               | no    |
