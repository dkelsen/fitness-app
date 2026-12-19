@shared-server
Feature: Only the Owner's Devices with a valid Auth Session can sync

  @violation @sync
  Scenario: The server refuses a sync with no Auth Session, and stores nothing
    Given a Device with no Auth Session
    When the Device sends the change name "no Auth Session"
    Then the server answers 401
    And the server has not stored the change

  @violation @sync
  Scenario: The server refuses a sync 366 days after sign-in, when the Auth Session expired, and stores nothing
    Given the Owner signed in on the Device 366 days ago
    When the Device sends the change name "expired Auth Session"
    Then the server answers 401
    And the server has not stored the change

  @violation @sync
  Scenario: The server refuses the Device of a former Owner once the allowed email changed, and stores nothing
    Given "owner@example.com" signed in on the Device, and then the allowed email changed to "new.owner@example.com"
    When the Device sends the change name "former owner"
    Then the server answers 403
    And the server has not stored the change

  @limit @sync
  Scenario: The server matches the allowed email whatever its capitals and the spaces around it
    Given "owner@example.com" signed in on the Device, and the allowed email is set as "  Owner@Example.COM\n"
    When the Device sends no changes
    Then the server answers 200

  @violation @sync
  Scenario: A Device keeps its change when the server refuses the sync
    Given the phone has no Auth Session
    And the phone adds "Curl"
    When the phone tries to sync
    Then the sync failed with a SyncError, status 401
    And the phone shows "Curl" as:
      | name | Curl |
