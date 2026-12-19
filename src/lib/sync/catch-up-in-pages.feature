@own-server @slow
Feature: A new Device catches up on the log in pages of 1000 changes

  Background:
    Given the server log holds 3,500 changes: 350 records of 10 fields, "logged"

  @nominal @sync
  Scenario: A new Device catches up on 3,500 changes in pages
    When the Devices sync in this order: laptop
    Then the answers to the laptop carried 1000, 1000, 1000, 500 changes
    And the answers to the laptop said there is more: yes, yes, yes, no
    And the laptop's requests asked first for the changes since 0, and then since the end of the answer before
    And the laptop shows all 350 "logged" records

  @limit @sync
  Scenario: A catch-up stopped part way goes on from where it stopped
    Given the laptop's connection drops on its request 3
    And the laptop tries to sync, which fails with "The connection dropped" before it has all 350 "logged" records
    When the Devices sync in this order: laptop
    Then the laptop got 2 answers before the stop, the second ending later than the first
    And the laptop's request 3 asked for the changes since the end of answer 2
    And the laptop shows all 350 "logged" records

  @nominal @sync
  Scenario: A Device counts the changes pulled so far during a catch-up, and stops counting after it
    Given the laptop watches its count of pulled changes
    When the Devices sync in this order: laptop
    Then the laptop's count of pulled changes went: none, 0, 1000, 2000, 3000, 3500, none

  @limit @sync
  Scenario: The count stops when a catch-up stops part way
    Given the laptop's connection drops on its request 2
    And the laptop watches its count of pulled changes
    When the laptop tries to sync
    And the Devices sync in this order: laptop
    Then the sync failed with "The connection dropped"
    And the laptop's count of pulled changes went: none, 0, 1000, none, 0, 1000, 2000, 2500, none

  @limit @sync
  Scenario: A new Device with a large outbox sends each waiting change once while it catches up
    Given the laptop writes 60 records of 10 fields, "waiting"
    When the Devices sync in this order: laptop
    Then the laptop's requests carried 500, 100, 0, 0, 0 changes
    And the laptop sent 600 different changes
    And the laptop shows all 350 "logged" records
    And a new Device shows all 60 "waiting" records
