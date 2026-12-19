@shared-server
Feature: The sync status counts the changes waiting on this Device and keeps the time of the last sync

  @nominal @sync
  Scenario: The status counts the changes waiting, and none after a sync, with the time of that sync
    Given the clocks read:
      | phone | 10:00:00 |
    And the phone syncs by itself
    And the Devices sync in this order: phone
    And the phone's sync status is:
      | state          | idle     |
      | waiting        | 0        |
      | last synced at | 10:00:00 |
    And the phone adds "One", "Two" and deletes "One"
    And the phone's sync status is:
      | state          | idle     |
      | waiting        | 3        |
      | last synced at | 10:00:00 |
    And the clocks read:
      | phone | 10:16:40 |
    When the Devices sync in this order: phone
    Then the phone's sync status is:
      | state          | idle     |
      | waiting        | 0        |
      | last synced at | 10:16:40 |

  @nominal @sync
  Scenario: While a sync runs, the status says syncing, with the changes still waiting
    Given the clocks read:
      | phone | 10:00:00 |
    And the phone's next answer is held back
    And the phone syncs by itself
    And the phone adds "On its way"
    When the phone starts a sync
    Then the phone's sync status is:
      | state          | syncing |
      | waiting        | 1       |
      | last synced at | never   |
      | pulled         | 0       |
    And once the answer comes, the phone's sync status is:
      | state          | idle     |
      | waiting        | 0        |
      | last synced at | 10:00:00 |

  @violation @sync
  Scenario: When the server refuses a batch with 400, the status shows an error and keeps the count and the last sync
    Given the clocks read:
      | phone | 10:00:00 |
    And the phone syncs by itself
    And the Devices sync in this order: phone
    When the phone adds a change with a value of 66,560 characters, and "A good change in the same batch"
    And the Devices sync in this order: phone
    Then the phone's sync status is:
      | state          | error    |
      | waiting        | 2        |
      | last synced at | 10:00:00 |

  @violation @sync
  Scenario: After a 401 the status asks to sign in, and keeps the count and the last sync
    Given the clocks read:
      | phone | 10:00:00 |
    And the phone syncs by itself
    And the Devices sync in this order: phone
    And the phone adds "One"
    And the phone adds "Two"
    When the phone has no Auth Session
    And the Devices sync in this order: phone
    Then the phone's sync status is:
      | state          | sign-in  |
      | waiting        | 2        |
      | last synced at | 10:00:00 |

  @violation @sync
  Scenario: After a network error the status says offline, and keeps the count and the last sync
    Given the clocks read:
      | phone | 10:00:00 |
    And the phone syncs by itself
    And the Devices sync in this order: phone
    And the phone adds "Written with no signal"
    When the phone gets a network error from the server
    And the Devices sync in this order: phone
    Then the phone's sync status is:
      | state          | offline  |
      | waiting        | 1        |
      | last synced at | 10:00:00 |

  @nominal @sync
  Scenario: Each Device counts only its own waiting changes, and none once both synced
    Given the clocks read:
      | phone  | 10:00:00 |
      | laptop | 11:06:40 |
    And the phone syncs by itself
    And the laptop syncs by itself
    And the launch syncs have finished
    And the phone adds "From the phone"
    And the laptop adds "From the laptop"
    And the laptop adds "Also from the laptop"
    And the phone's sync status counts 1 change waiting
    And the laptop's sync status counts 2 changes waiting
    When the Devices sync in this order: phone, laptop, phone
    Then the phone's sync status is:
      | state          | idle     |
      | waiting        | 0        |
      | last synced at | 10:00:00 |
    And the laptop's sync status is:
      | state          | idle     |
      | waiting        | 0        |
      | last synced at | 11:06:40 |

  @nominal @domain
  Scenario: During a catch-up the status counts the changes pulled so far, and stops counting after it
    Given a server that answers 3 pages of 4 changes, and holds back page 3
    When the app launches on a Device that syncs with it
    Then while page 3 is held back, the status says syncing, with 8 changes pulled
    And the status said syncing with 4 and with 8 changes pulled
    And once page 3 comes, the status is idle, with no count of changes pulled
