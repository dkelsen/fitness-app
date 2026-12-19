@shared-server @slow
Feature: A Device sends at most 500 changes and 400 KB in one request

  @limit @sync
  Scenario: An outbox of more than 500 changes goes in several requests
    Given the phone writes 120 records of 10 fields, "outbox"
    When the Devices sync in this order: phone, laptop
    Then the phone's requests carried 500, 500, 200 changes
    And the laptop shows all 120 "outbox" records
    And when the phone syncs again, its last request sends no changes

  @limit @sync
  Scenario: An outbox of exactly 500 changes goes in one request
    Given a new phone syncs
    And the phone's requests are counted from here
    And the phone writes 50 records of 10 fields, "exactly 500"
    When the Devices sync in this order: phone
    Then the phone's requests carried 500 changes

  @limit @sync
  Scenario: Large values go in several requests, each under the server limit of 512 KB
    Given the phone writes 3 records of 10 fields, each value 60,000 characters long
    When the Devices sync in this order: phone, laptop
    Then the phone sent more than one request
    And each request body is at most 400 KB, under the server limit of 512 KB
    And the phone's requests carried 30 changes in all
    And the laptop shows the 3 records with their 60,000-character values
