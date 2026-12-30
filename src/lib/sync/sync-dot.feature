Feature: The Owner is warned on Settings when changes wait and sync needs the Owner

  @nominal @domain
  Scenario Outline: The dot shows when changes wait and sync asks to sign in or stopped with an error: <state>, <waiting> waiting, signed in: <signed in>
    Given the sync state is "<state>" with <waiting> changes waiting
    When the Owner is signed in: <signed in>
    Then the navigation bar shows the dot: yes

    Examples:
      | state   | waiting | signed in |
      | idle    | 1       | no        |
      | sign-in | 3       | yes       |
      | error   | 1       | yes       |

  @limit @domain
  Scenario Outline: The dot does not show when no change waits, or sync only waits offline, runs or works: <state>, <waiting> waiting, signed in: <signed in>
    Given the sync state is "<state>" with <waiting> changes waiting
    When the Owner is signed in: <signed in>
    Then the navigation bar shows the dot: no

    Examples:
      | state   | waiting | signed in |
      | sign-in | 0       | no        |
      | error   | 0       | yes       |
      | offline | 5       | yes       |
      | syncing | 5       | yes       |
      | idle    | 5       | yes       |
