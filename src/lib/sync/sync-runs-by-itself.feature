Feature: Sync runs by itself: on launch, 2 seconds after a change, when the app shows again, when the connection returns, and every 5 minutes while the app shows

  @nominal @domain
  Scenario: The app syncs on launch
    When the app launches on a Device
    Then the server has 1 request
    And the sync state is "idle"

  @nominal @domain
  Scenario: The app syncs once, 2 seconds after the last of many changes
    Given the app runs on a Device
    And the Owner names "Bench" "B", "Be", "Ben" and "Bench", 500 ms apart
    And the server still has 1 request
    When 1,500 ms more pass
    Then the server has 2 requests
    And request 2 sent the values "B", "Be", "Ben" and "Bench"

  @limit @domain
  Scenario: The app syncs 2 seconds after a delete, not 1 ms sooner
    Given the app runs on a Device
    And the Owner deletes the Exercise "Bench"
    And 1,999 ms pass
    And the server still has 1 request
    When 1 ms more passes
    Then the server has 2 requests
    And request 2 sent changes to the fields "deleted"

  @nominal @domain
  Scenario: The app syncs when it shows again, not when it is hidden
    Given the app runs on a Device
    And the app is hidden
    And the server still has 1 request
    When the app shows again
    Then the server has 2 requests

  @nominal @domain
  Scenario: The app syncs when the connection returns
    Given the app runs on a Device
    When the connection returns
    Then the server has 2 requests

  @nominal @domain
  Scenario: The app syncs every 5 minutes while it shows, and not while it is hidden
    Given the app runs on a Device
    When these things happen, the server has these requests:
      | what happens            | requests |
      | 299,999 ms pass         | 1        |
      | 1 ms passes             | 2        |
      | 300,000 ms pass         | 3        |
      | the app is hidden       | 3        |
      | 3,600,000 ms pass       | 3        |
      | the app shows again     | 4        |
      | 300,000 ms pass         | 5        |
    Then the server had those requests after each thing
