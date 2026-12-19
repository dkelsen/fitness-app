Feature: Sync stops with an error on an answer it can't use, and keeps the changes until a sync works

  @violation @domain
  Scenario Outline: The app stops with an error when <failure>, keeps the waiting change, and sends it once a sync works
    Given the app runs on a Device
    And <failure>
    And the Owner names "Bench" "waits through an error"
    When the Owner asks for a sync
    Then the sync ends with no error, in the state "error"
    And after the server works again and the connection returns, the last request sent the values "waits through an error"
    And the sync state is "idle"

    Examples:
      | failure                                   |
      | the server answers every request with 400 |
      | the server answers every request with 404 |
      | the server answers every request with 413 |
      | the answer cannot be read                 |
