Feature: The sync status says when the last sync ended, how many changes wait, and that sync tries again later while offline

  @nominal @domain
  Scenario Outline: The last-synced line says how long ago the last sync ended: <ago> ago
    Given the sync state is "idle", and the last sync ended <ago> ago
    When the Owner reads the last-synced line
    Then it says "<line>"

    Examples:
      | ago              | line                    |
      | 0 ms             | Last synced just now    |
      | 59,999 ms        | Last synced just now    |
      | 60,000 ms        | Last synced 1 min ago   |
      | 3,599,999 ms     | Last synced 59 min ago  |
      | 3,600,000 ms     | Last synced 1 h ago     |
      | 86,399,999 ms    | Last synced 23 h ago    |
      | 86,400,000 ms    | Last synced 1 day ago   |
      | 172,799,999 ms   | Last synced 1 day ago   |
      | 3,456,000,000 ms | Last synced 40 days ago |

  @limit @domain
  Scenario: The last-synced line says just now when the last sync seems later than now, because a clock moved back
    Given the sync state is "idle", and the last sync ended 3,600,000 ms from now
    When the Owner reads the last-synced line
    Then it says "Last synced just now"

  @limit @domain
  Scenario: The last-synced line says when this Device has never synced
    Given the sync state is "idle", and this Device has never synced
    When the Owner reads the last-synced line
    Then it says "Not synced yet"

  @nominal @domain
  Scenario Outline: While a sync runs the line says syncing, with the count of changes pulled during a catch-up: <pulled>
    Given the sync state is "syncing", with <pulled> changes pulled
    When the Owner reads the last-synced line
    Then it says "<line>"

    Examples:
      | pulled | line                   |
      | no     | Syncing…               |
      | 0      | Syncing…               |
      | 1      | Syncing… 1 change      |
      | 3400   | Syncing… 3,400 changes |

  @nominal @domain
  Scenario Outline: The line keeps the last sync while offline, asked to sign in, or stopped with an error: <state>
    Given the sync state is "<state>", and the last sync ended 3,600,000 ms ago
    When the Owner reads the last-synced line
    Then it says "Last synced 1 h ago"

    Examples:
      | state   |
      | offline |
      | sign-in |
      | error   |

  @nominal @domain
  Scenario Outline: The waiting line counts the changes waiting: <waiting>
    When <waiting> changes wait
    Then the waiting line says "<line>"

    Examples:
      | waiting | line                  |
      | 0       | All changes synced    |
      | 1       | 1 change waiting      |
      | 2       | 2 changes waiting     |
      | 1234    | 1,234 changes waiting |

  @nominal @domain
  Scenario: While offline the note under the last sync says sync tries again later
    Given the sync state is "offline" with 0 changes waiting
    When the Owner reads the note under the last sync
    Then it says "Offline, tries again later"

  @limit @domain
  Scenario Outline: In any other state there is no note under the last sync: <state>
    Given the sync state is "<state>" with 0 changes waiting
    When the Owner reads the note under the last sync
    Then there is no note

    Examples:
      | state   |
      | idle    |
      | syncing |
      | sign-in |
      | error   |
