Feature: The sync status asks for attention when the Owner must sign in or sync stopped with an error

  @nominal @component
  Scenario: Signed out with 1 change waiting, Account & sync counts it and asks to sign in to sync, and warns that changes can't sync
    Given the Owner is signed out, with 1 change waiting
    When the Owner reads Account & sync
    Then Account & sync says "Not signed in"
    And Account & sync warns that changes can't sync, saying "1 change waiting" and "Sign in to sync"

  @limit @component
  Scenario: Signed out with no change waiting, Account & sync does not count changes or ask to sign in to sync
    Given the Owner is signed out, with 0 changes waiting
    When the Owner reads Account & sync
    Then Account & sync says "Not signed in"
    And Account & sync does not say "Sign in to sync" or "All changes synced"
    And Account & sync gives no warning that changes can't sync
