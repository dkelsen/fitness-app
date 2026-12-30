Feature: The Owner is warned on Settings when changes wait and sync needs the Owner

  @nominal @component
  Scenario: Signed out with an Exercise added, from Home the app warns about Settings only
    Given the Owner is signed out, and adds the Exercise "Waits in the outbox"
    When the Owner is on the Home page
    Then Settings is announced as "Settings, changes can't sync"
    And no other destination is announced as unable to sync
    And going to Settings takes the Owner there, where it is announced as "Settings"
    And going back, it is announced as "Settings, changes can't sync" again

  @limit @component
  Scenario: Signed out with an Exercise added, on Settings the warning is with the waiting changes and not on the way there
    Given the Owner is signed out, and adds the Exercise "Explained on Settings"
    When the Owner is on the Settings page
    Then the count of waiting changes warns that they can't sync
    And the Owner is warned 1 time
    And Settings is announced as "Settings"

  @limit @component
  Scenario: Signed out with no change waiting, Home gives no warning
    Given the Owner is signed out, and no change waits on this Device
    When the Owner is on the Home page
    Then Settings is announced as "Settings"
    And no destination is announced as unable to sync
