@own-server
Feature: A Device that finds a new change log on the server starts again only when a fresh start is allowed

  @nominal @sync
  Scenario: With a fresh start allowed, the phone drops the synced data, pulls from the start, and then sends what was waiting
    Given a new server that allows a fresh start
    And the phone adds "Bench Press"
    And the Devices sync in this order: phone
    And the laptop adds "Squat"
    And the Devices sync in this order: laptop, phone
    And the server starts a new change log
    And the phone adds "Plank"
    When the Devices sync in this order: phone
    Then of "Bench Press", "Squat" and "Plank", the phone shows only "Plank"
    And the phone's last request asked for the changes since 0, and sent only "Plank"
    And the last answer to the phone says there is no more
    And of "Bench Press", "Squat" and "Plank", a new Device shows only "Plank"
    And when the phone syncs again, its last request sends no changes

  @violation @sync
  Scenario: Without a fresh start, sync stops with an error and deletes nothing
    Given a new server
    And the clocks read:
      | phone | 10:00:00 |
    And the phone syncs by itself
    And the phone adds "Bench Press"
    And the Devices sync in this order: phone
    And the server starts a new change log
    And the phone adds "Plank"
    When the Devices sync in this order: phone, phone
    Then the phone's sync status is:
      | state          | error    |
      | waiting        | 1        |
      | last synced at | 10:00:00 |
    And the phone shows the Exercises, in this order:
      | record      | name        |
      | Bench Press | Bench Press |
      | Plank       | Plank       |
    And since the new change log, the phone's requests asked twice for the changes since the end it had before

  @violation @sync
  Scenario: Without a fresh start, no change goes into the new log, on the sync that finds it or later
    Given a new server
    And the phone syncs by itself
    And the phone adds "Bench Press"
    And the Devices sync in this order: phone
    And the server starts a new change log
    And the phone adds "Plank"
    When the Devices sync in this order: phone
    And the phone adds "Row, written after the stop"
    And the Devices sync in this order: phone
    Then a new Device shows no Exercises
