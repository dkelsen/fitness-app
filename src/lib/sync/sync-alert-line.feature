Feature: The sync status asks for attention when the Owner must sign in or sync stopped with an error

  @nominal @domain
  Scenario Outline: The line asks for attention: <state>, signed in: <signed in>
    Given the sync state is "<state>" with 0 changes waiting
    When the Owner is signed in: <signed in>
    Then the line that asks for attention says "<line>"

    Examples:
      | state   | signed in | line                             |
      | idle    | no        | Sign in to sync                  |
      | sign-in | yes       | Sign in to sync                  |
      | error   | yes       | Sync stopped because of an error |
      | error   | no        | Sign in to sync                  |

  @limit @domain
  Scenario Outline: The line says nothing when signed in and sync works, waits offline, or runs: <state>
    Given the sync state is "<state>" with 0 changes waiting
    When the Owner is signed in: yes
    Then there is no line that asks for attention

    Examples:
      | state   |
      | idle    |
      | offline |
      | syncing |
