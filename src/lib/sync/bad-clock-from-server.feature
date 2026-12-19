Feature: A Device takes nothing from an answer with a clock that is not well formed or not of the Device that made the change

  @violation @domain
  Scenario Outline: A clock that is not well formed stops the sync, and nothing of the answer is merged: <clock>
    Given a server that answers with a change to "Bench" whose clock is <clock>
    When the Device syncs with that server
    Then the Device's sync state is "error"
    And the Device shows no Exercises
    And after the Device names "Bench" "written on the Device, later", it shows only that name

    Examples:
      | clock                                                       |
      | "1800000000000:0000:0193b3a0-0000-7000-8000-000000000002"   |
      | "001800000000000:FFFF:0193b3a0-0000-7000-8000-000000000002" |
      | "zzz"                                                       |
      | ""                                                          |

  @violation @domain
  Scenario Outline: After a clock that is not well formed, the Device still makes well-formed clocks, so the server takes them: <clock>
    Given a server that answers with a change to "Bench" whose clock is <clock>
    And the Device syncs with that server
    When the Device adds "first" and "second", and syncs
    Then the Device's sync state is "error"
    And the Device sent 2 changes, each with a well-formed clock

    Examples:
      | clock                                                       |
      | "1800000000000:0000:0193b3a0-0000-7000-8000-000000000002"   |
      | "001800000000000:FFFF:0193b3a0-0000-7000-8000-000000000002" |
      | "zzz"                                                       |
      | ""                                                          |

  @violation @domain
  Scenario: A change whose clock is of another Device stops the sync, and the next sync asks from the start again
    Given a server that answers with a change to "Bench" by one Device, with the clock of another Device
    When the Device syncs with that server
    Then the Device's sync state is "error"
    And the Device shows no Exercises
    And after the Device syncs again, its requests asked for the changes since 0, 0
