@shared-server
Feature: While the server can't be reached, sync stops quietly and sends the changes on a later sync

  @violation @domain
  Scenario Outline: The app stops quietly when <failure>, and sends the waiting change on the next sync
    Given the app runs on a Device
    And <failure>
    And the Owner names "Bench" "waits for the server"
    When the Owner asks for a sync
    Then the sync ends with no error, in the state "offline"
    And after the server works again and the connection returns, the last request sent the values "waits for the server"
    And the sync state is "idle"

    Examples:
      | failure                                   |
      | the server answers every request with 500 |
      | the server answers every request with 503 |
      | the server cannot be reached              |

  @violation @sync
  Scenario Outline: The phone shows no error and keeps the waiting change after <failure>
    Given the phone syncs by itself, and has synced once
    And the phone gets <failure> from the server
    When the phone adds "Written while the server was away"
    And the Devices sync in this order: phone
    Then the phone's sync state is "offline"
    And after the server is back and the Devices sync in this order: phone, laptop, the phone's sync state is "idle"
    And the laptop shows "Written while the server was away" as:
      | name | Written while the server was away |

    Examples:
      | failure         |
      | a network error |
      | the status 502  |
