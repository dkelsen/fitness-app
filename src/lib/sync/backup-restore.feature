@server-per-scenario @slow
Feature: After a backup restore, the Devices send back what the restore dropped

  @nominal @sync
  Scenario: The Devices send back what the restore dropped, and every Device ends with the same Exercises
    Given the phone has "Bench Press", not timed, synced to the laptop
    And the server is backed up
    And the phone adds "Squat"
    And the Devices sync in this order: phone
    And the laptop adds "Plank", timed
    And the Devices sync in this order: laptop
    And the server is restored from the backup
    And the tablet adds "Row"
    And the Devices sync in this order: tablet
    When the Devices sync in this order: phone, laptop, phone
    Then the phone, the laptop and a new Device show the Exercises, in this order:
      | record      | name        | timed |
      | Bench Press | Bench Press | no    |
      | Squat       | Squat       |       |
      | Plank       | Plank       | yes   |
      | Row         | Row         |       |

  @nominal @sync
  Scenario: The sync that sees a new restore number sends the whole log again once, from the start
    Given the phone adds "Bench Press"
    And the laptop adds "Squat"
    And the Devices sync in this order: laptop, phone
    And the server is backed up
    And the server is restored from the backup
    When the Devices sync in this order: phone, phone
    Then the phone's requests asked for the changes since 0, the end of answer 1, 0 and the end of answer 3
    And the phone's request 2 sent no changes
    And the phone's request 3 sent again the log of answer 1, which holds "Bench Press" and "Squat"
    And the phone's request 4 sent no changes

  @limit @sync
  Scenario: A new restore number deletes nothing on a Device, even when sending again fails
    Given the server is backed up
    And the phone adds "Bench Press", timed
    And the phone adds "Squat"
    And the phone deletes "Squat" and no longer shows it
    And the Devices sync in this order: phone
    And the server is restored from the backup
    And the phone adds "Plank"
    And the phone can reach the server for only 1 more request
    When the phone tries to sync
    Then the sync failed with "Offline"
    And the phone shows the Exercises, in this order:
      | record      | name        | timed |
      | Bench Press | Bench Press | yes   |
      | Plank       | Plank       |       |
    And after the phone reaches the server again and syncs, the phone and a new Device show the Exercises, in this order:
      | record      | name        | timed |
      | Bench Press | Bench Press | yes   |
      | Plank       | Plank       |       |

  @limit @sync
  Scenario: A log of more than 500 changes is sent again in requests of at most 500, in one sync
    Given a new server
    And a new phone syncs
    And the server is backed up
    And the phone writes 120 records of 10 fields, "lost"
    And the Devices sync in this order: phone
    And the server is restored from the backup
    And the phone's requests are counted from here
    When the Devices sync in this order: phone
    Then the phone's requests carried 0, 500, 500, 200 changes
    And the phone's request 2 asked for the changes since 0
    And the last answer to the phone says there is no more
    And a new Device shows all 120 "lost" records

  @limit @sync
  Scenario: Changes that an earlier round sent are sent again in the same sync, when the restore comes between rounds
    Given a new server
    And the phone writes 60 records of 10 fields, "before"
    And the Devices sync in this order: phone
    And the server is backed up
    And the phone writes 120 records of 10 fields, "after"
    And the server will be restored from the backup right after it answers the phone's next request
    When the Devices sync in this order: phone
    Then a new Device shows all 60 "before" records
    And a new Device shows all 120 "after" records
