Feature: The sync status asks for attention when the Owner must sign in or sync stopped with an error

  @nominal @component
  Scenario: Signed out with 1 change waiting, Account & sync counts it and asks to sign in to sync, with a dot
    Given the Owner is signed out, with 1 change waiting
    When the Owner reads Account & sync
    Then Account & sync says "Not signed in"
    And Account & sync says "1 change waiting", with the note "Sign in to sync" and a dot

  @limit @component
  Scenario: Signed out with no change waiting, Account & sync does not count changes or ask to sign in to sync
    Given the Owner is signed out, with 0 changes waiting
    When the Owner reads Account & sync
    Then Account & sync says "Not signed in"
    And Account & sync does not say "Sign in to sync" or "All changes synced"
    And Account & sync shows no dot
