@shared-server
Feature: Sync waits for the Owner to sign in, and keeps the changes until then

  @violation @domain
  Scenario: Signed out, the app runs no sync and asks to sign in
    Given the app runs on a Device, signed out
    And the Owner names "Bench" "written signed out"
    When 2,000 ms pass, the connection returns, and the Owner asks for a sync
    Then the server has 0 requests
    And the sync state is "sign-in"

  @nominal @domain
  Scenario: The first sync after sign-in sends the changes made while signed out
    Given the app runs on a Device, signed out
    And the Owner names "Bench" "written signed out"
    And the Owner asks for a sync
    When the Owner signs in and asks for a sync
    Then the server has 1 request
    And request 1 sent the values "written signed out"
    And the sync state is "idle"

  @violation @domain
  Scenario Outline: The app stops and asks to sign in when the server answers <status>
    Given the app runs on a Device
    And the server answers every request with <status>
    When the Owner names "Bench" "waits for sign-in" and asks for a sync
    Then the sync state is "sign-in"

    Examples:
      | status |
      | 401    |
      | 403    |

  @limit @domain
  Scenario: The app is idle again once a sync works after the server refused one
    Given the app runs on a Device
    And the server answers every request with 401
    And the Owner asks for a sync
    When the server works again and the Owner asks for a sync
    Then the sync state is "idle"

  @violation @sync
  Scenario: The changes wait with "Sign in to sync" when the Auth Session expired, and go once the Owner signs in again
    Given the phone syncs by itself, and has synced once
    When 366 days after sign-in the phone adds "Written after the Auth Session expired" and syncs
    Then the phone's sync state is "sign-in"
    And after the Devices sync in this order: laptop, the laptop does not show "Written after the Auth Session expired"
    And after the Owner signs in again on the phone and the Devices sync in this order: phone, laptop, the phone's sync state is "idle"
    And the laptop shows "Written after the Auth Session expired" as:
      | name | Written after the Auth Session expired |

  @violation @sync
  Scenario: The changes wait with "Sign in to sync" when the signed-in email is not the allowed one
    Given the allowed email is "someone-else@example.com", and the phone syncs by itself, and has synced once
    When the phone adds "Written with the wrong email"
    And the Devices sync in this order: phone
    Then the phone's sync state is "sign-in"
    And after the Devices sync in this order: laptop, the laptop does not show "Written with the wrong email"
    And after the allowed email is the Owner's again and the Devices sync in this order: phone, laptop, the phone's sync state is "idle"
    And the laptop shows "Written with the wrong email" as:
      | name | Written with the wrong email |

  @nominal @sync
  Scenario: Changes written before sign-in reach the other Device after the first signed-in sync
    Given the phone syncs by itself, signed out, and has tried to sync once
    When the phone adds "Written before sign-in"
    And the Devices sync in this order: phone
    Then the phone's sync state is "sign-in"
    And after the Devices sync in this order: laptop, the laptop does not show "Written before sign-in"
    And after the Owner signs in on the phone and the Devices sync in this order: phone, laptop, the phone's sync state is "idle"
    And the laptop shows "Written before sign-in" as:
      | name | Written before sign-in |
